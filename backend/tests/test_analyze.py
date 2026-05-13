"""Analysis endpoint tests."""

from __future__ import annotations


def test_analyze_response_shape(client):
    response = client.post(
        "/api/analyze",
        json={"input_type": "text", "text": "Do COVID-19 vaccines reduce severe disease?"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["request_id"]
    assert payload["verdict"]["label"] == "Likely Verifiable"
    assert payload["model"]["predicted_class_name"] == "true"
    assert payload["evidence"]["sources"]
    assert payload["evidence"]["sources"][0]["link_type"] == "record"
    assert payload["evidence"]["sources"][0]["exact_url"]
    assert payload["presentation"]["assistant_summary"]
    assert payload["presentation"]["rewrite_fallback_used"] is False
    assert "disclaimer" in payload


def test_evidence_failure_falls_back_for_analyze(client, fake_container):
    fake_container.evidence_service.fail = True

    response = client.post(
        "/api/analyze",
        json={"input_type": "text", "text": "Can sugar cure cancer?"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["verdict"]["label"] in {"Likely Misleading", "Needs More Evidence"}


def test_non_medical_input_rejected_for_analyze(client):
    response = client.post(
        "/api/analyze",
        json={"input_type": "text", "text": "What is the latest cricket score for Sri Lanka?"},
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "NON_MEDICAL_INPUT"


def test_broad_medical_question_rejected_as_scope_not_short_text(client):
    response = client.post(
        "/api/analyze",
        json={"input_type": "text", "text": "What is diabetes?"},
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "NON_MEDICAL_INPUT"


def test_specific_medical_article_url_analyzes(client):
    response = client.post(
        "/api/analyze",
        json={
            "input_type": "url",
            "url": "https://www.news-medical.net/news/example-medical-article.aspx",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["input"]["url"] == "https://www.news-medical.net/news/example-medical-article.aspx"
    assert payload["input"]["extraction_diagnostics"]["is_article_like"] is True


def test_medical_homepage_url_rejected_clearly(client):
    response = client.post(
        "/api/analyze",
        json={"input_type": "url", "url": "https://www.news-medical.net/"},
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "URL_NOT_ARTICLE"
    assert "specific medical article" in payload["error"]["message"]


def test_rewrite_fallback_used_when_llm_unavailable(client, fake_container):
    fake_container.ollama_rewrite_service.fail = True

    response = client.post(
        "/api/analyze",
        json={"input_type": "text", "text": "Can sugar cure cancer?"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["presentation"]["rewrite_fallback_used"] is True


def test_sources_status(client):
    response = client.get("/api/sources/status")

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 3


def test_evidence_rejects_non_medical_input(client):
    response = client.post("/api/evidence", json={"text": "Can you help me with JavaScript loops?"})

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "NON_MEDICAL_INPUT"
