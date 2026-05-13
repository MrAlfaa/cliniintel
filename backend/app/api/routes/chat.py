"""Chat session routes for the analysis workspace."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends

from app.api.deps import get_container, get_current_user
from app.models.schemas import (
    ChatMessageResponse,
    ChatSessionDetailResponse,
    ChatSessionSummaryResponse,
    CreateChatSessionRequest,
)
from app.services.auth_service import AuthUser
from app.services.container import AppContainer


router = APIRouter(tags=["chat"])


def _utc_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


@router.get("/api/chat/sessions", response_model=list[ChatSessionSummaryResponse])
async def list_chat_sessions(
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> list[ChatSessionSummaryResponse]:
    sessions = await container.chat_service.list_sessions(user)
    return [
        ChatSessionSummaryResponse(
            id=item["session_id"],
            title=item["title"],
            updated_at=_utc_datetime(item["updated_at"]),
            message_count=item.get("message_count", 0),
            last_message_preview=item.get("last_message_preview"),
        )
        for item in sessions
    ]


@router.post("/api/chat/sessions", response_model=ChatSessionSummaryResponse)
async def create_chat_session(
    payload: CreateChatSessionRequest,
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> ChatSessionSummaryResponse:
    session = await container.chat_service.create_session(user, title=payload.title)
    return ChatSessionSummaryResponse(
        id=session["session_id"],
        title=session["title"],
        updated_at=_utc_datetime(session["updated_at"]),
        message_count=session["message_count"],
        last_message_preview=session.get("last_message_preview"),
    )


@router.get("/api/chat/sessions/{session_id}", response_model=ChatSessionDetailResponse)
async def get_chat_session(
    session_id: str,
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> ChatSessionDetailResponse:
    detail = await container.chat_service.get_session_detail(user, session_id)
    session = detail["session"]
    messages = detail["messages"]
    return ChatSessionDetailResponse(
        session=ChatSessionSummaryResponse(
            id=session["session_id"],
            title=session["title"],
            updated_at=_utc_datetime(session["updated_at"]),
            message_count=session.get("message_count", len(messages)),
            last_message_preview=session.get("last_message_preview"),
        ),
        messages=[
            ChatMessageResponse(
                id=item["message_id"],
                role=item["role"],
                content=item.get("content", ""),
                created_at=_utc_datetime(item["created_at"]),
                input_type=item.get("input_type"),
                analysis_snapshot=item.get("analysis_snapshot"),
            )
            for item in messages
        ],
    )


@router.delete("/api/chat/sessions/{session_id}")
async def delete_chat_session(
    session_id: str,
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> dict[str, bool]:
    await container.chat_service.archive_session(user, session_id)
    return {"ok": True}
