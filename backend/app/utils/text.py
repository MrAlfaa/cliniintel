"""Text processing helpers."""

from __future__ import annotations

import hashlib
import re
from collections import Counter


WHITESPACE_RE = re.compile(r"\s+")
WORD_RE = re.compile(r"[A-Za-z][A-Za-z0-9\-']*")
STOPWORDS = {
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "by",
    "for",
    "from",
    "has",
    "have",
    "in",
    "into",
    "is",
    "it",
    "of",
    "on",
    "or",
    "that",
    "the",
    "this",
    "to",
    "with",
    "can",
    "does",
    "do",
    "help",
}


def normalize_whitespace(text: str) -> str:
    """Normalize repeated whitespace and trim the result."""

    return WHITESPACE_RE.sub(" ", text).strip()


def normalize_text(text: str, max_characters: int) -> str:
    """Normalize text while preserving punctuation."""

    normalized = normalize_whitespace(text)
    return normalized[:max_characters]


def is_text_too_short(text: str, min_length: int) -> bool:
    """Determine whether text is too short for analysis."""

    return len(text.strip()) < min_length


def text_hash(text: str) -> str:
    """Hash normalized text for safe logging and caching."""

    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def preview_text(text: str, length: int = 120) -> str:
    """Return a truncated safe preview."""

    cleaned = normalize_whitespace(text)
    if len(cleaned) <= length:
        return cleaned
    return f"{cleaned[:length].rstrip()}..."


def keyword_candidates(text: str, limit: int = 8) -> list[str]:
    """Extract compact query candidates from text."""

    words = [word.lower() for word in WORD_RE.findall(text)]
    filtered = [word for word in words if word not in STOPWORDS and len(word) > 3]
    ranked = Counter(filtered).most_common(limit)
    return [word for word, _ in ranked]
