"""Feed and reports endpoints derived from saved analysis audit records."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends

from app.api.deps import get_container, get_current_user
from app.core.exceptions import AppError
from app.models.schemas import (
    FeedEntryResponse,
    ReportDetailResponse,
    ReportListResponse,
    ReportMetricResponse,
    ReportRowResponse,
)
from app.services.container import AppContainer
from app.services.auth_service import AuthUser


router = APIRouter(tags=["feed-reports"])


def _verdict_to_report_label(label: str) -> str:
    mapping = {
        "Likely Verifiable": "likely-verifiable",
        "Likely Misleading": "likely-misleading",
        "Uncertain": "uncertain",
        "Needs More Evidence": "needs-more-evidence",
    }
    return mapping.get(label, "needs-more-evidence")


def _verdict_to_feed_label(label: str) -> str:
    if label == "Likely Verifiable":
        return "verifiable"
    if label == "Likely Misleading":
        return "misleading"
    return "neutral-emerging"


def _format_date(value: Any) -> str:
    if isinstance(value, datetime):
        return value.strftime("%b %d, %Y")
    return "Recent"


def _confidence_percent(value: Any) -> int:
    try:
        numeric = float(value)
    except (TypeError, ValueError):
        return 0
    return round(numeric * 100) if numeric <= 1 else round(numeric)


def _summary_for_record(record: dict[str, Any]) -> str:
    verdict = record.get("final_verdict", "Needs More Evidence")
    evidence_counts = record.get("evidence_counts", {})
    return (
        f"{verdict}. Evidence counts: supports={evidence_counts.get('supports', 0)}, "
        f"contradicts={evidence_counts.get('contradicts', 0)}, neutral={evidence_counts.get('neutral', 0)}, "
        f"unknown={evidence_counts.get('unknown', 0)}."
    )


def _record_signature(record: dict[str, Any]) -> str:
    """Group feed items by the analyzed content while keeping reports audit-complete."""

    text_hash = str(record.get("text_hash") or "").strip()
    if text_hash:
        return f"hash:{text_hash}"

    claim = str(record.get("preview") or record.get("page_title") or "").strip().lower()
    source_domain = str(record.get("source_domain") or "").strip().lower()
    return f"{source_domain}:{claim}"


async def _recent_analysis_records(
    container: AppContainer,
    user_id: str | None,
    limit: int = 20,
) -> list[dict[str, Any]]:
    if container.database is None:
        records = [
            item
            for item in getattr(container.cache_service, "analysis_records", [])
            if user_id is None or item.get("user_id") == user_id
        ]
        return sorted(
            records,
            key=lambda item: item["created_at"].timestamp() if isinstance(item.get("created_at"), datetime) else 0,
            reverse=True,
        )[:limit]

    cursor = (
        container.database["analysis_requests"]
        .find({"user_id": user_id} if user_id is not None else {})
        .sort("created_at", -1)
        .limit(limit)
    )
    return [record async for record in cursor]


@router.get("/api/feed", response_model=list[FeedEntryResponse])
async def research_feed(
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> list[FeedEntryResponse]:
    """Return recent analysis records as research-feed entries."""

    records = await _recent_analysis_records(container, user.id, limit=50)
    unique_records: list[dict[str, Any]] = []
    seen: set[str] = set()
    for record in records:
        signature = _record_signature(record)
        if signature in seen:
            continue
        seen.add(signature)
        unique_records.append(record)
        if len(unique_records) >= 12:
            break

    entries: list[FeedEntryResponse] = []

    for record in unique_records:
        claim = record.get("preview") or record.get("page_title") or "Saved ClinicalIntel analysis"
        source_domain = record.get("source_domain")
        entries.append(
            FeedEntryResponse(
                id=record.get("request_id", str(record.get("_id"))),
                claim=claim,
                verdict=_verdict_to_feed_label(record.get("final_verdict", "")),  # type: ignore[arg-type]
                confidence=_confidence_percent(record.get("confidence")),
                summary=_summary_for_record(record),
                source_label=source_domain or "ClinicalIntel analysis",
                category="Saved analysis",
                created_at=record.get("created_at"),
                evidence_summary=_summary_for_record(record),
            )
        )

    return entries


@router.get("/api/reports", response_model=ReportListResponse)
async def reports(
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> ReportListResponse:
    """Return saved analysis reports and summary metrics."""

    records = await _recent_analysis_records(container, user.id, limit=50)
    rows: list[ReportRowResponse] = []

    for record in records:
        rows.append(
            ReportRowResponse(
                id=record.get("request_id", str(record.get("_id"))),
                claim=record.get("preview") or record.get("page_title") or "Saved ClinicalIntel analysis",
                date=_format_date(record.get("created_at")),
                verdict=_verdict_to_report_label(record.get("final_verdict", "")),  # type: ignore[arg-type]
                confidence=_confidence_percent(record.get("confidence")),
            )
        )

    misleading_count = sum(1 for row in rows if row.verdict == "likely-misleading")
    avg_confidence = round(sum(row.confidence for row in rows) / len(rows), 1) if rows else 0
    metrics = [
        ReportMetricResponse(id="claims-verified", label="Claims verified", value=str(len(rows)), change="Mongo-backed records"),
        ReportMetricResponse(id="misleading-flagged", label="Misleading flagged", value=str(misleading_count), change="From saved analyses"),
        ReportMetricResponse(id="avg-confidence", label="Average confidence", value=f"{avg_confidence}%", change="Current report set"),
    ]

    return ReportListResponse(metrics=metrics, rows=rows)


@router.get("/api/reports/{request_id}", response_model=ReportDetailResponse)
async def report_detail(
    request_id: str,
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> ReportDetailResponse:
    """Return one saved analysis report detail."""

    if container.database is None:
        record = next(
            (
                item
                for item in getattr(container.cache_service, "analysis_records", [])
                if item.get("request_id") == request_id and item.get("user_id") == user.id
            ),
            None,
        )
    else:
        record = await container.database["analysis_requests"].find_one({"request_id": request_id, "user_id": user.id})
    if not record:
        raise AppError(
            code="REPORT_NOT_FOUND",
            message="The requested report could not be found.",
            status_code=404,
            details={"request_id": request_id},
        )

    return ReportDetailResponse(
        id=record.get("request_id", request_id),
        claim=record.get("preview") or record.get("page_title") or "Saved ClinicalIntel analysis",
        date=_format_date(record.get("created_at")),
        verdict=_verdict_to_report_label(record.get("final_verdict", "")),  # type: ignore[arg-type]
        confidence=_confidence_percent(record.get("confidence")),
        source_domain=record.get("source_domain"),
        page_title=record.get("page_title"),
        evidence_counts=record.get("evidence_counts", {}),
        timing_ms=record.get("timing_ms", {}),
        summary=_summary_for_record(record),
    )
