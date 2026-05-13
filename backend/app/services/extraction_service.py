"""Article extraction service."""

from __future__ import annotations

import contextlib
import io
import re
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup
from readability import Document
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from app.core.config import Settings
from app.core.exceptions import AppError
from app.utils.text import normalize_text, preview_text, text_hash
from app.utils.urls import extract_domain, validate_public_http_url


class ExtractionService:
    """Fetch and extract readable article text from public URLs."""

    def __init__(self, settings: Settings, cache_service) -> None:
        self.settings = settings
        self.cache_service = cache_service

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=0.5, min=0.5, max=3),
        retry=retry_if_exception_type(httpx.HTTPError),
        reraise=True,
    )
    async def _fetch(self, url: str) -> httpx.Response:
        async with httpx.AsyncClient(
            timeout=self.settings.request_timeout_seconds,
            follow_redirects=True,
            headers={"User-Agent": self.settings.user_agent},
        ) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response

    async def extract(self, url: str, *, require_article: bool = False) -> dict:
        """Fetch a page and extract readable article text."""

        safe_url = validate_public_http_url(url)
        cache_key = text_hash(f"article-extraction-v2:{safe_url}")
        cached = await self.cache_service.get("extraction", cache_key)
        if cached:
            if require_article and cached.get("diagnostics", {}).get("is_article_like") is False:
                raise AppError(
                    code="URL_NOT_ARTICLE",
                    message="Please paste a specific medical article, guidance page, or PubMed record URL for analysis.",
                    status_code=422,
                    details={"diagnostics": cached.get("diagnostics", {})},
                )
            return cached

        pubmed_payload = await self._try_extract_pubmed_record(safe_url)
        if pubmed_payload:
            await self.cache_service.set("extraction", cache_key, pubmed_payload)
            return pubmed_payload

        try:
            response = await self._fetch(safe_url)
        except httpx.HTTPError as exc:
            raise AppError(
                code="URL_EXTRACTION_FAILED",
                message="The provided URL could not be processed.",
                status_code=422,
                details={"reason": str(exc)},
            ) from exc

        html = response.text[: self.settings.max_article_characters * 4]
        full_soup = BeautifulSoup(html, "html.parser")
        document = Document(html)
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            content_html = document.summary(html_partial=True)

        title = document.title() or self._page_title(full_soup)
        canonical_url = None
        canonical_tag = full_soup.find("link", attrs={"rel": "canonical"})
        if canonical_tag and canonical_tag.get("href"):
            canonical_url = urljoin(str(response.url), str(canonical_tag["href"]))

        readability_text, readability_paragraphs = self._extract_readability_text(content_html)
        fallback_text, fallback_paragraphs = self._extract_fallback_text(html)
        if len(fallback_text) > len(readability_text):
            clean_text = fallback_text
            paragraph_count = fallback_paragraphs
            extraction_strategy = "beautifulsoup-main-content"
        else:
            clean_text = readability_text
            paragraph_count = readability_paragraphs
            extraction_strategy = "readability-lxml"

        source_domain = extract_domain(str(response.url))
        url_kind = self._classify_url_kind(str(response.url), source_domain)
        if title and len(clean_text) < 300 and url_kind in {"guidance", "article", "record"}:
            clean_text = normalize_text(f"{title}. {clean_text}", self.settings.max_article_characters)
            paragraph_count = max(paragraph_count, 1)
            extraction_strategy = f"{extraction_strategy}+title-fallback"
        is_article_like = self._is_article_like(
            url_kind=url_kind,
            content_length=len(clean_text),
            paragraph_count=paragraph_count,
        )

        diagnostics = {
            "status_code": response.status_code,
            "source_domain": source_domain,
            "content_length": len(clean_text),
            "paragraph_count": paragraph_count,
            "extraction_strategy": extraction_strategy,
            "url_kind": url_kind,
            "is_article_like": is_article_like,
            "preview": preview_text(clean_text, 180),
            "reason": "success" if clean_text else "empty_extracted_text",
        }

        if len(clean_text) < self.settings.min_text_length:
            raise AppError(
                code="EXTRACTION_TOO_WEAK",
                message="The provided URL did not contain enough readable text for analysis.",
                status_code=422,
                details={"diagnostics": diagnostics},
            )

        if require_article and not is_article_like:
            raise AppError(
                code="URL_NOT_ARTICLE",
                message="Please paste a specific medical article, guidance page, or PubMed record URL for analysis.",
                status_code=422,
                details={"diagnostics": diagnostics},
            )

        payload = {
            "url": safe_url,
            "canonical_url": canonical_url,
            "source_domain": source_domain,
            "page_title": title,
            "raw_text": clean_text,
            "normalized_text": clean_text,
            "diagnostics": diagnostics,
        }
        await self.cache_service.set("extraction", cache_key, payload)
        return payload

    async def _try_extract_pubmed_record(self, url: str) -> dict | None:
        parsed = urlparse(url)
        domain = parsed.netloc.lower()
        match = re.search(r"/(\d+)/?$", parsed.path)
        if "pubmed.ncbi.nlm.nih.gov" not in domain or not match:
            return None

        pmid = match.group(1)
        eutils_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.request_timeout_seconds,
                headers={"User-Agent": self.settings.user_agent},
            ) as client:
                response = await client.get(
                    eutils_url,
                    params={"db": "pubmed", "id": pmid, "retmode": "xml"},
                )
                response.raise_for_status()
        except httpx.HTTPError:
            return None

        soup = BeautifulSoup(response.text, "xml")
        title = normalize_text(soup.find("ArticleTitle").get_text(" ", strip=True), 500) if soup.find("ArticleTitle") else None
        abstract_nodes = soup.find_all("AbstractText")
        abstract = normalize_text(" ".join(node.get_text(" ", strip=True) for node in abstract_nodes), self.settings.max_article_characters)
        clean_text = normalize_text(" ".join(part for part in (title, abstract) if part), self.settings.max_article_characters)
        if len(clean_text) < self.settings.min_text_length:
            return None

        diagnostics = {
            "status_code": response.status_code,
            "source_domain": "pubmed.ncbi.nlm.nih.gov",
            "content_length": len(clean_text),
            "paragraph_count": max(len(abstract_nodes), 1),
            "extraction_strategy": "pubmed-eutils",
            "url_kind": "record",
            "is_article_like": True,
            "preview": preview_text(clean_text, 180),
            "reason": "success",
            "pmid": pmid,
        }
        return {
            "url": url,
            "canonical_url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
            "source_domain": "pubmed.ncbi.nlm.nih.gov",
            "page_title": title,
            "raw_text": clean_text,
            "normalized_text": clean_text,
            "diagnostics": diagnostics,
        }

    def _extract_readability_text(self, content_html: str) -> tuple[str, int]:
        soup = BeautifulSoup(content_html, "html.parser")
        self._remove_noise(soup)
        paragraph_count = self._paragraph_count(soup)
        text = normalize_text(soup.get_text(" ", strip=True), self.settings.max_article_characters)
        return text, paragraph_count

    def _extract_fallback_text(self, html: str) -> tuple[str, int]:
        soup = BeautifulSoup(html, "html.parser")
        self._remove_noise(soup)
        roots = soup.select(
            "article, main, [role='main'], .article, .article-body, .post, .post-content, "
            ".entry-content, .story, .content, #article, #main-content"
        )
        selected = roots if roots else [soup]
        text_parts: list[str] = []
        paragraph_count = 0
        for root in selected:
            paragraphs = [
                normalize_text(node.get_text(" ", strip=True), 1200)
                for node in root.find_all(["p", "li"])
            ]
            useful_paragraphs = [paragraph for paragraph in paragraphs if len(paragraph) >= 40]
            paragraph_count += len(useful_paragraphs)
            text_parts.extend(useful_paragraphs)

        if not text_parts:
            text_parts.append(soup.get_text(" ", strip=True))

        text = normalize_text(" ".join(text_parts), self.settings.max_article_characters)
        return text, paragraph_count

    def _remove_noise(self, soup: BeautifulSoup) -> None:
        for selector in soup.select(
            "script, style, nav, footer, header, aside, button, form, noscript, svg, "
            "[aria-hidden='true'], .cookie, .cookies, .advert, .advertisement, .newsletter"
        ):
            selector.decompose()

    def _paragraph_count(self, soup: BeautifulSoup) -> int:
        return len(
            [
                node
                for node in soup.find_all(["p", "li"])
                if len(normalize_text(node.get_text(" ", strip=True), 1200)) >= 40
            ]
        )

    def _page_title(self, soup: BeautifulSoup) -> str | None:
        title = soup.find("title")
        if title:
            return normalize_text(title.get_text(" ", strip=True), 240)
        heading = soup.find("h1")
        if heading:
            return normalize_text(heading.get_text(" ", strip=True), 240)
        return None

    def _classify_url_kind(self, url: str, domain: str) -> str:
        parsed = urlparse(url)
        path = parsed.path.strip("/")
        segments = [segment for segment in path.split("/") if segment]
        lower_path = parsed.path.lower()
        lower_query = parsed.query.lower()

        if not segments:
            return "homepage"
        if "search" in lower_path or "term=" in lower_query or "query=" in lower_query:
            return "search"
        if "pubmed.ncbi.nlm.nih.gov" in domain and len(segments) == 1 and segments[0].isdigit():
            return "record"
        if any(token in lower_path for token in ("/fact-sheets/detail/", "/questions-and-answers/item/", "/guidance/", "/treatment/")):
            return "guidance"
        if "news-medical.net" in domain and "/news/" in lower_path and lower_path.endswith(".aspx"):
            return "article"
        if len(segments) >= 2 and any(lower_path.endswith(ext) for ext in (".html", ".htm", ".aspx")):
            return "article"
        if len(segments) >= 3:
            return "article"
        return "index"

    def _is_article_like(self, *, url_kind: str, content_length: int, paragraph_count: int) -> bool:
        if url_kind in {"homepage", "index", "search"}:
            return False
        if url_kind == "record":
            return content_length >= self.settings.min_text_length
        if url_kind == "guidance":
            return content_length >= max(60, self.settings.min_text_length) and paragraph_count >= 1
        return content_length >= max(120, self.settings.min_text_length) and paragraph_count >= 1
