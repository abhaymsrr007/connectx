import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import or_, select, update

from app.core.redis import get_online_users
from app.core.security import decode_access_token
from app.core.ws_manager import ws_manager
from app.db.session import AsyncSessionLocal
from app.models.call import Call
from app.models.message import Message

router = APIRouter(tags=["WebSocket Signaling"])

SIGNALING_EVENTS = {
    "call_invite",
    "call_accepted",
    "call_rejected",
    "call_ended",
    "webrtc_offer",
    "webrtc_answer",
    "ice_candidate",
    "chat_message",
    "chat_read",
    "chat_typing",
}


async def _save_chat_message(sender_id: str, receiver_id: str, body: str) -> dict:
    async with AsyncSessionLocal() as db:
        msg = Message(
            sender_id=uuid.UUID(sender_id),
            receiver_id=uuid.UUID(receiver_id),
            body=body,
        )
        db.add(msg)
        await db.commit()
        await db.refresh(msg)
        return {
            "id": str(msg.id),
            "sender_id": str(msg.sender_id),
            "receiver_id": str(msg.receiver_id),
            "body": msg.body,
            "is_read": msg.is_read,
            "created_at": msg.created_at.isoformat(),
        }


async def _create_call_record(
    caller_id: str, receiver_id: str, call_type: str, is_offline: bool = False
) -> str:
    async with AsyncSessionLocal() as db:
        call = Call(
            caller_id=uuid.UUID(caller_id),
            receiver_id=uuid.UUID(receiver_id),
            call_type=call_type if call_type in ("audio", "video") else "video",
            status="missed" if is_offline else "ringing",
            ended_at=datetime.now(timezone.utc) if is_offline else None,
        )
        db.add(call)
        await db.commit()
        await db.refresh(call)
        return str(call.id)


async def _update_call_status(call_id: str, event_type: str) -> None:
    try:
        call_uuid = uuid.UUID(call_id)
    except ValueError:
        return

    async with AsyncSessionLocal() as db:
        call = await db.get(Call, call_uuid)
        if not call:
            return

        now = datetime.now(timezone.utc)

        if event_type == "call_accepted" and call.status == "ringing":
            call.status = "ongoing"
            call.started_at = now
        elif event_type == "call_rejected" and call.status == "ringing":
            call.status = "declined"
            call.ended_at = now
        elif event_type == "call_ended":
            call.ended_at = now
            if call.status == "ongoing" and call.started_at:
                call.status = "completed"
                call.duration_seconds = max(
                    0, int((now - call.started_at).total_seconds())
                )
            elif call.status == "ringing":
                call.status = "missed"

        await db.commit()


