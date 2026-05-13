"""Deterministic medical-scope validation."""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.core.config import Settings
from app.utils.text import keyword_candidates, normalize_text


@dataclass(slots=True)
class MedicalScopeResult:
    """Internal result for medical-scope validation."""

    is_medical: bool
    is_verifiable_claim: bool
    score: float
    matched_terms: list[str]
    reason: str


WORD_BOUNDARY = r"(?<![A-Za-z]){term}(?![A-Za-z])"


class MedicalScopeService:
    """Score whether text belongs to the medical verification scope."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.medical_weights = {
            "covid": 2.0,
            "vaccine": 2.0,
            "vaccines": 2.0,
            "vaccination": 2.0,
            "diabetes": 2.0,
            "insulin": 2.0,
            "cancer": 2.0,
            "oncology": 2.0,
            "virus": 1.5,
            "viral": 1.5,
            "infection": 1.5,
            "disease": 1.5,
            "treatment": 1.5,
            "therapy": 1.5,
            "drug": 1.5,
            "drugs": 1.5,
            "medicine": 1.5,
            "medical": 1.5,
            "clinical": 1.5,
            "health": 1.2,
            "public health": 1.8,
            "symptom": 1.5,
            "symptoms": 1.5,
            "fever": 1.5,
            "cough": 1.5,
            "headache": 1.5,
            "pain": 1.2,
            "rash": 1.5,
            "flu": 1.5,
            "diagnostic": 1.5,
            "diagnostics": 1.5,
            "diagnosis": 1.5,
            "blood pressure": 1.8,
            "hypertension": 1.8,
            "asthma": 1.8,
            "antibiotic": 1.8,
            "antibiotics": 1.8,
            "dose": 1.2,
            "medication": 1.5,
            "hospitalization": 1.5,
            "immune": 1.5,
            "immunity": 1.5,
            "epidemic": 1.5,
            "pandemic": 1.5,
            "pregnancy": 1.5,
            "cardiac": 1.5,
            "heart": 1.2,
            "liver": 1.2,
            "kidney": 1.2,
            "tumor": 1.5,
            "metabolism": 1.2,
            "glucose": 1.2,
            "cholesterol": 1.2,
            "vitamin": 1.5,
            "vitamin c": 1.8,
            "cold": 1.3,
            "colds": 1.3,
            "supplement": 1.3,
            "supplements": 1.3,
            "respiratory infection": 1.8,
            "obesity": 1.5,
            "depression": 1.5,
            "mental health": 1.6,
            "mortality": 1.5,
            "trial": 1.0,
            "study": 1.0,
            "who": 1.0,
            "cdc": 1.0,
            "pubmed": 1.0,
        }
        self.non_medical_weights = {
            "cricket": 2.0,
            "football": 2.0,
            "soccer": 2.0,
            "movie": 2.0,
            "cinema": 2.0,
            "actor": 1.5,
            "stock": 2.0,
            "stocks": 2.0,
            "crypto": 2.0,
            "bitcoin": 2.0,
            "javascript": 2.0,
            "python code": 2.0,
            "programming": 1.8,
            "weather": 1.5,
            "travel": 1.5,
            "restaurant": 1.5,
            "recipe": 1.2,
            "music": 1.5,
            "game": 1.5,
            "gaming": 1.5,
            "politics": 1.5,
            "election": 1.5,
            "celebrity": 1.5,
        }
        self.medical_domains = (
            "who.int",
            "cdc.gov",
            "nih.gov",
            "ncbi.nlm.nih.gov",
            "pubmed.ncbi.nlm.nih.gov",
            "nejm.org",
            "thelancet.com",
            "mayoclinic.org",
            "medlineplus.gov",
            "news-medical.net",
        )
        self.advice_patterns = [
            re.compile(pattern, flags=re.IGNORECASE)
            for pattern in (
                r"\bshould i\b",
                r"\bcan i take\b",
                r"\bwhat should i\b",
                r"\bdo i have\b",
                r"\bwhich medicine\b",
                r"\bwhat medicine\b",
                r"\bhow do i treat\b",
                r"\bdiagnose me\b",
                r"\bwhat is the best treatment\b",
                r"\bwhat is diabetes\b",
                r"\bwhat is cancer\b",
                r"\bwhat is covid\b",
            )
        ]
        self.claim_patterns = [
            re.compile(pattern, flags=re.IGNORECASE)
            for pattern in (
                r"\bdoes\b",
                r"\bdo\b",
                r"\bcan\b",
                r"\breduce\b",
                r"\bcause\b",
                r"\bcure\b",
                r"\bprevent\b",
                r"\bincrease\b",
                r"\blinked to\b",
                r"\bassociated with\b",
                r"\bmanage\b",
                r"\bimprove\b",
                r"\bworsen\b",
                r"\bprotect against\b",
                r"\bsafe\b",
                r"\beffective\b",
                r"\bmyth\b",
            )
        ]

    def assess(
        self,
        text: str,
        *,
        source_domain: str | None = None,
        page_title: str | None = None,
        allow_article_review: bool = False,
    ) -> MedicalScopeResult:
        """Determine whether text is medical and claim-like enough for verification."""

        normalized = normalize_text(text, self.settings.max_input_characters).lower()
        score = 0.0
        matched_terms: list[str] = []
        matched_set: set[str] = set()
        highest_medical_weight = 0.0

        for term, weight in self.medical_weights.items():
            if self._contains_term(normalized, term):
                score += weight
                highest_medical_weight = max(highest_medical_weight, weight)
                if term not in matched_set:
                    matched_terms.append(term)
                    matched_set.add(term)

        for term, weight in self.non_medical_weights.items():
            if self._contains_term(normalized, term):
                score -= weight

        if page_title:
            page_title_lower = page_title.lower()
            for term, weight in self.medical_weights.items():
                if self._contains_term(page_title_lower, term):
                    score += min(weight, 1.5)
                    if term not in matched_set:
                        matched_terms.append(term)
                        matched_set.add(term)

        if source_domain and any(domain in source_domain.lower() for domain in self.medical_domains):
            score += 1.5
            if source_domain.lower() not in matched_set:
                matched_terms.append(source_domain.lower())
                matched_set.add(source_domain.lower())

        distinct_medical_terms = len([term for term in matched_terms if term in self.medical_weights or "." in term])
        is_medical = (
            score >= self.settings.medical_scope_threshold and distinct_medical_terms >= 1
        ) or (distinct_medical_terms >= 1 and highest_medical_weight >= 1.8 and score > 0)
        is_verifiable_claim = (
            (allow_article_review and is_medical) or self._is_claim_like(normalized)
        ) and not (self._looks_like_advice(normalized) and not allow_article_review)

        if not is_medical:
            reason = "Input does not contain enough medical concepts for ClinicalIntel's verification scope."
        elif not is_verifiable_claim:
            reason = "Input is medical, but it is not phrased as a verifiable medical claim or article review request."
        else:
            reason = "Input is within ClinicalIntel's medical verification scope."

        return MedicalScopeResult(
            is_medical=is_medical,
            is_verifiable_claim=is_verifiable_claim,
            score=round(score, 3),
            matched_terms=matched_terms[:8] or keyword_candidates(normalized, limit=6),
            reason=reason,
        )

    def _contains_term(self, text: str, term: str) -> bool:
        escaped = re.escape(term.lower())
        return re.search(WORD_BOUNDARY.format(term=escaped), text) is not None

    def _looks_like_advice(self, text: str) -> bool:
        return any(pattern.search(text) for pattern in self.advice_patterns)

    def _is_claim_like(self, text: str) -> bool:
        if any(pattern.search(text) for pattern in self.claim_patterns):
            return True
        if text.startswith(("is ", "are ", "was ", "were ")):
            return True
        if "?" in text and any(token in text for token in ("does", "do", "can", "is", "are", "reduce", "cause", "cure", "prevent")):
            return True
        return False
