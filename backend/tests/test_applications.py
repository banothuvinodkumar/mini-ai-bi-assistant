import pytest

def get_auth_headers(client):
    register_res = client.post(
        "/api/auth/register",
        json={"email": "appuser@example.com", "name": "App User", "password": "Password123!"}
    )
    token = register_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_application_crud_lifecycle(client):
    headers = get_auth_headers(client)

    # 1. Create Application
    create_res = client.post(
        "/api/applications",
        json={
            "company": "Acme Tech",
            "title": "Senior AI Engineer",
            "status": "Saved",
            "salary_range": "$140k - $170k",
            "job_url": "https://example.com/job/123",
            "notes": "Met recruiter at AI Summit."
        },
        headers=headers
    )
    assert create_res.status_code == 201
    app_data = create_res.json()
    app_id = app_data["id"]
    assert app_data["company"] == "Acme Tech"
    assert app_data["status"] == "Saved"

    # 2. List Applications
    list_res = client.get("/api/applications", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    # 3. Filter Applications by Status
    filter_res = client.get("/api/applications?status_filter=Saved", headers=headers)
    assert filter_res.status_code == 200
    assert len(filter_res.json()) == 1

    filter_empty_res = client.get("/api/applications?status_filter=Interview", headers=headers)
    assert filter_empty_res.status_code == 200
    assert len(filter_empty_res.json()) == 0

    # 4. Get Single Application
    get_res = client.get(f"/api/applications/{app_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == app_id

    # 5. Update Application Status to "Interview"
    update_res = client.put(
        f"/api/applications/{app_id}",
        json={
            "status": "Interview",
            "applied_date": "2026-09-15",
            "notes": "First round technical interview scheduled for Thursday."
        },
        headers=headers
    )
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["status"] == "Interview"
    assert updated_data["applied_date"] == "2026-09-15"

    # 6. Delete Application
    del_res = client.delete(f"/api/applications/{app_id}", headers=headers)
    assert del_res.status_code == 200

    # Verify 404 after deletion
    get_404_res = client.get(f"/api/applications/{app_id}", headers=headers)
    assert get_404_res.status_code == 404
