import uuid
from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user, get_db
from app.models.call import Call
from app.models.user import User

router = APIRouter(prefix="/calls", tags=["Calls"])


@router.get("")
async def get_call_history(
    filter: str = Query("all", pattern="^(all|missed|incoming|outgoing)$"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    uid = current_user.id

    if filter == "incoming":
        condition = Call.receiver_id == uid
    elif filter == "outgoing":
        condition = Call.caller_id == uid
    elif filter == "missed":
        condition = and_(
            or_(Call.caller_id == uid, Call.receiver_id == uid),
            Call.status.in_(("missed", "declined")),
        )
    else:
        condition = or_(Call.caller_id == uid, Call.receiver_id == uid)

    stmt = (
        select(Call)
        .options(selectinload(Call.caller), selectinload(Call.receiver))
        .where(condition)
        .order_by(Call.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    calls = result.scalars().all()

    items = []
    for c in calls:
        is_outgoing = c.caller_id == uid
        peer = c.receiver if is_outgoing else c.caller
        items.append(
            {
                "id": str(c.id),
                "direction": "outgoing" if is_outgoing else "incoming",
                "call_type": c.call_type,
                "status": c.status,
                "duration_seconds": c.duration_seconds,
                "created_at": c.created_at.isoformat(),
                "peer": {
                    "id": str(peer.id),
                    "full_name": peer.full_name,
                    "username": peer.username,
                    "email": peer.email,
                    "avatar_url": peer.avatar_url,
                },
            }
        )

    return items