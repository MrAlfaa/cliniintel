"""Health and readiness endpoints."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends

from app.api.deps import get_container
from app.models.schemas import HealthResponse
from app.services.container import AppContainer


router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health(container: AppContainer = Depends(get_container)) -> HealthResponse:
    """Return service health and readiness."""

    return HealthResponse(
        status="ok",
        model_loaded=container.model_service.loaded,
        database_connected=container.database_connected,
        version=container.settings.app_version,
        device=container.model_service.device,
        timestamp=datetime.now(UTC),
    )
