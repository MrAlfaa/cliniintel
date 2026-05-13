"""Explainability service with heuristic token importance."""

from __future__ import annotations

import re

from app.utils.text import normalize_text


WORD_RE = re.compile(r"\b[A-Za-z][A-Za-z\-']+\b")


class ExplainabilityService:
    """Generate cautious explainability highlights."""

    def __init__(self, model_service, settings) -> None:
        self.model_service = model_service
        self.settings = settings

    def _candidate_words(self, text: str) -> list[str]:
        seen: list[str] = []
        for match in WORD_RE.findall(text):
            normalized = match.lower()
            if len(normalized) < 4 or normalized in seen:
                continue
            seen.append(normalized)
            if len(seen) >= self.settings.explainability_max_candidates:
                break
        return seen

    def explain(self, text: str, base_prediction: dict) -> dict:
        """Return heuristic cue highlights without blocking the main request."""

        normalized = normalize_text(text, self.settings.max_input_characters)
        candidates = self._candidate_words(normalized)
        if not candidates:
            return {
                "method": "heuristic",
                "highlights": [],
                "summary": "No strong model cue highlights were available for this input.",
            }

        target_label = base_prediction["predicted_class_name"]
        base_score = base_prediction["probabilities"][target_label]
        highlights = []

        for token in candidates:
            occluded = normalized.replace(token, "", 1).strip()
            if len(occluded) < self.settings.min_text_length:
                continue
            try:
                prediction = self.model_service.predict(occluded)
            except Exception:
                continue
            new_score = prediction["probabilities"].get(target_label, 0.0)
            delta = max(base_score - new_score, 0.0)
            if delta > 0:
                highlights.append({"text": token, "weight": round(delta, 4)})

        highlights.sort(key=lambda item: item["weight"], reverse=True)
        top = highlights[:5]
        if top:
            joined = ", ".join(item["text"] for item in top[:3])
            summary = f"Model cue highlights suggest the classification was most sensitive to phrases such as {joined}."
        else:
            summary = "Model cue highlights were limited for this input, so interpretability is low-confidence."

        return {
            "method": "heuristic",
            "highlights": top,
            "summary": summary,
        }
