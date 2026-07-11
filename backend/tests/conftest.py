import asyncio
import os
import pathlib

os.environ.setdefault("SECRET_KEY", "test-secret")
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test.db")

import pytest
from fastapi.testclient import TestClient

TEST_DB_PATH = pathlib.Path(__file__).resolve().parent.parent / "test.db"


@pytest.fixture()
def client():
    TEST_DB_PATH.unlink(missing_ok=True)

    from core.database import engine
    from main import app

    with TestClient(app) as c:
        yield c

    # aiosqlite keeps the file locked on Windows until the engine is disposed
    asyncio.run(engine.dispose())
    TEST_DB_PATH.unlink(missing_ok=True)
