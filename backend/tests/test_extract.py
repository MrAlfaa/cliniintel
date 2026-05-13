"""Extraction endpoint tests."""

from __future__ import annotations


def test_invalid_url_rejected(client):
    response = client.post("/api/extract", json={"url": "file:///etc/passwd"})

    assert response.status_code == 422


def test_extraction_failure_returns_clean_error(client, fake_container):
    fake_container.extraction_service.fail = True

    response = client.post("/api/extract", json={"url": "https://example.org/story"})

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "URL_EXTRACTION_FAILED"


def test_extract_includes_scope_hint(client):
    response = client.post("/api/extract", json={"url": "https://example.org/story"})

    assert response.status_code == 200
    payload = response.json()
    assert "scope" in payload["extraction_diagnostics"]
