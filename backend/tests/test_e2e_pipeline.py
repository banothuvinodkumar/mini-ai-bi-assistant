import pytest
import fitz

def create_sample_pdf_bytes(text_content: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 50), text_content)
    pdf_bytes = doc.write()
    doc.close()
    return pdf_bytes

def test_full_platform_e2e_journey(client):
    """
    End-to-End User Journey Test across Auth, Resumes, Jobs, RAG, LangGraph Agent, AI Assistant, and Application Tracker.
    """
    # 1. Register User & Obtain JWT Auth Token
    reg_res = client.post(
        "/api/auth/register",
        json={"email": "e2e_user@example.com", "name": "E2E Candidate", "password": "Password123!"}
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Upload Dummy PDF Resume
    pdf_content = create_sample_pdf_bytes(
        "Candidate: Jane Doe\nSkills: Python, FastAPI, React, PostgreSQL, Docker\nExperience: Software Engineer at Acme Tech building APIs"
    )
    upload_res = client.post(
        "/api/resumes/upload",
        files={"file": ("jane_doe_resume.pdf", pdf_content, "application/pdf")},
        headers=headers
    )
    assert upload_res.status_code == 201
    resume_data = upload_res.json()
    resume_id = resume_data["id"]
    assert resume_data["filename"] == "jane_doe_resume.pdf"

    # 3. Create Target Job Description
    job_res = client.post(
        "/api/jobs",
        json={
            "title": "Backend AI Developer",
            "company": "NextGen Innovations",
            "description": "We are seeking a Senior Backend AI Developer skilled in Python, FastAPI, React, PostgreSQL, and Docker to build LLM applications.",
            "location": "Remote / New York"
        },
        headers=headers
    )
    assert job_res.status_code == 201
    job_data = job_res.json()
    job_id = job_data["id"]
    assert job_data["title"] == "Backend AI Developer"

    # 4. Execute LangGraph Multi-Node Compatibility Evaluation
    analysis_res = client.post(
        "/api/analysis",
        json={"resume_id": resume_id, "job_id": job_id},
        headers=headers
    )
    assert analysis_res.status_code == 201
    anal_data = analysis_res.json()
    assert "overall_score" in anal_data
    assert 0 <= anal_data["overall_score"] <= 100
    assert "result_json" in anal_data
    assert "recommendations" in anal_data["result_json"]

    # Fetch Specific Analysis Report
    anal_id = anal_data["id"]
    get_anal_res = client.get(f"/api/analysis/{anal_id}", headers=headers)
    assert get_anal_res.status_code == 200
    assert get_anal_res.json()["id"] == anal_id

    # 5. Grounded RAG AI Career Assistant Chat
    chat_res = client.post(
        "/api/assistant/chat",
        json={
            "query": "Draft a tailored cover letter based on my resume and this role",
            "resume_id": resume_id,
            "job_id": job_id
        },
        headers=headers
    )
    assert chat_res.status_code == 200
    chat_data = chat_res.json()
    assert "answer" in chat_data
    assert "suggested_followups" in chat_data

    # 6. Job Application Tracker CRUD Lifecycle
    app_res = client.post(
        "/api/applications",
        json={
            "company": "NextGen Innovations",
            "title": "Backend AI Developer",
            "status": "Saved",
            "job_id": job_id,
            "resume_id": resume_id,
            "notes": "Target company from E2E test pipeline."
        },
        headers=headers
    )
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]

    # Advance stage status to "Applied"
    update_app_res = client.put(
        f"/api/applications/{app_id}",
        json={"status": "Applied", "applied_date": "2026-09-15"},
        headers=headers
    )
    assert update_app_res.status_code == 200
    assert update_app_res.json()["status"] == "Applied"

    # List applications
    list_apps_res = client.get("/api/applications", headers=headers)
    assert list_apps_res.status_code == 200
    assert len(list_apps_res.json()) >= 1

    # Cleanup Application
    del_app_res = client.delete(f"/api/applications/{app_id}", headers=headers)
    assert del_app_res.status_code == 200
