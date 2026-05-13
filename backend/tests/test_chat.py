"""Chat route tests."""

from __future__ import annotations

from datetime import datetime


def test_chat_sessions_endpoint_handles_naive_datetimes(client, fake_container):
    fake_container.chat_service.sessions["session-1"] = {
        "session_id": "session-1",
        "user_id": "user-1",
        "title": "Sugar and COVID-19",
        "created_at": datetime.utcnow(),  # noqa: DTZ003
        "updated_at": datetime.utcnow(),  # noqa: DTZ003
        "message_count": 2,
        "last_message_preview": "Can sugar reduce COVID-19 severity?",
        "archived_at": None,
    }

    response = client.get("/api/chat/sessions")

    assert response.status_code == 200
    payload = response.json()
    assert payload[0]["id"] == "session-1"
    assert payload[0]["updated_at"].endswith(("Z", "+00:00"))
