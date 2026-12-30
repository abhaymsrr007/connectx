```markdown
# ConnectX

**A Modern Real-Time Communication Platform**

ConnectX is a real-time communication platform designed to provide internet-based audio and video calling, messaging, conferencing, and integration with traditional telephony systems.

The platform combines WebRTC, WebSockets, SIP, and PBX technologies to deliver a unified communication experience.

## Vision

To build a scalable, secure, and reliable communication platform that connects modern internet-based communication with traditional telephony infrastructure.

## Core Features

### Implemented & Verified
- User registration, login, and JWT authentication (`PyJWT`, `httpOnly` cookie + query param support)
- Real-time online presence tracking via Redis (`presence_snapshot` on WebSocket connect)
- One-to-one audio and video calling over WebRTC with FastAPI WebSocket signaling (`SDP offer/answer`, `ICE candidates`)
- Incoming and outgoing call prompt modals with accept, reject, and cancel controls
- Active call overlay with mute, camera toggle, screen sharing, and hangup controls
- Real-time 1-on-1 messaging (`chat_message`, `chat_read` receipts, `chat_typing` indicators)
- Expandable WhatsApp-style `ChatDrawer` merging messages and peer call history chronologically with tap-to-callback
- Paginated call history & activity tracking (`ringing`, `missed`, `declined`, `completed`, duration)
- Automated stale/ringing call cleanup on WebSocket disconnect

### In Progress / Planned
- **Asterisk PBX Integration (Phase 1 – Local Dev):** WebSocket transport (`PJSIP` on port `8088`), WebRTC endpoints (`1001`, `1002`), DTLS/SRTP, and `MixMonitor` call recording
- **Browser SIP Dialer (`SIP.js`):** Click-to-dial, hold, and call transfer controls via Asterisk
- **Automated CDR & Recording Sync:** Webhook/sync pipeline from Asterisk into PostgreSQL
- Group audio/video conferencing (LiveKit)
- NAT Traversal (Coturn) for production deployments
- Indian SIP Trunk integration (PSTN calling)

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js 16 (Turbopack), React, TypeScript, Tailwind CSS |
| Backend | Python 3.13, FastAPI (Async) |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy 2 (Async) |
| Database Driver | asyncpg |
| Migrations | Alembic |
| Cache / Presence | Redis 7 |
| Auth | PyJWT (`access_token` cookie / query param) |
| Real-time Signaling & Chat | FastAPI WebSockets |
| Real-time Media | WebRTC |
| Telephony / PBX (In Progress) | Asterisk (`PJSIP`, `WSS`, `DTLS/SRTP`, `RTP`, `MixMonitor`) |
| Browser SIP Client (Planned) | SIP.js |
| NAT Traversal (Planned) | Coturn |
| Group Conferencing (Planned) | LiveKit |
| Containerization | Docker & Docker Compose |

## Project Structure

```text
connectx/
├── apps/
│   ├── api/
│   │   ├── app/
│   │   │   ├── core/          # Config, security (JWT decoding)
│   │   │   ├── db/            # Async SQLAlchemy session
│   │   │   ├── api/v1/        # REST & WebSocket endpoints (ws.py, calls, users, chat)
│   │   │   ├── models/        # User, Call, Message models
│   │   │   ├── schemas/       # Pydantic v2 schemas
│   │   │   ├── services/      # Business logic & Redis presence
│   │   │   └── websocket/     # Connection manager
│   │   ├── tests/
│   │   └── requirements.txt
│   │
│   └── web/
│       └── src/
│           ├── app/           # Next.js App Router (dashboard, login)
│           ├── components/    # ChatDrawer, CallPromptModal, ActiveCallOverlay, RecentActivityCard
│           ├── hooks/         # useDashboardRealtime, useChat, useCallHistory
│           └── lib/           # API client & TypeScript types
│
├── infra/
│   └── asterisk/              # Local PBX config (Phase 1)
│       ├── http.conf          # Built-in WS server (port 8088)
│       ├── rtp.conf           # RTP UDP range (10000-10020)
│       ├── pjsip.conf         # WebRTC endpoints (1001, 1002) & transport-ws
│       ├── extensions.conf    # Dialplan & MixMonitor call recording
│       └── recordings/        # Saved .wav call recordings
│
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   └── coturn/
│
├── docs/
├── docker-compose.yml
├── .env
├── .env.example
├── .gitignore
└── README.md

