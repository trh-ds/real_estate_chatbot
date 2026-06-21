import os
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from uuid import uuid4

import pytest
import pytest_asyncio
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, settings
from app.core.db import Base, get_db
from app.main import app


@pytest.fixture(scope="session")
def test_database_url() -> str | None:
    return os.getenv("TEST_DATABASE_URL")


@pytest_asyncio.fixture(scope="function")
async def db_session(test_database_url: str | None) -> AsyncGenerator[AsyncSession, None]:
    if not test_database_url:
        pytest.skip("TEST_DATABASE_URL not set; skipping DB test")

    engine = create_async_engine(test_database_url, future=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    session_maker = async_sessionmaker(engine, expire_on_commit=False)
    async with session_maker() as session:
        yield session

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture
def client(db_session: AsyncSession) -> TestClient:
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def unique_client_payload():
    uid = str(uuid4())[:8]
    return {
        "name": f"Test Builder {uid}",
        "slug": f"test-builder-{uid}",
        "bot_name": "Test Assistant",
        "owner_email": f"test-{uid}@example.com",
        "password": "password123",
        "brand_color": "#2563EB",
        "trial_days": 7,
        "message_cap": 50,
    }
