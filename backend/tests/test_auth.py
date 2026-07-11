def test_register_and_login(client):
    resp = client.post(
        "/auth/register",
        json={"email": "test@example.com", "password": "secret123", "full_name": "Test User"},
    )
    assert resp.status_code == 201
    assert "access_token" in resp.json()

    resp = client.post(
        "/auth/login",
        data={"username": "test@example.com", "password": "secret123"},
    )
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_register_duplicate_email_rejected(client):
    payload = {"email": "dup@example.com", "password": "secret123", "full_name": "Dup"}
    client.post("/auth/register", json=payload)
    resp = client.post("/auth/register", json=payload)
    assert resp.status_code == 400


def test_login_invalid_credentials_rejected(client):
    resp = client.post(
        "/auth/login",
        data={"username": "nouser@example.com", "password": "wrong"},
    )
    assert resp.status_code == 401


def test_me_requires_auth(client):
    resp = client.get("/auth/me")
    assert resp.status_code == 401


def test_me_with_valid_token(client):
    register = client.post(
        "/auth/register",
        json={"email": "me@example.com", "password": "secret123", "full_name": "Me"},
    )
    token = register.json()["access_token"]

    resp = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "me@example.com"
