"""Constrained rewrite layer powered by Ollama cloud."""

from __future__ import annotations

import json
from hashlib import sha256
from typing import Any

import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from app.core.config import Settings
from app.core.logging import get_logger


logger = get_logger(__name__)


class OllamaRewriteService:
    """Rewrite deterministic analysis outputs into clearer user-facing text."""

    def __init__(self, settings: Settings, cache_service) -> None:
        self.settings = settings
        self.cache_service = cache_service

    async def rewrite(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Return rewritten presentation content or a deterministic fallback."""

        fallback = self._fallback(payload)

        if not self.settings.ollama_enabled or not self.settings.ollama_api_key:
            return fallback

        cache_key = self._cache_key(payload, self.settings.ollama_model)
        cached = await self.cache_service.get("rewrite", cache_key)
        if cached:
            return self._normalize_rewrite(cached, fallback)

        for model_name in self._candidate_models(self.settings.ollama_model):
            try:
                rewritten = await self._call_model(model_name, payload)
                rewritten["rewrite_model"] = model_name
                rewritten["rewrite_fallback_used"] = False
                rewritten = self._normalize_rewrite(rewritten, fallback)
                await self.cache_service.set("rewrite", cache_key, rewritten)
                return rewritten
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code == 404 and model_name.endswith("-cloud"):
                    continue
                logger.warning("ollama.rewrite_http_error", status=exc.response.status_code, model=model_name)
                break
            except Exception as exc:  # pragma: no cover - defensive fallback
                logger.warning("ollama.rewrite_failed", reason=str(exc), model=model_name)
                break

        await self.cache_service.set("rewrite", cache_key, fallback)
        return fallback

    @retry(
        stop=stop_after_attempt(2),
        wait=wait_exponential(multiplier=0.4, min=0.4, max=1.5),
        retry=retry_if_exception_type(httpx.HTTPError),
        reraise=True,
    )
    async def _call_model(self, model_name: str, payload: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(
            timeout=self.settings.ollama_timeout_seconds,
            headers={"Authorization": f"Bearer {self.settings.ollama_api_key}"},
        ) as client:
            response = await client.post(
                f"{self.settings.ollama_base_url.rstrip('/')}/chat",
                json={
                    "model": model_name,
                    "stream": False,
                    "messages": [
                        {"role": "system", "content": self._system_prompt()},
                        {"role": "user", "content": self._user_prompt(payload)},
                    ],
                },
            )
            response.raise_for_status()

        message_content = response.json().get("message", {}).get("content", "")
        parsed = self._parse_json_content(message_content)
        return {
            "assistant_summary": parsed["assistant_summary"],
            "why_flagged": parsed["why_flagged"],
            "how_verified": parsed["how_verified"],
            "evidence_narrative": parsed.get("evidence_narrative"),
        }

    def _normalize_rewrite(self, candidate: dict[str, Any], fallback: dict[str, Any]) -> dict[str, Any]:
        """Enforce the public presentation schema even when an LLM returns loose JSON."""

        normalized = {
            "assistant_summary": self._string_or_fallback(
                candidate.get("assistant_summary"),
                fallback["assistant_summary"],
            ),
            "why_flagged": self._string_or_fallback(candidate.get("why_flagged"), fallback["why_flagged"]),
            "how_verified": self._string_or_fallback(candidate.get("how_verified"), fallback["how_verified"]),
            "evidence_narrative": self._optional_string_or_fallback(
                candidate.get("evidence_narrative"),
                fallback.get("evidence_narrative"),
            ),
            "rewrite_model": candidate.get("rewrite_model"),
            "rewrite_fallback_used": bool(candidate.get("rewrite_fallback_used", False)),
        }
        if not all(
            isinstance(normalized[key], str) and normalized[key].strip()
            for key in ("assistant_summary", "why_flagged", "how_verified")
        ):
            return fallback
        return normalized

    def _string_or_fallback(self, value: Any, fallback: str) -> str:
        if isinstance(value, str) and value.strip():
            return value.strip()
        return fallback

    def _optional_string_or_fallback(self, value: Any, fallback: str | None) -> str | None:
        if value is None:
            return fallback
        if isinstance(value, str):
            return value.strip() or fallback
        return fallback

    def _system_prompt(self) -> str:
        return (
            "You are a clinical verification rewrite assistant for ClinicalIntel. "
            "You must only rewrite supplied backend analysis results into clearer, safer user-facing language. "
            "Never change verdict labels, confidence meaning, evidence facts, source names, or URLs. "
            "Never provide diagnosis, treatment advice, dosing advice, or personalized medical guidance. "
            "If the analysis is uncertain, preserve that uncertainty. "
            "Output strict JSON only with keys assistant_summary, why_flagged, how_verified, and evidence_narrative."
        )

    def _user_prompt(self, payload: dict[str, Any]) -> str:
        compact_payload = {
            "query": payload["query"],
            "mode": payload["mode"],
            "verdict": payload["verdict"],
            "prediction": payload["prediction"],
            "explainability": payload["explainability"],
            "evidence_counts": payload["evidence_counts"],
            "top_sources": payload["top_sources"],
            "disclaimer": payload["disclaimer"],
        }
        return json.dumps(compact_payload, ensure_ascii=True)

    def _parse_json_content(self, content: str) -> dict[str, Any]:
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            start = content.find("{")
            end = content.rfind("}")
            if start != -1 and end != -1 and end > start:
                return json.loads(content[start : end + 1])
            raise

    def _fallback(self, payload: dict[str, Any]) -> dict[str, Any]:
        return {
            "assistant_summary": payload["verdict"]["summary"],
            "why_flagged": payload["verdict_reason"],
            "how_verified": payload["how_verified"],
            "evidence_narrative": payload["evidence_summary"],
            "rewrite_model": None,
            "rewrite_fallback_used": True,
        }

    def _cache_key(self, payload: dict[str, Any], model_name: str) -> str:
        key_material = json.dumps({"model": model_name, "payload": payload}, sort_keys=True, ensure_ascii=True)
        return sha256(key_material.encode("utf-8")).hexdigest()

    def _candidate_models(self, configured_model: str) -> list[str]:
        candidates = [configured_model]
        if configured_model.endswith("-cloud"):
            candidates.append(configured_model.removesuffix("-cloud"))
        return candidates
