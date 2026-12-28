from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
)


async def register_user(db: AsyncSession, payload: RegisterRequest) -> User:
    email = payload.email.strip().lower()
    username = payload.username.strip().lower()

    # Check for existing email or username
    stmt = select(User).where(or_(User.email == email, User.username == username))
    existing = (await db.execute(stmt)).scalar_one_or_none()
    if existing:
        if existing.email == email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This username is already taken.",
        )

    user = User(
        email=email,
        username=username,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def _issue_token_pair(
    db: AsyncSession,
    user: User,
    device_info: str | None = None,
) -> TokenResponse:
    access_token = create_access_token(subject=str(user.id))
    raw_refresh_token, expires_at = create_refresh_token(days=7)

    db_token = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh_token),
        device_info=device_info,
        expires_at=expires_at,
    )
    db.add(db_token)
    await db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=raw_refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


async def login_user(
    db: AsyncSession,
    payload: LoginRequest,
    device_info: str | None = None,
) -> TokenResponse:
    email = payload.email.strip().lower()
    stmt = select(User).where(User.email == email)
    user = (await db.execute(stmt)).scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled.",
        )

    return await _issue_token_pair(db, user, device_info=device_info)


async def rotate_refresh_token(
    db: AsyncSession,
    raw_refresh_token: str,
    device_info: str | None = None,
) -> TokenResponse:
    token_digest = hash_token(raw_refresh_token)
    stmt = select(RefreshToken).where(RefreshToken.token_hash == token_digest)
    db_token = (await db.execute(stmt)).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if not db_token or db_token.is_revoked or db_token.expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    user_stmt = select(User).where(User.id == db_token.user_id)
    user = (await db.execute(user_stmt)).scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive.",
        )

    # Revoke the old refresh token before issuing a new pair
    db_token.is_revoked = True
    await db.flush()

    return await _issue_token_pair(db, user, device_info=device_info)


async def logout_user(db: AsyncSession, raw_refresh_token: str) -> None:
    token_digest = hash_token(raw_refresh_token)
    stmt = select(RefreshToken).where(RefreshToken.token_hash == token_digest)
    db_token = (await db.execute(stmt)).scalar_one_or_none()

    if db_token and not db_token.is_revoked:
        db_token.is_revoked = True
        await db.commit()