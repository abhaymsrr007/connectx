import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.message import Message
from app.models.user import User

router = APIRouter(prefix="/messages", tags=["Messages"])


@router.get("/unread-counts")
async def get_unread_counts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Message.sender_id, func.count(Message.id))
        .where(
            Message.receiver_id == current_user.id,
            Message.is_read.is_(False),
        )
        .group_by(Message.sender_id)
    )
    result = await db.execute(stmt)
    return {str(sender_id): count for sender_id, count in result.all()}


@router.get("/{peer_id}")
async def get_conversation(
    peer_id: str,
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        peer_uuid = uuid.UUID(peer_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid peer_id")

    uid = current_user.id
    stmt = (
        select(Message)
        .where(
            or_(
                and_(Message.sender_id == uid, Message.receiver_id == peer_uuid),
                and_(Message.sender_id == peer_uuid, Message.receiver_id == uid),
            )
        )
        .order_by(Message.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    rows = list(reversed(result.scalars().all()))

    # Mark incoming messages as read
    await db.execute(
        update(Message)
        .where(
            Message.sender_id == peer_uuid,
            Message.receiver_id == uid,
            Message.is_read.is_(False),
        )
        .values(is_read=True)
    )
    await db.commit()

    return [
        {
            "id": str(m.id),
            "sender_id": str(m.sender_id),
            "receiver_id": str(m.receiver_id),
            "body": m.body,
            "is_read": m.is_read,
            "created_at": m.created_at.isoformat(),
        }
        for m in rows
    ]