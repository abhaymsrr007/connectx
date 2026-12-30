from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Project root: connectx/
PROJECT_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    APP_NAME: str = "ConnectX"
    APP_ENV: str = "development"

    DATABASE_URL: str
    REDIS_URL: str

    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    FRONTEND_URL: str = "http://localhost:3000"
    REDIS_URL: str = "redis://localhost:6379/0"

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
