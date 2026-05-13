"""Two-layer cache service backed by memory and MongoDB."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from cachetools import TTLCache
from motor.motor_asyncio import AsyncIOMotorDatabase


class CacheService:
    """Cache extraction, evidence, and inference artifacts."""

    def __init__(self, database: AsyncIOMotorDatabase | None, ttl_seconds: int) -> None:
        self.database = database
        self.ttl_seconds = ttl_seconds
        self.analysis_records: list[dict[str, Any]] = []
        self._memory: dict[str, TTLCache[str, dict[str, Any]]] = {
            "extraction": TTLCache(maxsize=256, ttl=ttl_seconds),
            "evidence": TTLCache(maxsize=256, ttl=ttl_seconds),
            "inference": TTLCache(maxsize=256, ttl=ttl_seconds),
            "rewrite": TTLCache(maxsize=256, ttl=ttl_seconds),
        }

    async def ensure_indexes(self) -> None:
        """Create TTL indexes for Mongo-backed cache collections."""

        if self.database is None:
            return

        expire_after = self.ttl_seconds
        for name in ("extraction_cache", "evidence_cache", "inference_cache", "rewrite_cache"):
            await self.database[name].create_index("cache_key", unique=True)
            await self.database[name].create_index("expires_at", expireAfterSeconds=0)
            await self.database[name].create_index("created_at")

        await self.database["analysis_requests"].create_index("request_id", unique=True)
        await self.database["analysis_requests"].create_index("created_at")

    async def get(self, namespace: str, cache_key: str) -> dict[str, Any] | None:
        """Read from memory first, then MongoDB."""

        memory_cache = self._memory[namespace]
        if cache_key in memory_cache:
            return memory_cache[cache_key]

        if self.database is None:
            return None

        document = await self.database[f"{namespace}_cache"].find_one({"cache_key": cache_key})
        if not document:
            return None

        payload = document.get("payload")
        if payload is not None:
            memory_cache[cache_key] = payload
        return payload

    async def set(self, namespace: str, cache_key: str, payload: dict[str, Any]) -> None:
        """Write through to memory and MongoDB."""

        now = datetime.now(UTC)
        expires_at = datetime.fromtimestamp(now.timestamp() + self.ttl_seconds, tz=UTC)
        self._memory[namespace][cache_key] = payload
        if self.database is None:
            return

        await self.database[f"{namespace}_cache"].update_one(
            {"cache_key": cache_key},
            {
                "$set": {
                    "payload": payload,
                    "expires_at": expires_at,
                    "created_at": now,
                }
            },
            upsert=True,
        )

    async def record_analysis(self, payload: dict[str, Any]) -> None:
        """Persist audit metadata for each analysis request."""

        self.analysis_records.append(payload)
        if self.database is None:
            return

        await self.database["analysis_requests"].insert_one(payload)
