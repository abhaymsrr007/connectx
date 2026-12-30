from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from redis.asyncio import Redis

from app.core.config import settings
from app.db.database import engine
from app.api.v1.router import api_router


redis_client = Redis.from_url(
    settings.REDIS_URL,
    decode_responses=True,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

    await redis_client.aclose()
    await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    description="VoIP Communication Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    # allow_origins=[settings.FRONTEND_URL],
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(api_router, prefix="/api/v1")

@app.get("/")
async def root():
    return {
        "message": "Welcome to ConnectX API",
        "status": "running",
    }


@app.get("/health/live")
async def health_live():
    return {"status": "alive"}


@app.get("/health/ready")
async def health_ready():
    checks = {}

    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
        checks["postgresql"] = "connected"
    except Exception:
        checks["postgresql"] = "unavailable"

    try:
        await redis_client.ping()
        checks["redis"] = "connected"
    except Exception:
        checks["redis"] = "unavailable"

    healthy = all(value == "connected" for value in checks.values())

    return {
        "status": "healthy" if healthy else "unhealthy",
        "checks": checks,
    }
