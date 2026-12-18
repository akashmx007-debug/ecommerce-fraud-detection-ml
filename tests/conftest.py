import os
import sys
import pytest

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(PROJECT_DIR, "model")

for path in (PROJECT_DIR, MODEL_DIR):
    if path not in sys.path:
        sys.path.insert(0, path)

from app import app


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture()
def auth_client(client):
    res = client.post("/api/login", json={"username": "admin", "password": "admin"})
    assert res.status_code == 200
    return client
