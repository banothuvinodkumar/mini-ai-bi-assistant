import pytest

def get_auth_headers(client):
    register_res = client.post(
        "/api/auth/register",
        json={"email": "assistantuser@example.com", "name": "Assistant User", "password": "Password123!"}
    )
    token = register_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_assistant_chat_unauthenticated(client):
    response = client.post(
        "/api/assistant/chat",
        json={"query": "Draft a cover letter"}
    )
    assert response.status_code == 401

def test_assistant_chat_empty_query(client):
    headers = get_auth_headers(client)
    response = client.post(
        "/api/assistant/chat",
        json={"query": ""},
        headers=headers
    )
    assert response.status_code == 400
    assert "Query prompt cannot be empty" in response.json()["detail"]

def test_assistant_chat_success(client):
    headers = get_auth_headers(client)
    response = client.post(
        "/api/assistant/chat",
        json={"query": "Draft a tailored cover letter"},
        headers=headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "citations" in data
    assert "suggested_followups" in data
    assert len(data["suggested_followups"]) > 0
    assert "Cover Letter" in data["answer"]

def test_assistant_chat_stream_success(client):
    headers = get_auth_headers(client)
    response = client.post(
        "/api/assistant/chat/stream",
        json={"query": "What technical interview questions should I prepare for?"},
        headers=headers
    )
    assert response.status_code == 200
    assert "text/event-stream" in response.headers.get("content-type", "")
    content = response.text
    assert "event: citations" in content
    assert "event: message" in content
    assert "event: followups" in content
    assert "event: done" in content

