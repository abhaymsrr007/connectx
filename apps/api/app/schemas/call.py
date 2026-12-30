import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class CallPeer(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    username: str
    avatar_url: str | None = None


class CallHistoryItem(BaseModel):
    id: uuid.UUID
    call_type: str  # "audio" | "video"
    status: str  # "ringing" | "ongoing" | "completed" | "missed" | "declined"
    direction: str  # "outgoing" | "incoming"
    peer: CallPeer
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: int | None = None
    created_at: datetime