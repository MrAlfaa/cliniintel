"""Application exceptions and FastAPI error handling helpers."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse


@dataclass(slots=True)
class AppError(Exception):
    """Structured application error."""

    code: str
    message: str
    status_code: int
    details: dict[str, Any] = field(default_factory=dict)


class ConfigurationError(AppError):
    """Raised when startup configuration is invalid."""

    def __init__(self, message: str, details: dict[str, Any] | None = None) -> None:
        super().__init__(
            code="CONFIGURATION_ERROR",
            message=message,
            status_code=500,
            details=details or {},
        )


def error_payload(error: AppError | HTTPException) -> dict[str, Any]:
    """Convert an exception into the public error payload."""

    if isinstance(error, AppError):
        return {
            "error": {
                "code": error.code,
                "message": error.message,
                "details": error.details,
            }
        }

    return {
        "error": {
            "code": "HTTP_ERROR",
            "message": str(error.detail),
            "details": {},
        }
    }


async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    """Render AppError instances."""

    return JSONResponse(status_code=exc.status_code, content=error_payload(exc))


async def http_error_handler(_: Request, exc: HTTPException) -> JSONResponse:
    """Render HTTPException instances using the standard error schema."""

    return JSONResponse(status_code=exc.status_code, content=error_payload(exc))


async def unhandled_error_handler(_: Request, exc: Exception) -> JSONResponse:
    """Hide internal exceptions from clients."""

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An internal server error occurred.",
                "details": {},
            }
        },
    )
