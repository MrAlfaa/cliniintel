"""Evidence retrieval endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.api.deps import get_container
from app.core.exceptions import AppError
from app.models.schemas import EvidenceRequest, EvidenceResponse, SourceStatusResponse
from app.services.container import AppContainer
from app.utils.text import normalize_text


router = APIRouter(tags=["evidence"])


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


@router.post("/api/evidence", response_model=EvidenceResponse)
async def evidence_lookup(
    payload: EvidenceRequest,
    request: Request,
    container: AppContainer = Depends(get_container),
) -> EvidenceResponse:
    """Retrieve evidence without running model inference."""

    source_domain = None
    page_title = None
    allow_article_review = False
    if payload.url is not None:
        extracted = await container.extraction_service.extract(str(payload.url), require_article=True)
        input_text = extracted["normalized_text"]
        source_domain = extracted["source_domain"]
        page_title = extracted.get("page_title")
        allow_article_review = True
    else:
        input_text = normalize_text(payload.text or "", container.settings.max_input_characters)

    if input_text.strip():
        scope_result = container.medical_scope_service.assess(
            input_text,
            source_domain=source_domain,
            page_title=page_title,
            allow_article_review=allow_article_review,
        )
        if not scope_result.is_medical or not scope_result.is_verifiable_claim:
            raise _scope_error(scope_result)
    if len(input_text) < container.settings.min_text_length:
        raise AppError(
            code="INVALID_TEXT",
            message="The provided text is too short for evidence retrieval.",
            status_code=422,
            details={"min_length": container.settings.min_text_length},
        )

    evidence = await container.evidence_service.retrieve(input_text)
    enabled_count = sum(
        [container.settings.pubmed_enabled, container.settings.who_enabled, container.settings.cdc_enabled]
    )
    if not evidence["sources"] and evidence["upstream_failures"] >= enabled_count:
        raise AppError(
            code="UPSTREAM_EVIDENCE_FAILURE",
            message="Evidence providers could not be reached.",
            status_code=424,
            details={"request_id": request.state.request_id},
        )

    return EvidenceResponse(**{"query": evidence["query"], "sources": evidence["sources"], "counts": evidence["counts"]})


@router.get("/api/sources/status", response_model=list[SourceStatusResponse])
async def sources_status(container: AppContainer = Depends(get_container)) -> list[SourceStatusResponse]:
    """Return evidence provider availability."""

    return [SourceStatusResponse(**item) for item in container.evidence_service.provider_status()]
