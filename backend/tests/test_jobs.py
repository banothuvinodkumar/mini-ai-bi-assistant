import pytest

def get_auth_token(client, email: str = "job_user@example.com") -> str:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "name": "Job User", "password": "password123"}
    )
    return res.json()["access_token"]

def test_create_job(client):
    token = get_auth_token(client)
    job_payload = {
        "title": "Senior Full Stack Engineer",
        "company": "Acme Tech",
        "location": "Remote",
        "job_url": "https://example.com/jobs/123",
        "description": """We are seeking a Senior Full Stack Engineer with 4+ years of experience.
Must have strong skills in Python, FastAPI, React, Next.js, and PostgreSQL.
Responsibilities include designing REST APIs, building scalable monoliths, and managing databases.
Bachelor's degree in Computer Science or related field preferred."""
    }

    response = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json=job_payload
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Senior Full Stack Engineer"
    assert data["company"] == "Acme Tech"
    assert "Python" in data["parsed_requirements"]["required_skills"] or "Python" in data["parsed_requirements"]["tools_technologies"]
    assert len(data["parsed_requirements"]["responsibilities"]) > 0

def test_create_empty_description_job(client):
    token = get_auth_token(client)
    response = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Empty Job", "company": "NoCo", "description": "   "}
    )
    assert response.status_code == 400

def test_list_and_get_job(client):
    token = get_auth_token(client)
    create_res = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Backend Lead", "company": "ScaleUp", "description": "Python, FastAPI and PostgreSQL experience required."}
    )
    job_id = create_res.json()["id"]

    # List
    list_res = client.get("/api/jobs", headers={"Authorization": f"Bearer {token}"})
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    # Get
    get_res = client.get(f"/api/jobs/{job_id}", headers={"Authorization": f"Bearer {token}"})
    assert get_res.status_code == 200
    assert get_res.json()["title"] == "Backend Lead"

def test_job_resource_ownership(client):
    token1 = get_auth_token(client, "user1_jobs@example.com")
    token2 = get_auth_token(client, "user2_jobs@example.com")

    create_res = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token1}"},
        json={"title": "Private Job", "company": "Secret Corp", "description": "Python developer role"}
    )
    job_id = create_res.json()["id"]

    # User 2 access attempt
    get_res = client.get(f"/api/jobs/{job_id}", headers={"Authorization": f"Bearer {token2}"})
    assert get_res.status_code == 403

    # User 2 delete attempt
    del_res = client.delete(f"/api/jobs/{job_id}", headers={"Authorization": f"Bearer {token2}"})
    assert del_res.status_code == 403

def test_delete_job(client):
    token = get_auth_token(client)
    create_res = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "Temporary Job", "company": "Temp Corp", "description": "Short term Python role"}
    )
    job_id = create_res.json()["id"]

    del_res = client.delete(f"/api/jobs/{job_id}", headers={"Authorization": f"Bearer {token}"})
    assert del_res.status_code == 200

    get_res = client.get(f"/api/jobs/{job_id}", headers={"Authorization": f"Bearer {token}"})
    assert get_res.status_code == 404
