"""Lightweight evidence stance heuristics."""

from __future__ import annotations

from app.utils.text import keyword_candidates


SUPPORT_CUES = {"effective", "reduces", "improves", "supports", "recommended", "benefit"}
CONTRADICT_CUES = {"myth", "misleading", "unsupported", "no evidence", "not recommended", "contrary"}


class StanceService:
    """Infer evidence stance using lexical overlap and cue words."""

    def classify(self, claim_text: str, snippet: str) -> tuple[str, float]:
        claim_keywords = set(keyword_candidates(claim_text, limit=10))
        snippet_lower = snippet.lower()
        overlap = sum(1 for word in claim_keywords if word in snippet_lower)
        overlap_score = min(overlap / max(len(claim_keywords), 1), 1.0)

        support_hits = sum(1 for cue in SUPPORT_CUES if cue in snippet_lower)
        contradict_hits = sum(1 for cue in CONTRADICT_CUES if cue in snippet_lower)

        if contradict_hits > support_hits and contradict_hits > 0:
            return "contradicts", min(0.55 + overlap_score, 0.95)
        if support_hits > contradict_hits and support_hits > 0:
            return "supports", min(0.55 + overlap_score, 0.95)
        if overlap_score >= 0.25:
            return "neutral", min(0.45 + overlap_score, 0.8)
        return "unknown", 0.2
