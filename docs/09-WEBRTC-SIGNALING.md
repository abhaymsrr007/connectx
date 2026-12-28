```markdown
# 09 - WebRTC Signaling Protocol

This document defines the **WebSocket signaling protocol**, **Redis 7 state model**, and **WebRTC call flow** for one-to-one audio/video calling in **ConnectX**.

> **Status:** Planned (Phase 4). No signaling endpoints or WebRTC media pipelines have been implemented yet.

---

## 1. Core Principle: Signaling vs. Media

- **WebSocket (FastAPI):** Carries lightweight JSON control messages (incoming call alerts, accept/reject actions, SDP Offer/Answer, ICE candidates, hangup).
- **WebRTC (Peer-to-Peer / Coturn TURN):** Carries the actual encrypted audio, video, and screen-sharing streams.
- **FastAPI never relays audio or video media.** It strictly coordinates call setup, state transitions, and signaling message delivery.

---

## 2. WebSocket Endpoint & Connection Lifecycle

- **Endpoint:** `WS /api/v1/ws?token=<access_token>` (or cookie/one-time ticket in production)
- **Authentication:** FastAPI validates the JWT access token before accepting the handshake. Invalid or expired tokens are rejected with close code `1008` (Policy Violation).

### Lifecycle Events
1. **On Connect:** Verify token → register user socket in Redis presence state → broadcast/sync online status.
2. **During Connection:** Route JSON signaling events between caller and callee.
3. **Heartbeat (`ping` / `pong`):** Periodic keepalive to detect dropped connections.
4. **On Disconnect:** Remove active socket reference from Redis → update `last_seen_at` in PostgreSQL → end any active ringing/in-progress call state if disconnected beyond grace period.

---

## 3. Redis 7 Ephemeral State Model

Redis stores fast-changing real-time state (no permanent call history):

| Key Pattern | Type | Purpose | TTL / Cleanup |
|---|---|---|---|
| `presence:user:{user_id}` | Hash / String | Tracks `online` / `busy` status and `last_ping` | Expiring TTL refreshed on heartbeat |
| `ws:user:{user_id}` | Set / String | Tracks active connection ID(s) / server node | Deleted on disconnect |
| `call:active:{call_id}` | Hash | Stores `caller_id`, `callee_id`, `call_type`, `status`, `started_at` | Deleted when call ends or times out |

> **Scaling Note:** In a multi-instance FastAPI deployment, Redis Pub/Sub can be used so a signaling event arriving on Node A is delivered to a callee connected to Node B.

---

## 4. Standard Signaling Message Envelope

All WebSocket messages follow a consistent JSON structure:

```json
{
  "type": "call.offer",
  "call_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "from_user_id": "user-uuid-caller",
  "to_user_id": "user-uuid-callee",
  "timestamp": "2026-12-25T16:30:00Z",
  "payload": {}
}

```

---

## 5. Supported Signaling Events

| Event `type` | Direction | Purpose |
| --- | --- | --- |
| `presence.update` | Server → Client | Notify contacts of `online` / `offline` / `busy` status |
| `call.invite` | Caller → Server → Callee | Initiate a 1-to-1 audio/video call |
| `call.accept` | Callee → Server → Caller | Callee accepts the incoming call |
| `call.reject` | Callee → Server → Caller | Callee declines the incoming call |
| `call.cancel` | Caller → Server → Callee | Caller hangs up before callee answers |
| `call.offer` | Caller → Server → Callee | Sends WebRTC SDP Offer |
| `call.answer` | Callee → Server → Caller | Sends WebRTC SDP Answer |
| `call.ice_candidate` | Both Directions | Exchanges ICE network candidates (host / srflx / relay) |
| `call.hangup` | Both Directions | Ends an active call |
| `call.error` | Server → Client | Reports unavailable callee, busy state, or invalid event |

### Example Payloads

#### `call.invite`

```json
{
  "type": "call.invite",
  "call_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "to_user_id": "user-uuid-callee",
  "payload": {
    "call_type": "video"
  }
}

```

#### `call.offer`

```json
{
  "type": "call.offer",
  "call_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "to_user_id": "user-uuid-callee",
  "payload": {
    "sdp": "v=0\r\no=- ...",
    "sdp_type": "offer"
  }
}

```

#### `call.ice_candidate`

```json
{
  "type": "call.ice_candidate",
  "call_id": "9f8e7d6c-5b4a-3210-fedc-ba9876543210",
  "to_user_id": "user-uuid-callee",
  "payload": {
    "candidate": "candidate:...",
    "sdp_mid": "0",
    "sdp_m_line_index": 0
  }
}

```

---

## 6. One-to-One Call Flow

```mermaid
sequenceDiagram
    participant Caller as Caller (Next.js)
    participant API as FastAPI WS + Redis
    participant Callee as Callee (Next.js)

    Caller->>API: call.invite (video)
    API->>Callee: call.invite
    Callee-->>API: call.accept
    API-->>Caller: call.accept

    Caller->>API: call.offer (SDP)
    API->>Callee: call.offer (SDP)
    Callee-->>API: call.answer (SDP)
    API-->>Caller: call.answer (SDP)

    Caller->>API: call.ice_candidate
    API->>Callee: call.ice_candidate
    Callee-->>API: call.ice_candidate
    API-->>Caller: call.ice_candidate

    Caller<<->>Callee: Encrypted Audio/Video (WebRTC P2P or Coturn TURN)

```

---

## 7. Offline Handling & NAT Traversal

* **Offline Callee:** A closed WebSocket cannot receive `call.invite`. In later phases, FCM/APNs push notifications will be triggered for mobile/offline clients.
* **STUN/TURN (Coturn):** Clients fetch ICE server configuration from `GET /api/v1/ice-servers` so calls can traverse NATs directly via STUN or fall back to Coturn TURN relay when direct peer-to-peer connectivity fails.

