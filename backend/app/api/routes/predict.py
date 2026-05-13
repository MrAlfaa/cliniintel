"""Raw prediction endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_container
from app.core.exceptions import AppError
from app.models.schemas import ModelPredictionResponse, PredictRequest
from app.services.container import AppContainer
from app.utils.text import normalize_text, text_hash


router = APIRouter(tags=["prediction"])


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


@router.post("/api/predict", response_model=ModelPredictionResponse)
async def predict(payload: PredictRequest, container: AppContainer = Depends(get_container)) -> ModelPredictionResponse:
    """Return raw classifier inference for debugging and internal use."""

    normalized = normalize_text(payload.text, container.settings.max_input_characters)
    if normalized.strip():
        scope_result = container.medical_scope_service.assess(normalized)
        if not scope_result.is_medical or not scope_result.is_verifiable_claim:
            raise _scope_error(scope_result)
    if len(normalized) < container.settings.min_text_length:
        raise AppError(
            code="INVALID_TEXT",
            message="The provided text is too short for model inference.",
            status_code=422,
            details={"min_length": container.settings.min_text_length},
        )

    cache_key = text_hash(normalized)
    cached = await container.cache_service.get("inference", cache_key)
    if cached:
        return ModelPredictionResponse(**cached)

    result = container.model_service.predict(normalized)
    await container.cache_service.set("inference", cache_key, result)
    return ModelPredictionResponse(**result)
