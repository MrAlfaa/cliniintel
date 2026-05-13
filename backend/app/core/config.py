"""Application configuration."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, computed_field, field_validator
from typing import Annotated

from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_DIR = BASE_DIR / "final_best_model"


class Settings(BaseSettings):
    """Runtime settings sourced from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: Literal["development", "test", "production"] = Field(default="development", alias="APP_ENV")
    app_host: str = Field(default="127.0.0.1", alias="APP_HOST")
    app_port: int = Field(default=8000, alias="APP_PORT")
    frontend_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"],
        alias="FRONTEND_ORIGINS",
    )
    model_dir: Path = Field(default=DEFAULT_MODEL_DIR, alias="MODEL_DIR")
    mongodb_url: str = Field(alias="MONGODB_URL")
    mongodb_required: bool = Field(default=False, alias="MONGODB_REQUIRED")
    mongodb_db_name: str = Field(default="clinicalintel", alias="MONGODB_DB_NAME")
    session_cookie_name: str = Field(default="clinicalintel_session", alias="SESSION_COOKIE_NAME")
    session_ttl_days: int = Field(default=14, alias="SESSION_TTL_DAYS")
    session_cookie_secure: bool = Field(default=False, alias="SESSION_COOKIE_SECURE")
    request_timeout_seconds: float = Field(default=10.0, alias="REQUEST_TIMEOUT_SECONDS")
    pubmed_enabled: bool = Field(default=True, alias="PUBMED_ENABLED")
    who_enabled: bool = Field(default=True, alias="WHO_ENABLED")
    cdc_enabled: bool = Field(default=True, alias="CDC_ENABLED")
    ollama_enabled: bool = Field(default=False, alias="OLLAMA_ENABLED")
    ollama_api_key: str | None = Field(default=None, alias="OLLAMA_API_KEY")
    ollama_model: str = Field(default="gpt-oss:20b-cloud", alias="OLLAMA_MODEL")
    ollama_base_url: str = Field(default="https://ollama.com/api", alias="OLLAMA_BASE_URL")
    ollama_timeout_seconds: float = Field(default=12.0, alias="OLLAMA_TIMEOUT_SECONDS")
    medical_scope_threshold: float = Field(default=3.0, alias="MEDICAL_SCOPE_THRESHOLD")
    cache_ttl_seconds: int = Field(default=3600, alias="CACHE_TTL_SECONDS")
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    strong_confidence_threshold: float = Field(default=0.85)
    moderate_confidence_threshold: float = Field(default=0.65)
    min_text_length: int = Field(default=20)
    max_input_characters: int = Field(default=6000)
    max_article_characters: int = Field(default=12000)
    max_request_body_bytes: int = Field(default=65536)
    min_password_length: int = Field(default=8)
    explainability_max_candidates: int = Field(default=12)
    app_version: str = Field(default="0.1.0")
    user_agent: str = Field(default="ClinicalIntel/0.1 (+prototype health misinformation detector)")

    @computed_field
    @property
    def model_dir_resolved(self) -> Path:
        """Return the fully resolved model path."""

        return self.model_dir.resolve()

    @field_validator("frontend_origins", mode="before")
    @classmethod
    def parse_frontend_origins(cls, value: str | list[str]) -> list[str]:
        """Accept comma-separated or list origins."""

        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""

    return Settings()
