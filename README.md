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