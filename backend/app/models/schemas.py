"""Pydantic request and response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl, model_validator


class ErrorPayload(BaseModel):
    code: str
    message: str
    details: dict = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    error: ErrorPayload


class AnalyzeRequest(BaseModel):
    input_type: Literal["text", "url"]
    text: str | None = None
    url: HttpUrl | None = None
    chat_session_id: str | None = None
    client_message_id: str | None = None

    @model_validator(mode="after")
    def validate_payload(self) -> "AnalyzeRequest":
        if self.input_type == "text" and not self.text:
            raise ValueError("text is required when input_type is 'text'.")
        if self.input_type == "url" and not self.url:
            raise ValueError("url is required when input_type is 'url'.")
        return self


class PredictRequest(BaseModel):
    text: str


class ExtractRequest(BaseModel):
    url: HttpUrl


class EvidenceRequest(BaseModel):
    text: str | None = None
    url: HttpUrl | None = None

    @model_validator(mode="after")
    def validate_payload(self) -> "EvidenceRequest":
        if not self.text and not self.url:
            raise ValueError("Either text or url must be provided.")
        return self


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    database_connected: bool
    version: str
    device: str
    timestamp: datetime


class ModelInfoResponse(BaseModel):
    model_name: str
    load_path: str
    device: str
    label_mapping: dict[str, int]
    id_to_label: dict[int, str]
    max_input_length: int
    loaded: bool


class InputMetadata(BaseModel):
    input_type: Literal["text", "url"]
    raw_text: str | None
    normalized_text: str | None
    url: str | None
    source_domain: str | None
    page_title: str | None
    canonical_url: str | None = None
    extraction_diagnostics: dict = Field(default_factory=dict)


class ModelPredictionResponse(BaseModel):
    model_name: str
    device: str
    predicted_class_id: int
    predicted_class_name: str
    confidence: float
    probabilities: dict[str, float]


class VerdictResponse(BaseModel):
    label: Literal["Likely Verifiable", "Likely Misleading", "Uncertain", "Needs More Evidence"]
    confidence_band: Literal["strong", "moderate", "uncertain"]
    summary: str
    confidence: float | None = None
    raw_model_confidence: float | None = None
    calibration_adjusted: bool = False
    calibration_note: str | None = None


class ExplainabilityHighlight(BaseModel):
    text: str
    weight: float


class ExplainabilityResponse(BaseModel):
    method: Literal["shap", "heuristic"]
    highlights: list[ExplainabilityHighlight]
    summary: str


class PresentationResponse(BaseModel):
    assistant_summary: str
    why_flagged: str
    how_verified: str
    evidence_narrative: str | None = None
    rewrite_model: str | None = None
    rewrite_fallback_used: bool = False


class EvidenceSourceResponse(BaseModel):
    source_name: str
    title: str
    url: str
    snippet: str
    stance: Literal["supports", "contradicts", "neutral", "unknown"]
    relevance_score: float
    exact_url: str | None = None
    search_url: str | None = None
    link_type: Literal["record", "search", "none"] = "none"


class EvidenceCountsResponse(BaseModel):
    supports: int = 0
    contradicts: int = 0
    neutral: int = 0
    unknown: int = 0


class EvidenceResponse(BaseModel):
    query: str
    sources: list[EvidenceSourceResponse]
    counts: EvidenceCountsResponse


class TimingResponse(BaseModel):
    extraction: int = 0
    inference: int = 0
    explainability: int = 0
    evidence: int = 0
    total: int


class AnalyzeResponse(BaseModel):
    request_id: str
    chat_session_id: str | None = None
    user_message_id: str | None = None
    assistant_message_id: str | None = None
    input: InputMetadata
    model: ModelPredictionResponse
    verdict: VerdictResponse
    explainability: ExplainabilityResponse
    evidence: EvidenceResponse
    presentation: PresentationResponse | None = None
    disclaimer: str
    timing_ms: TimingResponse


class ExtractResponse(BaseModel):
    request_id: str
    url: str
    canonical_url: str | None
    source_domain: str
    page_title: str | None
    clean_text_preview: str
    extraction_diagnostics: dict


class SourceStatusResponse(BaseModel):
    provider: str
    enabled: bool
    healthy: bool
    last_checked: datetime


class FeedEntryResponse(BaseModel):
    id: str
    claim: str
    verdict: Literal["verifiable", "misleading", "neutral-emerging"]
    confidence: int
    summary: str
    source_label: str
    category: str
    created_at: datetime | None = None
    evidence_summary: str | None = None


class ReportRowResponse(BaseModel):
    id: str
    claim: str
    date: str
    verdict: Literal["likely-verifiable", "likely-misleading", "uncertain", "needs-more-evidence"]
    confidence: int


class ReportMetricResponse(BaseModel):
    id: str
    label: str
    value: str
    change: str


class ReportListResponse(BaseModel):
    metrics: list[ReportMetricResponse]
    rows: list[ReportRowResponse]


class ReportDetailResponse(BaseModel):
    id: str
    claim: str
    date: str
    verdict: Literal["likely-verifiable", "likely-misleading", "uncertain", "needs-more-evidence"]
    confidence: int
    source_domain: str | None = None
    page_title: str | None = None
    evidence_counts: dict = Field(default_factory=dict)
    timing_ms: dict = Field(default_factory=dict)
    summary: str | None = None


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    institution: str
    role: str
    initials: str


class SignUpRequest(BaseModel):
    full_name: str
    email: str
    institution: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    user: UserResponse


class ChatSessionSummaryResponse(BaseModel):
    id: str
    title: str
    updated_at: datetime
    message_count: int
    last_message_preview: str | None = None


class CreateChatSessionRequest(BaseModel):
    title: str | None = None


class ChatMessageResponse(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime
    input_type: Literal["text", "url"] | None = None
    analysis_snapshot: AnalyzeResponse | None = None


class ChatSessionDetailResponse(BaseModel):
    session: ChatSessionSummaryResponse
    messages: list[ChatMessageResponse]
