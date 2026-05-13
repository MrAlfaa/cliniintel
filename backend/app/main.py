"""FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.datastructures import Headers
from starlette.responses import Response

from app.api.routes import analyze, auth, chat, evidence, extract, feed_reports, health, model_info, predict
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError, app_error_handler, http_error_handler, unhandled_error_handler
from app.core.logging import configure_logging, get_logger
from app.core.security import body_size_limit_middleware, request_context_middleware
from app.services.container import AppContainer, create_container, shutdown_container


logger = get_logger(__name__)
LOOPBACK_ORIGIN_REGEX = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"


def _frontend_origins(origins: list[str]) -> list[str]:
    return [origin.strip() for origin in origins if origin.strip()]


def _cors_mode(settings: Settings) -> str:
    return "loopback-regex-dev" if settings.app_env == "development" else "exact-origins"


def _cors_allow_origin_regex(settings: Settings) -> str | None:
    if settings.app_env == "development":
        return LOOPBACK_ORIGIN_REGEX
    return None


class DiagnosticCORSMiddleware(CORSMiddleware):
    """CORS middleware with explicit logging for rejected preflight requests."""

    def __init__(
        self,
        app,
        *,
        configured_origins: list[str],
        cors_mode: str,
        logger_name: str,
        **kwargs,
    ) -> None:
        super().__init__(app, **kwargs)
        self.configured_origins = configured_origins
        self.cors_mode = cors_mode
        self.logger = get_logger(logger_name)

    def preflight_response(self, request_headers: Headers) -> Response:
        response = super().preflight_response(request_headers)

        if response.status_code >= 400:
            self.logger.warning(
                "cors.preflight_rejected",
                origin=request_headers.get("origin"),
                requested_method=request_headers.get("access-control-request-method"),
                requested_headers=request_headers.get("access-control-request-headers"),
                frontend_origins=self.configured_origins,
                cors_mode=self.cors_mode,
            )

        return response


def create_app(
    *,
    settings: Settings | None = None,
    container: AppContainer | None = None,
    use_lifespan: bool = True,
) -> FastAPI:
    """Application factory used by runtime and tests."""

    app_settings = settings or get_settings()
    configure_logging(app_settings.log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if container is not None:
            app.state.container = container
            yield
            return

        runtime_container = await create_container(app_settings)
        app.state.container = runtime_container
        yield
        await shutdown_container(runtime_container)

    app = FastAPI(
        title="ClinicalIntel Backend",
        version=app_settings.app_version,
        lifespan=lifespan if use_lifespan else None,
    )

    if container is not None:
        app.state.container = container

    configured_origins = _frontend_origins(app_settings.frontend_origins)
    cors_mode = _cors_mode(app_settings)
    allow_origin_regex = _cors_allow_origin_regex(app_settings)

    app.add_middleware(
        DiagnosticCORSMiddleware,
        configured_origins=configured_origins,
        cors_mode=cors_mode,
        logger_name=__name__,
        allow_origins=configured_origins,
        allow_origin_regex=allow_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.middleware("http")(request_context_middleware)
    app.middleware("http")(body_size_limit_middleware)

    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(HTTPException, http_error_handler)
    app.add_exception_handler(Exception, unhandled_error_handler)

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(chat.router)
    app.include_router(model_info.router)
    app.include_router(predict.router)
    app.include_router(extract.router)
    app.include_router(evidence.router)
    app.include_router(feed_reports.router)
    app.include_router(analyze.router)

    logger.info(
        "app.created",
        version=app_settings.app_version,
        frontend_origins=configured_origins,
        cors_mode=cors_mode,
        frontend_origin_regex=allow_origin_regex,
    )
    return app


app = create_app()
