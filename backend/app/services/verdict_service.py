"""Final verdict composition rules."""

from __future__ import annotations

from app.models.schemas import VerdictResponse


class VerdictService:
    """Combine classifier and evidence into cautious user-facing verdicts."""

    def __init__(self, settings) -> None:
        self.settings = settings

    def _confidence_band(self, confidence: float) -> str:
        if confidence >= self.settings.strong_confidence_threshold:
            return "strong"
        if confidence >= self.settings.moderate_confidence_threshold:
            return "moderate"
        return "uncertain"

    def _evidence_strength(self, evidence: dict, stance: str) -> float:
        scores = [
            float(item.get("relevance_score", 0))
            for item in evidence.get("sources", [])
            if item.get("stance") == stance and item.get("link_type") == "record"
        ]
        return max(scores, default=0.0)

    def compose(self, prediction: dict, evidence: dict, extraction_failed: bool = False) -> VerdictResponse:
        confidence = prediction["confidence"]
        predicted = prediction["predicted_class_name"]
        counts = evidence.get("counts", {})
        supporting = counts.get("supports", 0)
        contradicting = counts.get("contradicts", 0)
        unknown = counts.get("unknown", 0)
        has_evidence = len(evidence.get("sources", [])) > 0
        confidence_band = self._confidence_band(confidence)
        support_strength = self._evidence_strength(evidence, "supports")
        contradict_strength = self._evidence_strength(evidence, "contradicts")
        has_strong_support = supporting > 0 and support_strength >= 0.75 and contradicting == 0
        has_strong_contradiction = contradicting > 0 and contradict_strength >= 0.75 and supporting == 0

        def response(
            label: str,
            band: str,
            summary: str,
            verdict_confidence: float,
            adjusted: bool = False,
            note: str | None = None,
        ) -> VerdictResponse:
            return VerdictResponse(
                label=label,  # type: ignore[arg-type]
                confidence_band=band,  # type: ignore[arg-type]
                summary=summary,
                confidence=round(verdict_confidence, 4),
                raw_model_confidence=round(confidence, 4),
                calibration_adjusted=adjusted,
                calibration_note=note,
            )

        if extraction_failed or not has_evidence:
            return response(
                "Needs More Evidence",
                "uncertain",
                "The model produced a signal, but the extracted text or supporting evidence was too limited for a stronger conclusion.",
                min(confidence, 0.49),
                adjusted=True,
                note="Final confidence was reduced because source evidence was too limited.",
            )

        if has_strong_support:
            adjusted = predicted != "true"
            return response(
                "Likely Verifiable",
                "strong" if support_strength >= 0.85 else "moderate",
                "Trusted evidence directly supports this medical claim, so the final verdict is calibrated toward verifiability.",
                min(max(support_strength, 0.72), 0.91),
                adjusted=adjusted,
                note="Trusted evidence adjusted the final verdict." if adjusted else None,
            )

        if has_strong_contradiction:
            adjusted = predicted != "misinformation"
            return response(
                "Likely Misleading",
                "strong" if contradict_strength >= 0.85 else "moderate",
                "Trusted evidence directly contradicts this medical claim, so the final verdict is calibrated toward misleading.",
                min(max(contradict_strength, 0.72), 0.91),
                adjusted=adjusted,
                note="Trusted evidence adjusted the final verdict." if adjusted else None,
            )

        if has_evidence and unknown >= max(supporting + contradicting, 1):
            return response(
                "Uncertain",
                "uncertain",
                "The classifier produced a signal, but retrieved evidence was mostly unresolved or indirect.",
                min(confidence, 0.62),
                adjusted=True,
                note="Final confidence was reduced because evidence did not directly support or contradict the claim.",
            )

        if predicted == "misinformation" and confidence_band == "strong" and contradicting >= supporting:
            return response(
                "Likely Misleading",
                "strong",
                "This claim is likely misleading based on strong classifier output and currently retrieved evidence.",
                confidence,
            )

        if predicted == "true" and confidence_band == "strong" and has_evidence and supporting >= contradicting:
            return response(
                "Likely Verifiable",
                "strong",
                "This claim is likely verifiable based on strong classifier output and aligned retrieved evidence.",
                confidence,
            )

        if confidence_band == "moderate" or supporting == contradicting:
            return response(
                "Uncertain",
                confidence_band,
                "The classifier signal or available evidence is mixed, so this result should be treated as uncertain.",
                min(confidence, 0.74),
                adjusted=confidence > 0.74,
                note="Final confidence was reduced because source alignment is mixed." if confidence > 0.74 else None,
            )

        return response(
            "Needs More Evidence",
            "uncertain",
            "The current evidence base is too weak or incomplete for a stronger determination.",
            min(confidence, 0.49),
            adjusted=True,
            note="Final confidence was reduced because evidence was incomplete.",
        )
