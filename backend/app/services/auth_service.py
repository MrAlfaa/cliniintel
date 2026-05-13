"""Authentication and session management services."""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import Settings
from app.core.exceptions import AppError


@dataclass(slots=True)
class AuthUser:
    id: str
    name: str
    email: str
    institution: str
    role: str
    initials: str


class AuthService:
    """Backend-authenticated user and session management."""

    def __init__(self, settings: Settings, database: AsyncIOMotorDatabase | None) -> None:
        self.settings = settings
        self.database = database
        self._memory_users: dict[str, dict[str, Any]] = {}
        self._memory_user_by_email: dict[str, str] = {}
        self._memory_sessions: dict[str, dict[str, Any]] = {}

    async def ensure_indexes(self) -> None:
        if self.database is None:
            return

        await self.database["users"].create_index("email_normalized", unique=True)
        await self.database["users"].create_index("created_at")
        await self.database["auth_sessions"].create_index("session_hash", unique=True)
        await self.database["auth_sessions"].create_index("user_id")
        await self.database["auth_sessions"].create_index("expires_at", expireAfterSeconds=0)

    async def register_user(self, *, name: str, email: str, institution: str, password: str) -> AuthUser:
        email_normalized = email.strip().lower()
        if len(password.strip()) < self.settings.min_password_length:
            raise AppError(
                code="WEAK_PASSWORD",
                message=f"Password must be at least {self.settings.min_password_length} characters.",
                status_code=422,
                details={"min_length": self.settings.min_password_length},
            )

        existing = await self._find_user_by_email(email_normalized)
        if existing:
            raise AppError(
                code="EMAIL_ALREADY_EXISTS",
                message="An account with this email already exists.",
                status_code=409,
                details={"email": email_normalized},
            )

        user_id = str(uuid.uuid4())
        now = datetime.now(UTC)
        user_document = {
            "user_id": user_id,
            "name": name.strip(),
            "email": email.strip(),
            "email_normalized": email_normalized,
            "institution": institution.strip(),
            "role": "Clinical Reviewer",
            "initials": self._initials(name),
            "password_hash": self._hash_password(password),
            "created_at": now,
            "updated_at": now,
        }

        if self.database is None:
            self._memory_users[user_id] = user_document
            self._memory_user_by_email[email_normalized] = user_id
        else:
            await self.database["users"].insert_one(user_document)

        return self._to_user(user_document)

    async def authenticate(self, *, email: str, password: str) -> AuthUser:
        email_normalized = email.strip().lower()
        user = await self._find_user_by_email(email_normalized)
        if not user or not self._verify_password(password, user["password_hash"]):
            raise AppError(
                code="INVALID_CREDENTIALS",
                message="Email or password is incorrect.",
                status_code=401,
                details={},
            )
        return self._to_user(user)

    async def create_session(self, user: AuthUser) -> str:
        raw_token = secrets.token_urlsafe(32)
        session_hash = self._hash_session_token(raw_token)
        now = datetime.now(UTC)
        session_document = {
            "session_id": str(uuid.uuid4()),
            "session_hash": session_hash,
            "user_id": user.id,
            "created_at": now,
            "updated_at": now,
            "expires_at": now + timedelta(days=self.settings.session_ttl_days),
        }

        if self.database is None:
            self._memory_sessions[session_hash] = session_document
        else:
            await self.database["auth_sessions"].insert_one(session_document)

        return raw_token

    async def get_user_from_session(self, raw_token: str | None) -> AuthUser | None:
        if not raw_token:
            return None

        session_hash = self._hash_session_token(raw_token)
        session_document = await self._find_session(session_hash)
        if not session_document:
            return None
        expires_at = self._normalize_datetime(session_document.get("expires_at"))
        if expires_at <= datetime.now(UTC):
            await self.destroy_session(raw_token)
            return None

        user = await self._find_user_by_id(session_document["user_id"])
        if not user:
            return None
        return self._to_user(user)

    async def destroy_session(self, raw_token: str | None) -> None:
        if not raw_token:
            return

        session_hash = self._hash_session_token(raw_token)
        if self.database is None:
            self._memory_sessions.pop(session_hash, None)
            return

        await self.database["auth_sessions"].delete_one({"session_hash": session_hash})

    async def _find_user_by_email(self, email_normalized: str) -> dict[str, Any] | None:
        if self.database is None:
            user_id = self._memory_user_by_email.get(email_normalized)
            if not user_id:
                return None
            return self._memory_users.get(user_id)
        return await self.database["users"].find_one({"email_normalized": email_normalized})

    async def _find_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        if self.database is None:
            return self._memory_users.get(user_id)
        return await self.database["users"].find_one({"user_id": user_id})

    async def _find_session(self, session_hash: str) -> dict[str, Any] | None:
        if self.database is None:
            return self._memory_sessions.get(session_hash)
        return await self.database["auth_sessions"].find_one({"session_hash": session_hash})

    def _to_user(self, user_document: dict[str, Any]) -> AuthUser:
        return AuthUser(
            id=user_document["user_id"],
            name=user_document["name"],
            email=user_document["email"],
            institution=user_document["institution"],
            role=user_document.get("role", "Clinical Reviewer"),
            initials=user_document.get("initials") or self._initials(user_document["name"]),
        )

    def _initials(self, name: str) -> str:
        parts = [part[0].upper() for part in name.strip().split() if part]
        return "".join(parts[:2]) or "CI"

    def _hash_session_token(self, raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    def _hash_password(self, password: str) -> str:
        salt = secrets.token_bytes(16)
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 600_000)
        return "pbkdf2_sha256$600000$%s$%s" % (
            base64.b64encode(salt).decode("ascii"),
            base64.b64encode(digest).decode("ascii"),
        )

    def _verify_password(self, password: str, encoded_hash: str) -> bool:
        try:
            algorithm, iterations_raw, salt_b64, digest_b64 = encoded_hash.split("$", 3)
        except ValueError:
            return False
        if algorithm != "pbkdf2_sha256":
            return False
        salt = base64.b64decode(salt_b64.encode("ascii"))
        expected = base64.b64decode(digest_b64.encode("ascii"))
        computed = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(iterations_raw))
        return hmac.compare_digest(expected, computed)

    def _normalize_datetime(self, value: datetime | None) -> datetime:
        if value is None:
            return datetime.min.replace(tzinfo=UTC)
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)
