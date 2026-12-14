import fitz  # PyMuPDF

def create_sample_pdf_bytes(text_content: str = "John Doe\nSoftware Engineer\nSkills: Python, FastAPI, React") -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 50), text_content)
    pdf_bytes = doc.write()
    doc.close()
    return pdf_bytes

def get_auth_token(client, email: str = "resume_user@example.com") -> str:
    res = client.post(
        "/api/auth/register",
        json={"email": email, "name": "Resume User", "password": "password123"}
    )
    return res.json()["access_token"]

def test_upload_non_pdf(client):
    token = get_auth_token(client)
    response = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("test.txt", b"Hello world text file", "text/plain")}
    )
    assert response.status_code == 400
    assert "Only PDF files" in response.json()["detail"]

def test_upload_valid_pdf(client):
    token = get_auth_token(client)
    pdf_bytes = create_sample_pdf_bytes("Alice Smith\nFull Stack Developer\nSkills: Python, TypeScript, PostgreSQL")
    
    response = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("alice_resume.pdf", pdf_bytes, "application/pdf")}
    )
    assert response.status_code == 201
    data = response.json()
    assert data["filename"] == "alice_resume.pdf"
    assert data["parsed_profile"]["name"] != ""
    assert "Python" in data["parsed_profile"]["skills"]

def test_list_and_get_resume(client):
    token = get_auth_token(client)
    pdf_bytes = create_sample_pdf_bytes()
    
    upload_res = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("my_resume.pdf", pdf_bytes, "application/pdf")}
    )
    resume_id = upload_res.json()["id"]

    list_res = client.get(
        "/api/resumes",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    get_res = client.get(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert get_res.status_code == 200
    assert get_res.json()["id"] == resume_id

def test_resource_ownership_protection(client):
    token_user1 = get_auth_token(client, "user1@example.com")
    token_user2 = get_auth_token(client, "user2@example.com")
    
    pdf_bytes = create_sample_pdf_bytes()
    upload_res = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token_user1}"},
        files={"file": ("user1_resume.pdf", pdf_bytes, "application/pdf")}
    )
    resume_id = upload_res.json()["id"]

    # User 2 attempts to get User 1's resume
    get_res = client.get(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token_user2}"}
    )
    assert get_res.status_code == 403

    # User 2 attempts to delete User 1's resume
    del_res = client.delete(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token_user2}"}
    )
    assert del_res.status_code == 403

def test_delete_resume(client):
    token = get_auth_token(client)
    pdf_bytes = create_sample_pdf_bytes()
    upload_res = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("delete_me.pdf", pdf_bytes, "application/pdf")}
    )
    resume_id = upload_res.json()["id"]

    del_res = client.delete(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert del_res.status_code == 200

    get_res = client.get(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert get_res.status_code == 404
