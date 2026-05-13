"""End-to-end analysis endpoint."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request

from app.api.deps import get_container, get_optional_current_user
from app.core.logging import get_logger
from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    EvidenceCountsResponse,
    EvidenceResponse,
    ExplainabilityResponse,
    InputMetadata,
    ModelPredictionResponse,
    PresentationResponse,
    TimingResponse,
)
from app.services.container import AppContainer
from app.services.auth_service import AuthUser
from app.utils.text import normalize_text, preview_text, text_hash
from app.utils.timing import TimingCollector
from app.core.exceptions import AppError


DISCLAIMER = (
    "This system provides informational credibility assessment only and does not provide medical advice or diagnosis."
)

logger = get_logger(__name__)
router = APIRouter(tags=["analysis"])


def _scope_error(scope_result) -> AppError:
    return AppError(
        code="NON_MEDICAL_INPUT",
        message="This question is outside ClinicalIntel's medical verification scope. Please ask a medical claim or provide a medical article URL.",
        status_code=422,
        details={
            "reason": scope_result.reason,
            "score": scope_result.score,
            "matched_terms": scope_result.matched_terms,
            "is_medical": scope_result.is_medical,
        },
    )


@router.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(
    payload: AnalyzeRequest,
    request: Request,
    container: AppContainer = Depends(get_container),
    current_user: AuthUser | None = Depends(get_optional_current_user),
) -> AnalyzeResponse:
    """Run extraction, prediction, explainability, evidence retrieval, and verdict composition."""

    request_id = request.state.request_id
    timings = TimingCollector()
    extraction_failed = False
    page_title = None
    canonical_url = None
    source_domain = None
    extraction_diagnostics: dict = {}
    raw_text = payload.text if payload.input_type == "text" else None
    normalized_text = None
    url = str(payload.url) if payload.url is not None else None

    logger.info("analysis.start", request_id=request_id, input_type=payload.input_type)

    if payload.input_type == "url":
        with timings.track("extraction"):
            extracted = await container.extraction_service.extract(str(payload.url), require_article=True)
        raw_text = extracted["raw_text"]
        normalized_text = extracted["normalized_text"]
        source_domain = extracted["source_domain"]
        page_title = extracted.get("page_title")
        canonical_url = extracted.get("canonical_url")
        extraction_diagnostics = extracted["diagnostics"]
    else:
        with timings.track("extraction"):
            normalized_text = normalize_text(payload.text or "", container.settings.max_input_characters)
        extraction_diagnostics = {"reason": "text_input"}

    if normalized_text is None:
        normalized_text = ""

    if normalized_text.strip():
        scope_result = container.medical_scope_service.assess(
            normalized_text,
            source_domain=source_domain,
            page_title=page_title,
            allow_article_review=payload.input_type == "url",
        )
        if not scope_result.is_medical or not scope_result.is_verifiable_claim:
            raise _scope_error(scope_result)
    if len(normalized_text) < container.settings.min_text_length:
        raise AppError(
            code="INVALID_TEXT",
            message="The provided text is too short for analysis.",
            status_code=422,
            details={"min_length": container.settings.min_text_length},
        )

    with timings.track("inference"):
        prediction = container.model_service.predict(normalized_text)
        await container.cache_service.set("inference", text_hash(normalized_text), prediction)

    with timings.track("explainability"):
        try:
            explainability_payload = container.explainability_service.explain(normalized_text, prediction)
        except Exception as exc:  # pragma: no cover - defensive fallback
            logger.warning("analysis.explainability_failed", request_id=request_id, reason=str(exc))
            explainability_payload = {
                "method": "heuristic",
                "highlights": [],
                "summary": "Model cue highlights were unavailable for this request.",
            }

    with timings.track("evidence"):
        try:
            evidence_payload = await container.evidence_service.retrieve(normalized_text)
        except Exception as exc:
            logger.warning("analysis.evidence_failed", request_id=request_id, reason=str(exc))
            extraction_failed = payload.input_type == "url"
            evidence_payload = {
                "query": normalized_text[:240],
                "sources": [],
                "counts": {"supports": 0, "contradicts": 0, "neutral": 0, "unknown": 0},
                "upstream_failures": 0,
            }

    verdict = container.verdict_service.compose(
        prediction=prediction,
        evidence=evidence_payload,
        extraction_failed=extraction_failed,
    )

    model_response = ModelPredictionResponse(**prediction)
    explainability_response = ExplainabilityResponse(**explainability_payload)
    evidence_response = EvidenceResponse(
        query=evidence_payload["query"],
        sources=evidence_payload["sources"],
        counts=EvidenceCountsResponse(**evidence_payload["counts"]),
    )
    how_verified_text = (
        f"{explainability_payload['summary']} Evidence query: {evidence_payload['query']}. "
        f"Supports={evidence_payload['counts']['supports']}, contradicts={evidence_payload['counts']['contradicts']}, "
        f"neutral={evidence_payload['counts']['neutral']}, unknown={evidence_payload['counts']['unknown']}."
    )
    evidence_summary_text = (
        "No trusted source records were returned for this request."
        if not evidence_payload["sources"]
        else (
            f"Trusted-source alignment includes {len(evidence_payload['sources'])} source records. "
            f"Supports={evidence_payload['counts']['supports']}, contradicts={evidence_payload['counts']['contradicts']}, "
            f"neutral={evidence_payload['counts']['neutral']}, unknown={evidence_payload['counts']['unknown']}."
        )
    )
    rewrite_payload = {
        "query": normalized_text,
        "mode": payload.input_type,
        "verdict": {
            "label": verdict.label,
            "confidence_band": verdict.confidence_band,
            "summary": verdict.summary,
        },
        "prediction": {
            "class_name": prediction["predicted_class_name"],
            "confidence": prediction["confidence"],
        },
        "verdict_reason": verdict.summary,
        "how_verified": how_verified_text,
        "evidence_summary": evidence_summary_text,
        "explainability": {
            "summary": explainability_payload["summary"],
            "highlights": explainability_payload["highlights"][:6],
        },
        "evidence_counts": evidence_payload["counts"],
        "top_sources": [
            {
                "source_name": source["source_name"],
                "title": source["title"],
                "stance": source["stance"],
                "snippet": source["snippet"],
            }
            for source in evidence_payload["sources"][:4]
        ],
        "disclaimer": DISCLAIMER,
    }
    with timings.track("rewrite"):
        presentation_payload = await container.ollama_rewrite_service.rewrite(rewrite_payload)
    input_metadata = InputMetadata(
        input_type=payload.input_type,
        raw_text=raw_text,
        normalized_text=normalized_text,
        url=url,
        source_domain=source_domain,
        page_title=page_title,
        canonical_url=canonical_url,
        extraction_diagnostics=extraction_diagnostics,
    )
    timing_values = timings.finalize_total()

    persisted_chat_ids = {"chat_session_id": None, "user_message_id": None, "assistant_message_id": None}

    response_payload = AnalyzeResponse(
        request_id=request_id,
        chat_session_id=None,
        user_message_id=None,
        assistant_message_id=None,
        input=input_metadata,
        model=model_response,
        verdict=verdict,
        explainability=explainability_response,
        evidence=evidence_response,
        presentation=PresentationResponse(**presentation_payload),
        disclaimer=DISCLAIMER,
        timing_ms=TimingResponse(
            extraction=timing_values.get("extraction", 0),
            inference=timing_values.get("inference", 0),
            explainability=timing_values.get("explainability", 0),
            evidence=timing_values.get("evidence", 0),
            total=timing_values["total"],
        ),
    )

    if current_user is not None:
        persisted_chat_ids = await container.chat_service.persist_analysis_exchange(
            user=current_user,
            session_id=payload.chat_session_id,
            input_type=payload.input_type,
            query_text=normalized_text,
            title_hint=page_title,
            client_message_id=payload.client_message_id,
            analysis_snapshot=response_payload.model_dump(mode="json"),
        )

    await container.cache_service.record_analysis(
        {
            "request_id": request_id,
            "user_id": current_user.id if current_user is not None else None,
            "chat_session_id": persisted_chat_ids["chat_session_id"],
            "input_type": payload.input_type,
            "text_hash": text_hash(normalized_text),
            "preview": preview_text(normalized_text, 160),
            "source_domain": source_domain,
            "page_title": page_title,
            "final_verdict": verdict.label,
            "confidence": verdict.confidence if verdict.confidence is not None else model_response.confidence,
            "raw_model_confidence": model_response.confidence,
            "calibration_adjusted": verdict.calibration_adjusted,
            "evidence_counts": evidence_payload["counts"],
            "timing_ms": timing_values,
            "created_at": datetime.now(UTC),
        }
    )

    logger.info(
        "analysis.complete",
        request_id=request_id,
        verdict=verdict.label,
        confidence=model_response.confidence,
        text_hash=text_hash(normalized_text),
    )

    response_payload.chat_session_id = persisted_chat_ids["chat_session_id"]
    response_payload.user_message_id = persisted_chat_ids["user_message_id"]
    response_payload.assistant_message_id = persisted_chat_ids["assistant_message_id"]

    return response_payload
