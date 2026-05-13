"""URL extraction endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.api.deps import get_container
from app.models.schemas import ExtractRequest, ExtractResponse
from app.services.container import AppContainer
from app.utils.text import preview_text


router = APIRouter(tags=["extraction"])


@router.post("/api/extract", response_model=ExtractResponse)
async def extract_url(
    payload: ExtractRequest,
    request: Request,
    container: AppContainer = Depends(get_container),
) -> ExtractResponse:
    """Extract readable article text and metadata from a URL."""

    extracted = await container.extraction_service.extract(str(payload.url))
    scope_result = container.medical_scope_service.assess(
        extracted["normalized_text"],
        source_domain=extracted["source_domain"],
        page_title=extracted.get("page_title"),
        allow_article_review=bool(extracted["diagnostics"].get("is_article_like")),
    )

    diagnostics = dict(extracted["diagnostics"])
    diagnostics["scope"] = {
        "is_medical": scope_result.is_medical,
        "is_verifiable_claim": scope_result.is_verifiable_claim,
        "score": scope_result.score,
        "matched_terms": scope_result.matched_terms,
        "reason": scope_result.reason,
    }
    return ExtractResponse(
        request_id=request.state.request_id,
        url=extracted["url"],
        canonical_url=extracted.get("canonical_url"),
        source_domain=extracted["source_domain"],
        page_title=extracted.get("page_title"),
        clean_text_preview=preview_text(extracted["normalized_text"], 500),
        extraction_diagnostics=diagnostics,
    )
