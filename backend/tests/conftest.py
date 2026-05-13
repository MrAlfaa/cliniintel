"""Test fixtures for the ClinicalIntel backend."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.main import create_app
from app.models.schemas import VerdictResponse
from app.services.auth_service import AuthUser
from app.services.container import AppContainer


class FakeCacheService:
    def __init__(self) -> None:
        self.storage: dict[tuple[str, str], dict] = {}
        self.analysis_records: list[dict] = []

    async def get(self, namespace: str, cache_key: str):
        return self.storage.get((namespace, cache_key))

    async def set(self, namespace: str, cache_key: str, payload: dict) -> None:
        self.storage[(namespace, cache_key)] = payload

    async def record_analysis(self, payload: dict) -> None:
        self.analysis_records.append(payload)


class FakeModelService:
    loaded = True
    device = "cpu"
    model_name = "distilbert_model"

    def predict(self, text: str) -> dict:
        if "sugar" in text.lower():
            return {
                "model_name": self.model_name,
                "device": self.device,
                "predicted_class_id": 0,
                "predicted_class_name": "misinformation",
                "confidence": 0.94,
                "probabilities": {"misinformation": 0.94, "true": 0.06},
            }
        return {
            "model_name": self.model_name,
            "device": self.device,
            "predicted_class_id": 1,
            "predicted_class_name": "true",
            "confidence": 0.91,
            "probabilities": {"misinformation": 0.09, "true": 0.91},
        }

    def metadata(self) -> dict:
        return {
            "model_name": self.model_name,
            "load_path": str(Path("backend/final_best_model").resolve()),
            "device": self.device,
            "label_mapping": {"misinformation": 0, "true": 1},
            "id_to_label": {0: "misinformation", 1: "true"},
            "max_input_length": 512,
            "loaded": True,
        }


class FakeExtractionService:
    def __init__(self) -> None:
        self.fail = False

    async def extract(self, url: str, *, require_article: bool = False) -> dict:
        if self.fail:
            from app.core.exceptions import AppError

            raise AppError(
                code="URL_EXTRACTION_FAILED",
                message="The provided URL could not be processed.",
                status_code=422,
                details={"url": url},
            )

        trimmed_url = url.rstrip("/")
        is_news_medical_homepage = trimmed_url.endswith("news-medical.net") or trimmed_url.endswith("www.news-medical.net")
        is_article_like = not is_news_medical_homepage or "/news/" in url
        if require_article and not is_article_like:
            from app.core.exceptions import AppError

            raise AppError(
                code="URL_NOT_ARTICLE",
                message="Please paste a specific medical article, guidance page, or PubMed record URL for analysis.",
                status_code=422,
                details={
                    "diagnostics": {
                        "is_article_like": False,
                        "url_kind": "homepage",
                        "content_length": 1200,
                        "paragraph_count": 1,
                    }
                },
            )

        return {
            "url": url,
            "canonical_url": url,
            "source_domain": "news-medical.net" if "news-medical.net" in url else "example.org",
            "page_title": "Example medical article",
            "raw_text": "COVID vaccines reduce severe disease according to public health evidence.",
            "normalized_text": "COVID vaccines reduce severe disease according to public health evidence.",
            "diagnostics": {
                "reason": "success",
                "is_article_like": True,
                "url_kind": "article",
                "content_length": 72,
                "paragraph_count": 2,
                "extraction_strategy": "test",
            },
        }


class FakeEvidenceService:
    def __init__(self) -> None:
        self.fail = False
        self.last_checked = __import__("datetime").datetime.now(__import__("datetime").UTC)

    async def retrieve(self, text: str) -> dict:
        if self.fail:
            raise RuntimeError("upstream down")
        if "sugar" in text.lower():
            return {
                "query": "sugar cancer",
                "sources": [
                {
                    "source_name": "PubMed",
                    "title": "Cancer metabolism review",
                    "url": "https://pubmed.ncbi.nlm.nih.gov/1/",
                    "exact_url": "https://pubmed.ncbi.nlm.nih.gov/1/",
                    "search_url": "https://pubmed.ncbi.nlm.nih.gov/?term=sugar+cancer",
                    "link_type": "record",
                    "snippet": "No evidence supports sugar as a cure for cancer.",
                    "stance": "contradicts",
                    "relevance_score": 0.88,
                }
            ],
                "counts": {"supports": 0, "contradicts": 1, "neutral": 0, "unknown": 0},
                "upstream_failures": 0,
            }
        return {
            "query": "covid vaccine severe disease",
            "sources": [
                {
                    "source_name": "WHO",
                    "title": "Vaccination reduces severe disease",
                    "url": "https://www.who.int/example",
                    "exact_url": "https://www.who.int/example",
                    "search_url": "https://www.who.int/search?query=covid+vaccine+severe+disease",
                    "link_type": "record",
                    "snippet": "Vaccination reduces severe disease and hospitalization.",
                    "stance": "supports",
                    "relevance_score": 0.84,
                }
            ],
            "counts": {"supports": 1, "contradicts": 0, "neutral": 0, "unknown": 0},
            "upstream_failures": 0,
        }

    def provider_status(self) -> list[dict]:
        timestamp = self.last_checked
        return [
            {"provider": "PubMed", "enabled": True, "healthy": True, "last_checked": timestamp},
            {"provider": "WHO", "enabled": True, "healthy": True, "last_checked": timestamp},
            {"provider": "CDC", "enabled": True, "healthy": True, "last_checked": timestamp},
        ]


class FakeExplainabilityService:
    def explain(self, text: str, base_prediction: dict) -> dict:
        token = "sugar" if "sugar" in text.lower() else "severe disease"
        return {
            "method": "heuristic",
            "highlights": [{"text": token, "weight": 0.63}],
            "summary": "Model cue highlights focused on salient claim phrases.",
        }


class FakeMedicalScopeService:
    def assess(
        self,
        text: str,
        source_domain: str | None = None,
        page_title: str | None = None,
        allow_article_review: bool = False,
    ):
        normalized = text.lower()
        if "cricket" in normalized or "javascript" in normalized or "movie" in normalized:
            return SimpleNamespace(
                is_medical=False,
                is_verifiable_claim=False,
                score=0.5,
                matched_terms=[],
                reason="Input does not contain enough medical concepts for ClinicalIntel's verification scope.",
            )
        if "what is diabetes" in normalized or "should i take" in normalized:
            return SimpleNamespace(
                is_medical=True,
                is_verifiable_claim=False,
                score=4.2,
                matched_terms=["diabetes"],
                reason="Input is medical, but it is not phrased as a verifiable medical claim or article review request.",
            )
        return SimpleNamespace(
            is_medical=True,
            is_verifiable_claim=True,
            score=5.5,
            matched_terms=["covid", "vaccine"],
            reason="Input is within ClinicalIntel's medical verification scope.",
        )


class FakeOllamaRewriteService:
    def __init__(self) -> None:
        self.fail = False

    async def rewrite(self, payload: dict) -> dict:
        if self.fail:
            return {
                "assistant_summary": payload["verdict"]["summary"],
                "why_flagged": payload["verdict_reason"],
                "how_verified": payload["how_verified"],
                "evidence_narrative": payload["evidence_summary"],
                "rewrite_model": None,
                "rewrite_fallback_used": True,
            }

        return {
            "assistant_summary": f"ClinicalIntel review: {payload['verdict']['summary']}",
            "why_flagged": payload["verdict_reason"],
            "how_verified": payload["how_verified"],
            "evidence_narrative": payload["evidence_summary"],
            "rewrite_model": "gpt-oss:20b-cloud",
            "rewrite_fallback_used": False,
        }


class FakeVerdictService:
    def compose(self, prediction: dict, evidence: dict, extraction_failed: bool = False) -> VerdictResponse:
        if extraction_failed or (not evidence.get("sources") and prediction["confidence"] < 0.85):
            return VerdictResponse(
                label="Needs More Evidence",
                confidence_band="uncertain",
                summary="The current evidence base is too weak or incomplete for a stronger determination.",
            )
        if prediction["predicted_class_name"] == "misinformation":
            return VerdictResponse(
                label="Likely Misleading",
                confidence_band="strong",
                summary="This claim is likely misleading based on strong classifier output and currently retrieved evidence.",
            )
        return VerdictResponse(
            label="Likely Verifiable",
            confidence_band="strong",
            summary="This claim is likely verifiable based on strong classifier output and aligned retrieved evidence.",
        )


class FakeAuthService:
    def __init__(self) -> None:
        self.user = AuthUser(
            id="user-1",
            name="Dr. Test User",
            email="test@clinicalintel.ai",
            institution="ClinicalIntel Lab",
            role="Research Lead",
            initials="DT",
        )

    async def register_user(self, *, name: str, email: str, institution: str, password: str) -> AuthUser:
        del password
        self.user = AuthUser(
            id="user-1",
            name=name,
            email=email,
            institution=institution,
            role="Clinical Reviewer",
            initials="".join(part[:1].upper() for part in name.split()[:2]) or "CI",
        )
        return self.user

    async def authenticate(self, *, email: str, password: str) -> AuthUser:
        del password
        return AuthUser(
            id="user-1",
            name="Dr. Test User",
            email=email,
            institution="ClinicalIntel Lab",
            role="Research Lead",
            initials="DT",
        )

    async def create_session(self, user: AuthUser) -> str:
        del user
        return "fake-session-token"

    async def get_user_from_session(self, raw_token: str | None) -> AuthUser | None:
        if raw_token:
            return self.user
        return None

    async def destroy_session(self, raw_token: str | None) -> None:
        del raw_token


class FakeChatService:
    def __init__(self) -> None:
        self.sessions: dict[str, dict] = {}
        self.messages: dict[str, list[dict]] = {}

    async def list_sessions(self, user: AuthUser, limit: int = 30) -> list[dict]:
        del user
        items = list(self.sessions.values())
        items.sort(key=lambda item: item["updated_at"], reverse=True)
        return items[:limit]

    async def create_session(self, user: AuthUser, title: str | None = None) -> dict:
        from datetime import UTC, datetime

        del user
        now = datetime.now(UTC)
        session = {
            "session_id": "session-1" if not self.sessions else f"session-{len(self.sessions) + 1}",
            "title": title or "New chat",
            "updated_at": now,
            "message_count": 0,
            "last_message_preview": None,
            "archived_at": None,
        }
        self.sessions[session["session_id"]] = session
        self.messages.setdefault(session["session_id"], [])
        return session

    async def get_session_detail(self, user: AuthUser, session_id: str) -> dict:
        del user
        return {"session": self.sessions[session_id], "messages": self.messages.get(session_id, [])}

    async def archive_session(self, user: AuthUser, session_id: str) -> None:
        del user
        self.sessions[session_id]["archived_at"] = True

    async def persist_analysis_exchange(
        self,
        *,
        user: AuthUser,
        session_id: str | None,
        input_type: str,
        query_text: str,
        title_hint: str | None,
        client_message_id: str | None,
        analysis_snapshot: dict,
    ) -> dict[str, str]:
        del title_hint, client_message_id
        session = self.sessions.get(session_id) if session_id else None
        if session is None:
            session = await self.create_session(user, title=query_text[:72])
        user_message = {
            "message_id": "user-message-1",
            "role": "user",
            "content": query_text,
            "input_type": input_type,
            "created_at": __import__("datetime").datetime.now(__import__("datetime").UTC),
        }
        assistant_message = {
            "message_id": "assistant-message-1",
            "role": "assistant",
            "content": analysis_snapshot["presentation"]["assistant_summary"],
            "analysis_snapshot": analysis_snapshot,
            "created_at": __import__("datetime").datetime.now(__import__("datetime").UTC),
        }
        self.messages.setdefault(session["session_id"], []).extend([user_message, assistant_message])
        session["message_count"] = len(self.messages[session["session_id"]])
        session["last_message_preview"] = query_text[:120]
        return {
            "chat_session_id": session["session_id"],
            "user_message_id": user_message["message_id"],
            "assistant_message_id": assistant_message["message_id"],
        }


@dataclass
class FakeSettings:
    app_version: str = "0.1.0"
    app_env: str = "development"
    pubmed_enabled: bool = True
    who_enabled: bool = True
    cdc_enabled: bool = True
    ollama_enabled: bool = True
    ollama_model: str = "gpt-oss:20b-cloud"
    max_input_characters: int = 6000
    min_text_length: int = 20
    medical_scope_threshold: float = 3.0
    frontend_origins: list[str] = None  # type: ignore[assignment]
    log_level: str = "INFO"
    max_request_body_bytes: int = 65536
    session_cookie_name: str = "clinicalintel_session"
    session_ttl_days: int = 14
    session_cookie_secure: bool = False
    min_password_length: int = 8

    def __post_init__(self) -> None:
        if self.frontend_origins is None:
            self.frontend_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]


@pytest.fixture
def fake_container() -> AppContainer:
    settings = FakeSettings()
    return AppContainer(
        settings=settings,  # type: ignore[arg-type]
        mongodb_client=None,
        database=None,
        cache_service=FakeCacheService(),
        auth_service=FakeAuthService(),
        chat_service=FakeChatService(),
        model_service=FakeModelService(),
        extraction_service=FakeExtractionService(),
        evidence_service=FakeEvidenceService(),
        explainability_service=FakeExplainabilityService(),
        medical_scope_service=FakeMedicalScopeService(),
        ollama_rewrite_service=FakeOllamaRewriteService(),
        verdict_service=FakeVerdictService(),
    )


@pytest.fixture
def client(fake_container: AppContainer) -> TestClient:
    app = create_app(container=fake_container, settings=fake_container.settings, use_lifespan=False)  # type: ignore[arg-type]
    app.dependency_overrides[get_current_user] = lambda: fake_container.auth_service.user
    return TestClient(app)
