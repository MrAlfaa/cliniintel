"""Prediction endpoint tests."""

from __future__ import annotations


def test_predict_valid_text(client):
    response = client.post("/api/predict", json={"text": "COVID vaccines reduce severe disease in many patients."})

    assert response.status_code == 200
    payload = response.json()
    assert payload["predicted_class_name"] == "true"
    assert "probabilities" in payload


def test_predict_empty_text_rejected(client):
    response = client.post("/api/predict", json={"text": "too short"})

    assert response.status_code == 422


def test_predict_non_medical_text_rejected(client):
    response = client.post("/api/predict", json={"text": "Can you help me with JavaScript loops?"})

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "NON_MEDICAL_INPUT"
