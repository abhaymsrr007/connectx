from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user, get_db
from app.models.call import Call
from app.models.user import User

router = APIRouter(prefix="/calls", tags=["Calls"])

# Points to <project_root>/infra/asterisk/recordings
RECORDINGS_DIR = Path(__file__).resolve().parents[5] / "infra" / "asterisk" / "recordings"

# Temporary local dev mapping (replace with User.sip_extension column later)
SIP_EXT_TO_EMAIL: dict[str, str] = {
    "1001": "abhaymsr007@gmail.com",
    "1002": "abhaymsr.dev@gmail.com",  # <-- replace with your second test user's email in DB
}

DISPOSITION_MAP: dict[str, str] = {
    "ANSWERED": "completed",
    "NO ANSWER": "missed",
    "BUSY": "declined",
    "FAILED": "declined",
}


class CdrWebhookPayload(BaseModel):
    src: str
    dst: str
    disposition: str  # ANSWERED, NO ANSWER, BUSY, FAILED
    duration: int = 0
    billsec: int = 0
    recording_file: str | None = None
    uniqueid: str | None = None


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
        recording_url = (
            f"/api/v1/calls/recordings/{Path(c.recording_file).name}"
            if c.recording_file
            else None
        )
        items.append(
            {
                "id": str(c.id),
                "direction": "outgoing" if is_outgoing else "incoming",
                "call_type": c.call_type,
                "status": c.status,
                "duration_seconds": c.duration_seconds,
                "recording_url": recording_url,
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


@router.post("/cdr-webhook")
async def receive_asterisk_cdr(
    payload: CdrWebhookPayload,
    db: AsyncSession = Depends(get_db),
):
    """
    Receives real-time CDR payload from Asterisk hangup handler (`h` extension),
    maps SIP extensions to User records, and persists the Call into PostgreSQL.
    """
    # 1. Idempotency check (skip duplicate webhooks)
    if payload.uniqueid:
        existing_stmt = select(Call).where(Call.asterisk_uniqueid == payload.uniqueid)
        existing_call = (await db.execute(existing_stmt)).scalar_one_or_none()
        if existing_call:
            return {
                "status": "duplicate_ignored",
                "call_id": str(existing_call.id),
            }

    # 2. Resolve SIP extensions -> User records
    src_email = SIP_EXT_TO_EMAIL.get(payload.src)
    dst_email = SIP_EXT_TO_EMAIL.get(payload.dst)
    if not src_email or not dst_email:
        raise HTTPException(
            status_code=400,
            detail=f"Unmapped SIP extension(s): src={payload.src}, dst={payload.dst}",
        )

    users_stmt = select(User).where(User.email.in_((src_email, dst_email)))
    users_by_email = {
        u.email: u for u in (await db.execute(users_stmt)).scalars().all()
    }
    caller = users_by_email.get(src_email)
    receiver = users_by_email.get(dst_email)
    if not caller or not receiver:
        raise HTTPException(
            status_code=404,
            detail="Mapped caller or receiver user not found in database",
        )

    # 3. Map Asterisk disposition & sanitize recording filename
    status = DISPOSITION_MAP.get(payload.disposition.upper(), "missed")
    safe_recording = Path(payload.recording_file).name if payload.recording_file else None

    new_call = Call(
        id=uuid.uuid4(),
        caller_id=caller.id,
        receiver_id=receiver.id,
        call_type="audio",
        status=status,
        duration_seconds=payload.billsec if status == "completed" else 0,
        recording_file=safe_recording,
        asterisk_uniqueid=payload.uniqueid,
    )
    db.add(new_call)
    await db.commit()
    await db.refresh(new_call)

    return {
        "status": "saved",
        "call_id": str(new_call.id),
        "recording_url": (
            f"/api/v1/calls/recordings/{safe_recording}" if safe_recording else None
        ),
    }


@router.get("/recordings/{filename}")
async def get_call_recording(filename: str):
    """
    Streams the recorded .wav file safely to the frontend.
    """
    safe_name = Path(filename).name
    file_path = RECORDINGS_DIR / safe_name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Recording not found")
    return FileResponse(file_path, media_type="audio/wav", filename=safe_name)