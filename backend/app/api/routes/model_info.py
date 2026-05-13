"""Model diagnostics endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_container
from app.models.schemas import ModelInfoResponse
from app.services.container import AppContainer


router = APIRouter(tags=["model"])


@router.get("/api/model/info", response_model=ModelInfoResponse)
async def model_info(container: AppContainer = Depends(get_container)) -> ModelInfoResponse:
    """Return model metadata."""

    return ModelInfoResponse(**container.model_service.metadata())
