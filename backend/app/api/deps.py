"""Dependency helpers for route modules."""

from __future__ import annotations

from fastapi import Request

from app.core.exceptions import AppError
from app.services.auth_service import AuthUser

from app.services.container import AppContainer


def get_container(request: Request) -> AppContainer:
    """Return the runtime dependency container."""

    return request.app.state.container


async def get_current_user(request: Request) -> AuthUser:
    """Return the authenticated user from the session cookie."""

    container = get_container(request)
    raw_token = request.cookies.get(container.settings.session_cookie_name)
    user = await container.auth_service.get_user_from_session(raw_token)
    if user is None:
        raise AppError(
            code="AUTH_REQUIRED",
            message="Authentication is required for this action.",
            status_code=401,
            details={},
        )
    return user


async def get_optional_current_user(request: Request) -> AuthUser | None:
    """Return the authenticated user when a valid cookie is present."""

    container = get_container(request)
    raw_token = request.cookies.get(container.settings.session_cookie_name)
    return await container.auth_service.get_user_from_session(raw_token)
