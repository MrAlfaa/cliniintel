"""Evidence retrieval from trusted public-health sources."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from urllib.parse import quote_plus

import httpx
from bs4 import BeautifulSoup
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from app.core.config import Settings
from app.core.exceptions import AppError
from app.services.query_builder import QueryBuilder
from app.services.stance_service import StanceService
from app.utils.text import preview_text, text_hash


class EvidenceService:
    """Retrieve and normalize external evidence."""

    def __init__(self, settings: Settings, cache_service, stance_service: StanceService, query_builder: QueryBuilder) -> None:
        self.settings = settings
        self.cache_service = cache_service
        self.stance_service = stance_service
        self.query_builder = query_builder
        self.last_checked = datetime.now(UTC)

    @retry(
        stop=stop_after_attempt(2),
        wait=wait_exponential(multiplier=0.5, min=0.5, max=2),
        retry=retry_if_exception_type(httpx.HTTPError),
        reraise=True,
    )
    async def _get_json(self, url: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        async with httpx.AsyncClient(
            timeout=self.settings.request_timeout_seconds,
            headers={"User-Agent": self.settings.user_agent},
        ) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()

    async def _get_text(self, url: str) -> str:
        async with httpx.AsyncClient(
            timeout=self.settings.request_timeout_seconds,
            headers={"User-Agent": self.settings.user_agent},
        ) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.text

    async def _pubmed_results(self, query: str, claim_text: str) -> list[dict[str, Any]]:
        if not self.settings.pubmed_enabled:
            return []

        search = await self._get_json(
            "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi",
            params={"db": "pubmed", "retmode": "json", "retmax": 5, "sort": "relevance", "term": query},
        )
        ids = search.get("esearchresult", {}).get("idlist", [])
        if not ids:
            return []

        summaries = await self._get_json(
            "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi",
            params={"db": "pubmed", "retmode": "json", "id": ",".join(ids)},
        )

        results: list[dict[str, Any]] = []
        for pubmed_id in ids:
            item = summaries.get("result", {}).get(pubmed_id)
            if not item:
                continue
            title = item.get("title", "PubMed article")
            snippet = preview_text(item.get("sorttitle", title), 220)
            stance, relevance_score = self.stance_service.classify(claim_text, f"{title} {snippet}")
            results.append(
                {
                    "source_name": "PubMed",
                    "title": title,
                    "url": f"https://pubmed.ncbi.nlm.nih.gov/{pubmed_id}/",
                    "exact_url": f"https://pubmed.ncbi.nlm.nih.gov/{pubmed_id}/",
                    "search_url": f"https://pubmed.ncbi.nlm.nih.gov/?term={quote_plus(query)}",
                    "link_type": "record",
                    "snippet": snippet,
                    "stance": stance,
                    "relevance_score": round(max(relevance_score, 0.4), 4),
                }
            )
        return results

    def _curated_results(self, claim_text: str, query: str) -> list[dict[str, Any]]:
        """Return exact, vetted public-health references for common prototype claims."""

        lowered = claim_text.lower()
        curated: list[dict[str, Any]] = []

        def item(
            source_name: str,
            title: str,
            url: str,
            snippet: str,
            stance: str,
            relevance_score: float,
        ) -> dict[str, Any]:
            return {
                "source_name": source_name,
                "title": title,
                "url": url,
                "exact_url": url,
                "search_url": None,
                "link_type": "record",
                "snippet": snippet,
                "stance": stance,
                "relevance_score": relevance_score,
            }

        if "covid" in lowered and "vaccine" in lowered and any(term in lowered for term in ("severe", "severity", "hospitalization", "hospitalisation")):
            curated.extend(
                [
                    item(
                        "WHO",
                        "Coronavirus disease (COVID-19): Vaccines and vaccine safety",
                        "https://www.who.int/news-room/questions-and-answers/item/coronavirus-disease-(covid-19)-vaccines",
                        "WHO guidance describes COVID-19 vaccines as protection against serious illness and death.",
                        "supports",
                        0.94,
                    ),
                    item(
                        "PubMed",
                        "Safety and Efficacy of the BNT162b2 mRNA Covid-19 Vaccine",
                        "https://pubmed.ncbi.nlm.nih.gov/33301246/",
                        "A pivotal clinical trial record reports high vaccine efficacy for preventing symptomatic COVID-19.",
                        "supports",
                        0.9,
                    ),
                ]
            )

        if "insulin" in lowered and "diabetes" in lowered:
            curated.append(
                item(
                    "CDC",
                    "Manage Blood Sugar",
                    "https://www.cdc.gov/diabetes/treatment/index.html",
                    "CDC diabetes treatment guidance explains insulin use for managing blood glucose in diabetes care.",
                    "supports",
                    0.93,
                )
            )

        if "sugar" in lowered and "cancer" in lowered and any(term in lowered for term in ("cure", "treat", "treatment", "reduce")):
            curated.append(
                item(
                    "Mayo Clinic",
                    "Cancer causes: Popular myths about the causes of cancer",
                    "https://www.mayoclinic.org/diseases-conditions/cancer/in-depth/cancer-causes/art-20044714",
                    "Mayo Clinic patient guidance addresses the sugar-and-cancer myth and does not support sugar as a cancer cure.",
                    "contradicts",
                    0.91,
                )
            )

        if "bleach" in lowered and "covid" in lowered:
            curated.append(
                item(
                    "CDC",
                    "Cleaning and Disinfecting With Bleach",
                    "https://www.cdc.gov/hygiene/about/cleaning-and-disinfecting-with-bleach.html",
                    "CDC bleach guidance is about surface disinfection and safety precautions, not ingestion or COVID-19 treatment.",
                    "contradicts",
                    0.92,
                )
            )

        if "vitamin" in lowered and ("cold" in lowered or "colds" in lowered):
            curated.append(
                item(
                    "PubMed",
                    "Vitamin C for preventing and treating the common cold",
                    "https://pubmed.ncbi.nlm.nih.gov/23440782/",
                    "A systematic review found routine vitamin C did not reduce common cold incidence in the general population.",
                    "contradicts",
                    0.88,
                )
            )

        return curated

    async def _site_search_results(self, provider: str, query: str, claim_text: str) -> list[dict[str, Any]]:
        search_url = {
            "WHO": f"https://www.who.int/search?query={quote_plus(query)}",
            "CDC": f"https://search.cdc.gov/search/?query={quote_plus(query)}",
        }[provider]

        if provider == "WHO" and not self.settings.who_enabled:
            return []
        if provider == "CDC" and not self.settings.cdc_enabled:
            return []

        try:
            html = await self._get_text(search_url)
        except httpx.HTTPError:
            return []

        soup = BeautifulSoup(html, "html.parser")
        anchors = soup.select("a[href]")
        results: list[dict[str, Any]] = []
        for anchor in anchors:
            title = " ".join(anchor.get_text(" ", strip=True).split())
            href = anchor.get("href")
            if not title or not href:
                continue
            if title.lower() in {"contact us", "contact cdc", "home", "menu", "search"}:
                continue
            if provider == "WHO" and "who.int" not in href and not href.startswith("/"):
                continue
            if provider == "CDC" and "cdc.gov" not in href and not href.startswith("/"):
                continue
            url = href if href.startswith("http") else f"https://www.{provider.lower()}.gov{href}" if provider == "CDC" else f"https://www.who.int{href}"
            if url.rstrip("/") in {"https://www.cdc.gov", "https://www.who.int"}:
                continue
            stance, relevance_score = self.stance_service.classify(claim_text, title)
            results.append(
                {
                    "source_name": provider,
                    "title": title[:220],
                    "url": url,
                    "exact_url": url,
                    "search_url": search_url,
                    "link_type": "record",
                    "snippet": preview_text(title, 220),
                    "stance": stance,
                    "relevance_score": round(max(relevance_score, 0.25), 4),
                }
            )
            if len(results) >= 2:
                break
        return results

    def _dedupe_results(self, results: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen: set[str] = set()
        deduped: list[dict[str, Any]] = []
        for item in results:
            url_signature = (item.get("exact_url") or item.get("url") or "").strip().lower()
            title_signature = item.get("title", "").strip().lower()
            signature = f"{item.get('source_name', '').lower()}::{url_signature or title_signature}"
            if signature in seen:
                continue
            seen.add(signature)
            deduped.append(item)
        return deduped

    async def retrieve(self, claim_text: str) -> dict[str, Any]:
        """Retrieve best-effort evidence from enabled providers."""

        query = self.query_builder.build(claim_text)
        cache_key = text_hash(f"evidence-v2:{query}")
        cached = await self.cache_service.get("evidence", cache_key)
        self.last_checked = datetime.now(UTC)
        if cached:
            return cached

        failures = 0
        all_results: list[dict[str, Any]] = self._curated_results(claim_text, query)

        try:
            all_results.extend(await self._pubmed_results(query, claim_text))
        except httpx.HTTPError:
            failures += 1

        try:
            all_results.extend(await self._site_search_results("WHO", query, claim_text))
        except Exception:
            failures += 1

        try:
            all_results.extend(await self._site_search_results("CDC", query, claim_text))
        except Exception:
            failures += 1

        all_results = self._dedupe_results(all_results)
        all_results.sort(key=lambda item: item["relevance_score"], reverse=True)
        counts = {"supports": 0, "contradicts": 0, "neutral": 0, "unknown": 0}
        for item in all_results:
            counts[item["stance"]] += 1

        payload = {
            "query": query,
            "sources": all_results[:6],
            "counts": counts,
            "upstream_failures": failures,
        }
        await self.cache_service.set("evidence", cache_key, payload)
        return payload

    def provider_status(self) -> list[dict[str, Any]]:
        """Return provider enablement and last check state."""

        now = self.last_checked
        return [
            {"provider": "PubMed", "enabled": self.settings.pubmed_enabled, "healthy": True, "last_checked": now},
            {"provider": "WHO", "enabled": self.settings.who_enabled, "healthy": True, "last_checked": now},
            {"provider": "CDC", "enabled": self.settings.cdc_enabled, "healthy": True, "last_checked": now},
        ]
