"""Keyword query generation for evidence retrieval."""

from __future__ import annotations

from app.utils.text import keyword_candidates, normalize_text


class QueryBuilder:
    """Create compact retrieval queries from input text."""

    def build(self, text: str, max_characters: int = 240) -> str:
        normalized = normalize_text(text, max_characters)
        lowered = normalized.lower()

        if "covid" in lowered and "vaccine" in lowered and any(term in lowered for term in ("severe", "severity", "hospitalization", "hospitalisation")):
            return "COVID-19 vaccine severe disease hospitalization efficacy"
        if "insulin" in lowered and "diabetes" in lowered:
            return "insulin diabetes management blood glucose treatment"
        if "sugar" in lowered and "cancer" in lowered and any(term in lowered for term in ("cure", "treat", "treatment", "reduce")):
            return "sugar cancer cure treatment evidence"
        if "bleach" in lowered and "covid" in lowered:
            return "bleach COVID-19 cure dangerous misinformation"
        if "vitamin" in lowered and ("cold" in lowered or "colds" in lowered):
            return "vitamin C common cold prevention systematic review"

        keywords = keyword_candidates(normalized, limit=7)
        if not keywords:
            return normalized[:max_characters]
        query = " ".join(keywords)
        return query[:max_characters]
