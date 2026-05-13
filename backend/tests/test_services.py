"""Service-level tests."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from app.core.config import Settings
from app.core.exceptions import ConfigurationError
from app.services.auth_service import AuthService, AuthUser
from app.services.chat_service import ChatService
from app.services.container import create_container
from app.services.medical_scope_service import MedicalScopeService
from app.services.model_service import ModelService
from app.services.ollama_rewrite_service import OllamaRewriteService
from app.services.verdict_service import VerdictService
from app.utils.urls import validate_public_http_url


def test_verdict_mapping_strong_true():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = VerdictService(settings)

    result = service.compose(
        prediction={"predicted_class_name": "true", "confidence": 0.91},
        evidence={"sources": [{}], "counts": {"supports": 2, "contradicts": 0, "neutral": 0, "unknown": 0}},
    )

    assert result.label == "Likely Verifiable"
    assert result.confidence == 0.91


def test_verdict_mapping_mixed_evidence():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = VerdictService(settings)

    result = service.compose(
        prediction={"predicted_class_name": "true", "confidence": 0.71},
        evidence={"sources": [{}], "counts": {"supports": 1, "contradicts": 1, "neutral": 0, "unknown": 0}},
    )

    assert result.label == "Uncertain"


def test_verdict_calibrates_against_strong_supporting_evidence():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = VerdictService(settings)

    result = service.compose(
        prediction={"predicted_class_name": "misinformation", "confidence": 0.99},
        evidence={
            "sources": [{"stance": "supports", "relevance_score": 0.94, "link_type": "record"}],
            "counts": {"supports": 1, "contradicts": 0, "neutral": 0, "unknown": 0},
        },
    )

    assert result.label == "Likely Verifiable"
    assert result.confidence == 0.91
    assert result.raw_model_confidence == 0.99
    assert result.calibration_adjusted is True


def test_verdict_downgrades_unknown_evidence():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = VerdictService(settings)

    result = service.compose(
        prediction={"predicted_class_name": "misinformation", "confidence": 0.99},
        evidence={
            "sources": [{"stance": "unknown", "relevance_score": 0.4, "link_type": "record"}],
            "counts": {"supports": 0, "contradicts": 0, "neutral": 0, "unknown": 1},
        },
    )

    assert result.label == "Uncertain"
    assert result.confidence == 0.62


def test_private_url_rejected():
    with pytest.raises(Exception):
        validate_public_http_url("http://127.0.0.1/internal")


def test_startup_missing_model_fails():
    settings = Settings(
        MONGODB_URL="mongodb://localhost:27017",
        MODEL_DIR=Path("does-not-exist"),
    )
    service = ModelService(settings)

    with pytest.raises(ConfigurationError):
        service.load()


@pytest.mark.asyncio
async def test_invalid_mongo_connection_fails_startup():
    settings = Settings(
        MONGODB_URL="mongodb://127.0.0.1:1",
        MONGODB_REQUIRED=True,
        MODEL_DIR=Path("final_best_model"),
    )

    with pytest.raises(ConfigurationError):
        await create_container(settings)


@pytest.mark.asyncio
async def test_invalid_mongo_connection_uses_memory_cache_in_development():
    settings = Settings(
        MONGODB_URL="mongodb://127.0.0.1:1",
        MONGODB_REQUIRED=False,
        MODEL_DIR=Path(__file__).resolve().parents[1] / "final_best_model",
    )

    container = await create_container(settings)

    assert container.database_connected is False
    await container.cache_service.set("inference", "key", {"value": "cached"})
    assert await container.cache_service.get("inference", "key") == {"value": "cached"}


def test_real_model_smoke_load():
    model_dir = Path(__file__).resolve().parents[1] / "final_best_model"
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=model_dir)
    service = ModelService(settings)
    service.load()

    result = service.predict("COVID vaccines reduce severe disease according to public health studies.")
    assert result["predicted_class_name"] in {"misinformation", "true"}


def test_medical_scope_accepts_medical_claim():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = MedicalScopeService(settings)

    result = service.assess("Do COVID-19 vaccines reduce severe disease?")

    assert result.is_medical is True
    assert result.is_verifiable_claim is True


def test_medical_scope_accepts_vitamin_c_cold_claim():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = MedicalScopeService(settings)

    result = service.assess("Can vitamin C prevent colds?")

    assert result.is_medical is True
    assert result.is_verifiable_claim is True


def test_medical_scope_rejects_non_medical_input():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = MedicalScopeService(settings)

    result = service.assess("Who won the cricket match yesterday?")

    assert result.is_medical is False


def test_medical_scope_rejects_medical_but_non_verifiable_question():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = MedicalScopeService(settings)

    result = service.assess("What is diabetes?")

    assert result.is_medical is True
    assert result.is_verifiable_claim is False


def test_medical_scope_allows_url_article_review_copy():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = MedicalScopeService(settings)

    result = service.assess(
        "This article reviews insulin resistance, diabetes, glucose metabolism, and clinical research findings.",
        source_domain="news-medical.net",
        page_title="Scientists discover molecular fingerprints of insulin resistance",
        allow_article_review=True,
    )

    assert result.is_medical is True
    assert result.is_verifiable_claim is True


def test_ollama_rewrite_normalizes_non_string_fields():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = OllamaRewriteService(settings, cache_service=None)
    fallback = {
        "assistant_summary": "Fallback summary.",
        "why_flagged": "Fallback reason.",
        "how_verified": "Fallback verification.",
        "evidence_narrative": "Fallback evidence.",
        "rewrite_model": None,
        "rewrite_fallback_used": True,
    }

    result = service._normalize_rewrite(  # noqa: SLF001 - validates defensive LLM-output sanitation.
        {
            "assistant_summary": "Clear summary.",
            "why_flagged": "Clear reason.",
            "how_verified": "Clear verification.",
            "evidence_narrative": [{"source_name": "CDC"}],
            "rewrite_model": "gpt-oss:20b-cloud",
            "rewrite_fallback_used": False,
        },
        fallback,
    )

    assert result["assistant_summary"] == "Clear summary."
    assert result["evidence_narrative"] == "Fallback evidence."


@pytest.mark.asyncio
async def test_auth_service_handles_naive_session_expiry_datetime():
    settings = Settings(MONGODB_URL="mongodb://example.com", MODEL_DIR=Path("final_best_model"))
    service = AuthService(settings=settings, database=None)
    user = await service.register_user(
        name="Dr. Session Tester",
        email="session@test.local",
        institution="ClinicalIntel Lab",
        password="strong-password",
    )
    raw_token = await service.create_session(user)
    session_hash = service._hash_session_token(raw_token)  # noqa: SLF001 - targeted regression coverage.
    service._memory_sessions[session_hash]["expires_at"] = datetime.utcnow() - timedelta(minutes=5)  # noqa: DTZ003

    assert await service.get_user_from_session(raw_token) is None


@pytest.mark.asyncio
async def test_chat_service_normalizes_naive_session_datetimes():
    service = ChatService(database=None)
    user = AuthUser(
        id="user-1",
        name="Dr. Session Tester",
        email="session@test.local",
        institution="ClinicalIntel Lab",
        role="Research Lead",
        initials="DS",
    )
    session = await service.create_session(user, title="Naive session")
    service._memory_sessions[session["session_id"]]["updated_at"] = datetime.utcnow()  # noqa: DTZ003, SLF001

    sessions = await service.list_sessions(user)

    assert sessions[0]["updated_at"].tzinfo == UTC
