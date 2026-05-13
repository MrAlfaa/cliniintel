"""Application service container and lifecycle helpers."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC

from bson.codec_options import CodecOptions
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import Settings
from app.core.exceptions import ConfigurationError
from app.core.logging import get_logger
from app.services.cache_service import CacheService
from app.services.chat_service import ChatService
from app.services.evidence_service import EvidenceService
from app.services.explainability_service import ExplainabilityService
from app.services.extraction_service import ExtractionService
from app.services.medical_scope_service import MedicalScopeService
from app.services.model_service import ModelService
from app.services.ollama_rewrite_service import OllamaRewriteService
from app.services.query_builder import QueryBuilder
from app.services.stance_service import StanceService
from app.services.auth_service import AuthService
from app.services.verdict_service import VerdictService


logger = get_logger(__name__)


@dataclass
class AppContainer:
    """Runtime dependency container."""

    settings: Settings
    mongodb_client: AsyncIOMotorClient | None
    database: AsyncIOMotorDatabase | None
    cache_service: CacheService
    auth_service: AuthService
    chat_service: ChatService
    model_service: ModelService
    extraction_service: ExtractionService
    evidence_service: EvidenceService
    explainability_service: ExplainabilityService
    medical_scope_service: MedicalScopeService
    ollama_rewrite_service: OllamaRewriteService
    verdict_service: VerdictService

    @property
    def database_connected(self) -> bool:
        return self.database is not None


async def create_container(settings: Settings) -> AppContainer:
    """Create and initialize the application container."""

    logger.info("startup.begin", model_dir=str(settings.model_dir_resolved))
    client: AsyncIOMotorClient | None = AsyncIOMotorClient(
        settings.mongodb_url,
        serverSelectionTimeoutMS=5000,
        tz_aware=True,
    )
    database: AsyncIOMotorDatabase | None = client.get_database(
        settings.mongodb_db_name,
        codec_options=CodecOptions(tz_aware=True, tzinfo=UTC),
    )

    try:
        await client.admin.command("ping")
    except Exception as exc:  # pragma: no cover - exercised in startup tests
        if settings.mongodb_required or settings.app_env == "production":
            raise ConfigurationError("Failed to connect to MongoDB Atlas.", {"reason": str(exc)}) from exc
        logger.warning(
            "startup.mongodb_unavailable",
            mode="memory-only-cache",
            reason=str(exc),
        )
        client.close()
        client = None
        database = None

    cache_service = CacheService(database=database, ttl_seconds=settings.cache_ttl_seconds)
    await cache_service.ensure_indexes()
    auth_service = AuthService(settings=settings, database=database)
    await auth_service.ensure_indexes()
    chat_service = ChatService(database=database)
    await chat_service.ensure_indexes()

    model_service = ModelService(settings)
    model_service.load()

    stance_service = StanceService()
    query_builder = QueryBuilder()
    extraction_service = ExtractionService(settings=settings, cache_service=cache_service)
    evidence_service = EvidenceService(
        settings=settings,
        cache_service=cache_service,
        stance_service=stance_service,
        query_builder=query_builder,
    )
    explainability_service = ExplainabilityService(model_service=model_service, settings=settings)
    medical_scope_service = MedicalScopeService(settings=settings)
    ollama_rewrite_service = OllamaRewriteService(settings=settings, cache_service=cache_service)
    verdict_service = VerdictService(settings=settings)

    logger.info(
        "startup.ready",
        device=model_service.device,
        model_name=model_service.model_name,
        database_connected=database is not None,
        ollama_enabled=settings.ollama_enabled,
        ollama_model=settings.ollama_model if settings.ollama_enabled else None,
    )
    return AppContainer(
        settings=settings,
        mongodb_client=client,
        database=database,
        cache_service=cache_service,
        auth_service=auth_service,
        chat_service=chat_service,
        model_service=model_service,
        extraction_service=extraction_service,
        evidence_service=evidence_service,
        explainability_service=explainability_service,
        medical_scope_service=medical_scope_service,
        ollama_rewrite_service=ollama_rewrite_service,
        verdict_service=verdict_service,
    )


async def shutdown_container(container: AppContainer) -> None:
    """Close runtime resources."""

    if container.mongodb_client is not None:
        container.mongodb_client.close()
