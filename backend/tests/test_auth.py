def test_register_user(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "test@example.com",
            "name": "Test User",
            "password": "securepassword123"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "test@example.com"
    assert data["user"]["name"] == "Test User"

def test_duplicate_email_register(client):
    client.post(
        "/api/auth/register",
        json={
            "email": "duplicate@example.com",
            "name": "First User",
            "password": "password123"
        }
    )
    response = client.post(
        "/api/auth/register",
        json={
            "email": "duplicate@example.com",
            "name": "Second User",
            "password": "password123"
        }
    )
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"]

def test_login_user(client):
    client.post(
        "/api/auth/register",
        json={
            "email": "login@example.com",
            "name": "Login User",
            "password": "mypassword123"
        }
    )
    
    response = client.post(
        "/api/auth/login",
        json={
            "email": "login@example.com",
            "password": "mypassword123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "login@example.com"

    bad_login = client.post(
        "/api/auth/login",
        json={
            "email": "login@example.com",
            "password": "wrongpassword"
        }
    )
    assert bad_login.status_code == 401

def test_get_current_user(client):
    reg_response = client.post(
        "/api/auth/register",
        json={
            "email": "me@example.com",
            "name": "Me User",
            "password": "mypassword123"
        }
    )
    token = reg_response.json()["access_token"]
    
    me_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == "me@example.com"
    assert me_data["name"] == "Me User"
