"""Health endpoint tests."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import create_app


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["model_loaded"] is True
    assert payload["database_connected"] is False
    assert payload["device"] == "cpu"


def test_preflight_allows_loopback_dev_origin(fake_container):
    app = create_app(container=fake_container, settings=fake_container.settings, use_lifespan=False)  # type: ignore[arg-type]
    test_client = TestClient(app)

    response = test_client.options(
        "/api/analyze",
        headers={
            "Origin": "http://127.0.0.1:5174",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5174"


def test_preflight_rejects_non_loopback_origin_in_dev(fake_container):
    app = create_app(container=fake_container, settings=fake_container.settings, use_lifespan=False)  # type: ignore[arg-type]
    test_client = TestClient(app)

    response = test_client.options(
        "/api/analyze",
        headers={
            "Origin": "http://evil.example",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400


def test_preflight_rejects_unknown_origin_in_production(fake_container):
    fake_container.settings.app_env = "production"
    app = create_app(container=fake_container, settings=fake_container.settings, use_lifespan=False)  # type: ignore[arg-type]
    test_client = TestClient(app)

    response = test_client.options(
        "/api/analyze",
        headers={
            "Origin": "http://127.0.0.1:5174",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400
