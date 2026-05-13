"""Backend-authenticated signup, login, logout, and current-user routes."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Request, Response

from app.api.deps import get_container, get_current_user
from app.models.schemas import AuthResponse, LoginRequest, SignUpRequest, UserResponse
from app.services.auth_service import AuthUser
from app.services.container import AppContainer


router = APIRouter(tags=["auth"])


def _cookie_expiry(days: int) -> datetime:
    return datetime.now(UTC) + timedelta(days=days)


def _set_session_cookie(response: Response, container: AppContainer, raw_token: str) -> None:
    response.set_cookie(
        key=container.settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        secure=container.settings.session_cookie_secure,
        samesite="lax",
        expires=_cookie_expiry(container.settings.session_ttl_days),
        path="/",
    )


def _clear_session_cookie(response: Response, container: AppContainer) -> None:
    response.delete_cookie(
        key=container.settings.session_cookie_name,
        path="/",
        samesite="lax",
    )


def _to_response_user(user: AuthUser) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        institution=user.institution,
        role=user.role,
        initials=user.initials,
    )


@router.post("/api/auth/signup", response_model=AuthResponse)
async def signup(payload: SignUpRequest, response: Response, container: AppContainer = Depends(get_container)) -> AuthResponse:
    user = await container.auth_service.register_user(
        name=payload.full_name,
        email=payload.email,
        institution=payload.institution,
        password=payload.password,
    )
    _clear_session_cookie(response, container)
    return AuthResponse(user=_to_response_user(user))


@router.post("/api/auth/login", response_model=AuthResponse)
async def login(payload: LoginRequest, response: Response, container: AppContainer = Depends(get_container)) -> AuthResponse:
    user = await container.auth_service.authenticate(email=payload.email, password=payload.password)
    raw_token = await container.auth_service.create_session(user)
    _set_session_cookie(response, container, raw_token)
    return AuthResponse(user=_to_response_user(user))


@router.post("/api/auth/logout")
async def logout(
    request: Request,
    response: Response,
    user: AuthUser = Depends(get_current_user),
    container: AppContainer = Depends(get_container),
) -> dict[str, bool]:
    del user
    await container.auth_service.destroy_session(request.cookies.get(container.settings.session_cookie_name))
    _clear_session_cookie(response, container)
    return {"ok": True}


@router.get("/api/auth/me", response_model=AuthResponse)
async def me(user: AuthUser = Depends(get_current_user)) -> AuthResponse:
    return AuthResponse(user=_to_response_user(user))