```

## Local Development Environment

### Prerequisites

* Windows 10/11
* Python 3.13
* Docker Desktop
* Node.js (for frontend development)
* Git

### Infrastructure Services

| Service | Port / Protocol |
| --- | --- |
| PostgreSQL (Docker) | 5432 (TCP) |
| Redis | 6379 (TCP) |
| FastAPI | 8000 (HTTP/WS) |
| Next.js | 3000 (HTTP) |
| Asterisk WebSocket (SIP.js) | 8088 (WS) |
| Asterisk RTP Media | 10000–10020 (UDP) |
| Windows PostgreSQL (separate instance) | 5433 (TCP) |

### Start Infrastructure

From the project root:

```powershell
docker compose up -d

```

Verify containers:

```powershell
docker compose ps

```

### Start & Verify Asterisk (Phase 1 – Local PBX)

```powershell
docker compose up -d asterisk
docker ps --filter name=connectx-asterisk
docker exec -it connectx-asterisk asterisk -rvvv

```

Inside the Asterisk CLI:

```text
pjsip show endpoints
http show status

```

### Start Backend

```powershell
cd apps/api
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000

```

### Start Frontend

```powershell
cd apps/web
npm install
npm run dev

```

### API Documentation

Once the backend is running:

* Swagger UI: http://127.0.0.1:8000/docs
* ReDoc: http://127.0.0.1:8000/redoc
* Health Check: http://127.0.0.1:8000/health/ready

## Known Issues / Debugging Notes

* **Intermittent `"Signaling server not connected yet."` / missed audio calls:** Under investigation for potential stale WebSocket state or Redis presence vs `ws_manager` socket desync.
* **Duplicate key warning in `RecentActivityCard.tsx`:** Add `Map`-based deduplication in `useCallHistory.ts` when merging paginated call history items.

## Development Philosophy

ConnectX follows these engineering principles:

1. Modular and maintainable architecture.
2. Security-first development.
3. Asynchronous backend operations.
4. Reliable real-time communication.
5. Scalable infrastructure.
6. Test-driven verification of critical functionality.
7. Documentation maintained alongside implementation.

## Project Status

**Current Phase:** Real-Time WebRTC/Chat Complete; VoIP / Asterisk Integration (Phase 1)

Completed and verified:

* Docker-based PostgreSQL and Redis services.
* FastAPI backend foundation with async SQLAlchemy 2 & Alembic migrations.
* JWT authentication (`PyJWT`), user search, and Redis online presence.
* WebSocket signaling, 1-on-1 WebRTC audio/video calling, and call lifecycle DB tracking.
* Real-time chat with typing indicators, read receipts, and expandable WhatsApp-style call/message timeline.

Next milestones:

* Fix intermittent WebSocket disconnect / duplicate key warning in call history.
* Complete Asterisk Docker setup (`pjsip.conf`, `extensions.conf`, `http.conf`, `rtp.conf`).
* Build frontend `SIP.js` dialer hook (`useSipPhone.ts`) with hold & transfer.
* Sync Asterisk CDR and `.wav` call recordings to FastAPI & PostgreSQL.
* Group conferencing (LiveKit) and production NAT traversal (Coturn).

See [Development Roadmap](https://www.google.com/search?q=docs/10-ROADMAP.md) for planned milestones.

---

**Project:** ConnectX

**Status:** Under Active Development

**Documentation:** Living Documentation
