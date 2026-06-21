from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics, auth, chat, clients, upload
from app.core.db import engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: verify DB connection if available (lenient for local dev)
    try:
        async with engine.begin() as conn:
            await conn.exec_driver_sql("SELECT 1")
    except Exception:
        pass
    yield
    # Shutdown
    await engine.dispose()


app = FastAPI(
    title="EstateMind API",
    description="Multi-tenant RAG chatbot backend for real estate owners.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(clients.router)
app.include_router(upload.router)
app.include_router(chat.router)
app.include_router(analytics.router)


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok"}
