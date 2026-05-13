"""Security helpers and middleware."""

from __future__ import annotations

import uuid
from collections.abc import Awaitable, Callable

from fastapi import Request
from fastapi.responses import JSONResponse, Response

from app.core.config import Settings
async def request_context_middleware(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Attach a request ID to each request and response."""

    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    request.state.request_id = request_id

    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


async def body_size_limit_middleware(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Reject bodies that exceed the configured size limit."""

    settings: Settings = request.app.state.container.settings
    header_value = request.headers.get("content-length")

    if header_value and header_value.isdigit():
        size = int(header_value)
        if size > settings.max_request_body_bytes:
            return JSONResponse(
                status_code=413,
                content={
                    "error": {
                        "code": "REQUEST_TOO_LARGE",
                        "message": "The request body exceeds the allowed size.",
                        "details": {"max_bytes": settings.max_request_body_bytes},
                    }
                },
            )

    return await call_next(request)
