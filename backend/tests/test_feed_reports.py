"""Feed and reports endpoint tests."""

from __future__ import annotations


def test_feed_returns_empty_list_without_database(client):
    response = client.get("/api/feed")

    assert response.status_code == 200
    assert response.json() == []


def test_reports_returns_empty_metrics_without_database(client):
    response = client.get("/api/reports")

    assert response.status_code == 200
    payload = response.json()
    assert payload["rows"] == []
    assert len(payload["metrics"]) == 3


def test_report_detail_missing_without_database(client):
    response = client.get("/api/reports/missing-report")

    assert response.status_code == 404
    payload = response.json()
    assert payload["error"]["code"] == "REPORT_NOT_FOUND"
