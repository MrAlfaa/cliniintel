"""Per-user chat session persistence for the analysis workspace."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.exceptions import AppError
from app.services.auth_service import AuthUser


@dataclass(slots=True)
class ChatSessionSummary:
    id: str
    title: str
    updated_at: datetime
    message_count: int
    last_message_preview: str | None = None


class ChatService:
    """Store and retrieve user chat sessions and messages."""

    def __init__(self, database: AsyncIOMotorDatabase | None) -> None:
        self.database = database
        self._memory_sessions: dict[str, dict[str, Any]] = {}
        self._memory_messages: dict[str, list[dict[str, Any]]] = {}

    async def ensure_indexes(self) -> None:
        if self.database is None:
            return

        await self.database["chat_sessions"].create_index("session_id", unique=True)
        await self.database["chat_sessions"].create_index([("user_id", 1), ("updated_at", -1)])
        await self.database["chat_messages"].create_index("message_id", unique=True)
        await self.database["chat_messages"].create_index([("session_id", 1), ("created_at", 1)])

    async def list_sessions(self, user: AuthUser, limit: int = 30) -> list[dict[str, Any]]:
        if self.database is None:
            items = [item for item in self._memory_sessions.values() if item["user_id"] == user.id and not item.get("archived_at")]
            items.sort(key=lambda item: self._normalize_datetime(item.get("updated_at")), reverse=True)
            return [self._normalize_session(item) for item in items[:limit]]

        cursor = (
            self.database["chat_sessions"]
            .find({"user_id": user.id, "archived_at": None})
            .sort("updated_at", -1)
            .limit(limit)
        )
        return [self._normalize_session(item) async for item in cursor]

    async def create_session(self, user: AuthUser, title: str | None = None) -> dict[str, Any]:
        now = datetime.now(UTC)
        session = {
            "session_id": str(uuid.uuid4()),
            "user_id": user.id,
            "title": title or "New chat",
            "created_at": now,
            "updated_at": now,
            "message_count": 0,
            "last_message_preview": None,
            "archived_at": None,
        }
        if self.database is None:
            self._memory_sessions[session["session_id"]] = session
            self._memory_messages[session["session_id"]] = []
        else:
            await self.database["chat_sessions"].insert_one(session)
        return session

    async def get_session_detail(self, user: AuthUser, session_id: str) -> dict[str, Any]:
        session = await self._get_session(user.id, session_id)
        if not session:
            raise AppError(
                code="CHAT_SESSION_NOT_FOUND",
                message="The requested chat session could not be found.",
                status_code=404,
                details={"session_id": session_id},
            )
        messages = await self._list_messages(session_id)
        return {"session": self._normalize_session(session), "messages": [self._normalize_message(item) for item in messages]}

    async def archive_session(self, user: AuthUser, session_id: str) -> None:
        session = await self._get_session(user.id, session_id)
        if not session:
            raise AppError(
                code="CHAT_SESSION_NOT_FOUND",
                message="The requested chat session could not be found.",
                status_code=404,
                details={"session_id": session_id},
            )
        now = datetime.now(UTC)
        if self.database is None:
            session["archived_at"] = now
            session["updated_at"] = now
            return
        await self.database["chat_sessions"].update_one(
            {"session_id": session_id, "user_id": user.id},
            {"$set": {"archived_at": now, "updated_at": now}},
        )

    async def persist_analysis_exchange(
        self,
        *,
        user: AuthUser,
        session_id: str | None,
        input_type: str,
        query_text: str,
        title_hint: str | None,
        client_message_id: str | None,
        analysis_snapshot: dict[str, Any],
    ) -> dict[str, str]:
        session = await self._get_session(user.id, session_id) if session_id else None
        if not session:
            session = await self.create_session(user, title=self._session_title(query_text, title_hint))

        now = datetime.now(UTC)
        user_message = {
            "message_id": str(uuid.uuid4()),
            "session_id": session["session_id"],
            "user_id": user.id,
            "role": "user",
            "content": query_text,
            "input_type": input_type,
            "client_message_id": client_message_id,
            "created_at": now,
        }
        assistant_message = {
            "message_id": str(uuid.uuid4()),
            "session_id": session["session_id"],
            "user_id": user.id,
            "role": "assistant",
            "content": analysis_snapshot.get("presentation", {}).get("assistant_summary")
            or analysis_snapshot.get("verdict", {}).get("summary")
            or "",
            "analysis_snapshot": analysis_snapshot,
            "created_at": now,
        }

        if self.database is None:
            self._memory_messages.setdefault(session["session_id"], []).extend([user_message, assistant_message])
            session["message_count"] = len(self._memory_messages[session["session_id"]])
            session["last_message_preview"] = query_text[:120]
            session["updated_at"] = now
            if session["title"] == "New chat":
                session["title"] = self._session_title(query_text, title_hint)
        else:
            await self.database["chat_messages"].insert_many([user_message, assistant_message])
            await self.database["chat_sessions"].update_one(
                {"session_id": session["session_id"], "user_id": user.id},
                {
                    "$set": {
                        "updated_at": now,
                        "last_message_preview": query_text[:120],
                        "title": session["title"] if session["title"] != "New chat" else self._session_title(query_text, title_hint),
                    },
                    "$inc": {"message_count": 2},
                },
            )

        return {
            "chat_session_id": session["session_id"],
            "user_message_id": user_message["message_id"],
            "assistant_message_id": assistant_message["message_id"],
        }

    async def _get_session(self, user_id: str, session_id: str | None) -> dict[str, Any] | None:
        if not session_id:
            return None
        if self.database is None:
            session = self._memory_sessions.get(session_id)
            if session and session["user_id"] == user_id and not session.get("archived_at"):
                return session
            return None
        return await self.database["chat_sessions"].find_one(
            {"session_id": session_id, "user_id": user_id, "archived_at": None},
        )

    async def _list_messages(self, session_id: str) -> list[dict[str, Any]]:
        if self.database is None:
            return sorted(
                (self._normalize_message(item) for item in self._memory_messages.get(session_id, [])),
                key=lambda item: self._normalize_datetime(item.get("created_at")),
            )
        cursor = self.database["chat_messages"].find({"session_id": session_id}).sort("created_at", 1)
        return [self._normalize_message(item) async for item in cursor]

    def _session_title(self, query_text: str, title_hint: str | None) -> str:
        title = (title_hint or query_text).strip()
        return title[:72] or "New chat"

    def _normalize_datetime(self, value: datetime | None) -> datetime:
        if value is None:
            return datetime.min.replace(tzinfo=UTC)
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    def _normalize_session(self, payload: dict[str, Any]) -> dict[str, Any]:
        normalized = dict(payload)
        normalized["created_at"] = self._normalize_datetime(payload.get("created_at"))
        normalized["updated_at"] = self._normalize_datetime(payload.get("updated_at"))
        archived_at = payload.get("archived_at")
        normalized["archived_at"] = self._normalize_datetime(archived_at) if isinstance(archived_at, datetime) else archived_at
        return normalized

    def _normalize_message(self, payload: dict[str, Any]) -> dict[str, Any]:
        normalized = dict(payload)
        normalized["created_at"] = self._normalize_datetime(payload.get("created_at"))
        return normalized
