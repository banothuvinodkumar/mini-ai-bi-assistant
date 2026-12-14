import fitz
import pytest
from app.agents.matcher_graph import run_matching_pipeline

def create_sample_pdf_bytes(text_content: str = "John Doe\nSoftware Engineer\nSkills: Python, FastAPI, React, PostgreSQL") -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 50), text_content)
    pdf_bytes = doc.write()
    doc.close()
    return pdf_bytes

def get_auth_token(client, email: str = "analysis_user@example.com") -> str:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "name": "Analysis User", "password": "password123"}
    )
    return res.json()["access_token"]

def test_matching_pipeline_score_formula():
    """Tests that the LangGraph weighted formula calculates compatibility scores accurately."""
    resume_text = "Alice Smith - Senior Developer. Skills: Python, FastAPI, PostgreSQL, Docker."
    resume_profile = {
        "name": "Alice Smith",
        "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
        "experience": [{"company": "Tech", "role": "Senior Dev", "dates": "2020-2024", "description": "Backend dev"}],
        "education": [{"degree": "B.S. Computer Science", "institution": "State Uni", "dates": "2016-2020"}],
        "projects": [{"name": "AI App", "description": "Built monolith"}]
    }

    job_text = "Looking for a Python and FastAPI developer with Docker and GraphQL experience."
    job_reqs = {
        "required_skills": ["Python", "FastAPI", "Docker", "GraphQL"],
        "preferred_skills": ["PostgreSQL"],
        "experience_requirements": "3+ years",
        "education_requirements": "B.S. in CS",
        "tools_technologies": ["Python", "FastAPI", "Docker", "GraphQL", "PostgreSQL"]
    }

    state = run_matching_pipeline(
        user_id=1,
        resume_id=10,
        resume_text=resume_text,
        resume_profile=resume_profile,
        job_id=20,
        job_text=job_text,
        job_requirements=job_reqs
    )

    # Check state components
    assert "Python" in state["matched_skills"]
    assert "FastAPI" in state["matched_skills"]
    assert "GraphQL" in state["missing_skills"]

    # Verify score components
    expected_score = round(
        state["skill_score"] * 0.40 +
        state["experience_score"] * 0.25 +
        state["education_score"] * 0.10 +
        state["ats_score"] * 0.15 +
        state["project_score"] * 0.10,
        1
    )
    assert abs(state["final_score"] - expected_score) <= 0.1
    assert state["score_label"] in ["Excellent", "Strong", "Good", "Moderate", "Low"]
    assert len(state["recommendations"]) > 0

def test_analysis_api_flow(client):
    token = get_auth_token(client)

    # 1. Upload Resume
    pdf_bytes = create_sample_pdf_bytes()
    res_upload = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("resume.pdf", pdf_bytes, "application/pdf")}
    )
    assert res_upload.status_code == 201
    resume_id = res_upload.json()["id"]

    # 2. Create Job
    job_res = client.post(
        "/api/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": "FastAPI Engineer",
            "company": "Fast Corp",
            "description": "Python, FastAPI and React skills required for building SaaS apps."
        }
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]

    # 3. Create Analysis (Trigger LangGraph pipeline)
    analysis_res = client.post(
        "/api/analysis",
        headers={"Authorization": f"Bearer {token}"},
        json={"resume_id": resume_id, "job_id": job_id}
    )
    assert analysis_res.status_code == 201
    data = analysis_res.json()
    assert data["overall_score"] > 0
    assert "matched_skills" in data["result_json"]
    assert "disclaimer" in data["result_json"]
    analysis_id = data["id"]

    # 4. Get Analysis
    get_res = client.get(
        f"/api/analysis/{analysis_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert get_res.status_code == 200
    assert get_res.json()["id"] == analysis_id

    # 5. List Analyses
    list_res = client.get(
        "/api/analysis",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

def test_analysis_resource_ownership(client):
    token1 = get_auth_token(client, "user1_anal@example.com")
    token2 = get_auth_token(client, "user2_anal@example.com")

    # User 1 creates resume & job
    pdf_bytes = create_sample_pdf_bytes()
    res1 = client.post("/api/resumes/upload", headers={"Authorization": f"Bearer {token1}"}, files={"file": ("res.pdf", pdf_bytes, "application/pdf")}).json()["id"]
    job1 = client.post("/api/jobs", headers={"Authorization": f"Bearer {token1}"}, json={"title": "Dev", "company": "Co", "description": "Python"}).json()["id"]

    # User 2 attempts to trigger analysis on User 1's resume/job
    attempt = client.post(
        "/api/analysis",
        headers={"Authorization": f"Bearer {token2}"},
        json={"resume_id": res1, "job_id": job1}
    )
    assert attempt.status_code == 403