async def _cleanup_active_calls(user_id: str) -> None:
    user_uuid = uuid.UUID(user_id)
    peers_to_notify: list[tuple[str, str]] = []

    async with AsyncSessionLocal() as db:
        stmt = select(Call).where(
            or_(Call.caller_id == user_uuid, Call.receiver_id == user_uuid),
            Call.status.in_(("ringing", "ongoing")),
        )
        result = await db.execute(stmt)
        active_calls = result.scalars().all()

        if not active_calls:
            return

        now = datetime.now(timezone.utc)
        for call in active_calls:
            call.ended_at = now
            if call.status == "ongoing" and call.started_at:
                call.status = "completed"
                call.duration_seconds = max(
                    0, int((now - call.started_at).total_seconds())
                )
            else:
                call.status = "missed"

            peer_id = (
                str(call.receiver_id)
                if call.caller_id == user_uuid
                else str(call.caller_id)
            )
            peers_to_notify.append((peer_id, str(call.id)))

        await db.commit()

    # Notify the other peer so their UI closes and Recent Activity refreshes
    for peer_id, call_id in peers_to_notify:
        await ws_manager.send_personal_message(
            peer_id,
            {"type": "call_ended", "from": user_id, "call_id": call_id},
        )


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    token = websocket.query_params.get("token") or websocket.cookies.get(
        "access_token"
    )
    if not token:
        await websocket.close(code=1008)
        return

    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        await websocket.close(code=1008)
        return

    # FIX 1: decode_access_token returns a dict, not a string
    user_id = str(payload["sub"])

    await ws_manager.connect(user_id, websocket)

    # FIX 2: use imported get_online_users() from Redis instead of ws_manager.get_online_users()
    online_users = await get_online_users()
    await websocket.send_json(
        {
            "type": "presence_snapshot",
            "online_users": list(online_users),
        }
    )

    try:
        while True:
            data = await websocket.receive_json()
            event_type = data.get("type")
            target_id = data.get("to")

            if event_type not in SIGNALING_EVENTS or not target_id:
                continue

            # 1. Chat: send message (DB save + push to receiver & sender tabs)
            if event_type == "chat_message":
                body = str(data.get("body", "")).strip()
                if not body:
                    continue
                saved = await _save_chat_message(user_id, target_id, body)
                payload_out = {"type": "chat_message", "message": saved}
                await ws_manager.send_personal_message(target_id, payload_out)
                await ws_manager.send_personal_message(user_id, payload_out)
                continue

            # 2. Chat: read receipt
            if event_type == "chat_read":
                async with AsyncSessionLocal() as db:
                    await db.execute(
                        update(Message)
                        .where(
                            Message.sender_id == uuid.UUID(target_id),
                            Message.receiver_id == uuid.UUID(user_id),
                            Message.is_read.is_(False),
                        )
                        .values(is_read=True)
                    )
                    await db.commit()
                await ws_manager.send_personal_message(
                    target_id, {"type": "chat_read", "from": user_id}
                )
                continue

            # 3. Chat: typing indicator
            if event_type == "chat_typing":
                await ws_manager.send_personal_message(
                    target_id,
                    {
                        "type": "chat_typing",
                        "from": user_id,
                        "is_typing": bool(data.get("is_typing", False)),
                    },
                )
                continue

            # 4. Call invite: check Redis online users & create DB record
            if event_type == "call_invite":
                current_online = await get_online_users()
                is_offline = target_id not in current_online
                call_type = "audio" if data.get("call_type") == "audio" else "video"

                # FIX 3: pass is_offline argument properly
                call_id = await _create_call_record(
                    user_id, target_id, call_type, is_offline=is_offline
                )

                if is_offline:
                    await ws_manager.send_personal_message(
                        user_id,
                        {"type": "user_offline", "to": target_id, "call_id": call_id},
                    )
                    continue

                # Confirm call_id back to caller
                await ws_manager.send_personal_message(
                    user_id,
                    {
                        "type": "call_created",
                        "call_id": call_id,
                        "to": target_id,
                    },
                )
                # Forward invite to receiver
                await ws_manager.send_personal_message(
                    target_id,
                    {
                        "type": "call_invite",
                        "from": user_id,
                        "to": target_id,
                        "call_id": call_id,
                        "call_type": call_type,
                        "caller_name": data.get("caller_name", "Unknown user"),
                    },
                )
                continue

            # 5. Call accepted: FIX 4 — pass "call_accepted" (not "ongoing")
            if event_type == "call_accepted":
                call_id = data.get("call_id")
                if call_id:
                    await _update_call_status(call_id, "call_accepted")
                await ws_manager.send_personal_message(
                    target_id,
                    {
                        "type": "call_accepted",
                        "from": user_id,
                        "call_id": call_id,
                    },
                )
                continue

            # 6. Call rejected: FIX 4 — pass "call_rejected" (not "declined")
            if event_type == "call_rejected":
                call_id = data.get("call_id")
                if call_id:
                    await _update_call_status(call_id, "call_rejected")
                await ws_manager.send_personal_message(
                    target_id,
                    {
                        "type": "call_rejected",
                        "from": user_id,
                        "call_id": call_id,
                    },
                )
                continue

            # 7. Call ended: use _update_call_status consistently
            if event_type == "call_ended":
                call_id = data.get("call_id")
                if call_id:
                    await _update_call_status(call_id, "call_ended")
                await ws_manager.send_personal_message(
                    target_id,
                    {
                        "type": "call_ended",
                        "from": user_id,
                        "call_id": call_id,
                    },
                )
                continue

            # 8. WebRTC signaling (webrtc_offer, webrtc_answer, ice_candidate)
            forward_payload = {**data, "from": user_id}
            await ws_manager.send_personal_message(target_id, forward_payload)

    except WebSocketDisconnect:
        pass
    finally:
        await ws_manager.disconnect(user_id, websocket)
        # FIX 5: clean up stuck ringing/ongoing calls if user goes completely offline
        remaining_online = await get_online_users()
        if user_id not in remaining_online:
            await _cleanup_active_calls(user_id)