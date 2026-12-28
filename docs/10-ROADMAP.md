
```markdown
# 10 - Development Roadmap

This document tracks the phased development plan for **ConnectX**, distinguishing between completed work, active tasks, and planned features.

> **Status Legend**
> - **Completed**: Implemented and verified locally.
> - **In Progress**: Implemented or configured; pending final verification.
> - **Planned**: Not yet started.

---

## Phase 1: Backend Foundation
**Goal:** Establish a reliable FastAPI backend connected to Dockerized PostgreSQL 16 and Redis 7 with health monitoring.

| Task | Status | Notes |
|---|---|---|
| Docker Compose setup (`connectx-postgres`, `connectx-redis`) | Completed | PostgreSQL 16 on port `5432`, Redis 7 on port `6379` |
| Resolve local PostgreSQL port conflict | Completed | Windows PostgreSQL 18 moved to port `5433` |
| Root `.env` configuration loader (`config.py`) | Completed | Loads environment variables from project root |
| SQLAlchemy Async + `asyncpg` connectivity check | Completed | Verified `SUCCESS: ('connectx_db', 'connectx_user')` |
| FastAPI app lifespan, CORS, and `/` endpoint | In Progress | Base setup complete |
| `/health/live` and `/health/ready` verification | In Progress | Pending full end-to-end check |
| SSoT Documentation (`README.md`, `docs/01` to `docs/11`) | In Progress | `01`–`09` drafted; `10`–`11` finalizing |

---

## Phase 2: Database & Authentication
**Goal:** Implement user accounts, secure password storage, and JWT session management with refresh token rotation.

| Task | Status | Notes |
|---|---|---|
| SQLAlchemy declarative base & `User` / `RefreshToken` models | Planned | UUID v4 PKs, UTC `TIMESTAMPTZ` |
| Alembic async migration setup & initial migration | Planned | Target: `users` and `refresh_tokens` tables |
| Argon2 password hashing & JWT utilities (`security.py`) | Planned | Access (30m) + Refresh (7d) tokens |
| Auth endpoints (`/register`, `/login`, `/refresh`, `/logout`) | Planned | Under `/api/v1/auth` |
| User endpoints (`/me`, profile update, user search) | Planned | Under `/api/v1/users` |
| Automated unit/integration tests for Auth flows | Planned | Verify validation, hashing, and rotation |

---

## Phase 3: Frontend Foundation (Next.js)
**Goal:** Build the web client interface and connect it to the FastAPI backend.

| Task | Status | Notes |
|---|---|---|
| Next.js project initialization (`apps/web`) | Planned | Matches `FRONTEND_URL=http://localhost:3000` |
| Login & Registration screens | Planned | Form validation + API integration |
| Authenticated Dashboard & User search UI | Planned | Contact discovery & call launch entry |
| Auth state management & token refresh interceptor | Planned | Handles expired access tokens seamlessly |

---

## Phase 4: Real-Time Communication (1-to-1 Calling)
**Goal:** Enable real-time presence, call signaling, and peer-to-peer/relayed audio and video calling.

| Task | Status | Notes |
|---|---|---|
| Redis 7 presence & active WebSocket state manager | Planned | Track `online`, `offline`, and `busy` states |
| WebSocket signaling endpoint (`WS /api/v1/ws`) | Planned | JWT auth + JSON event routing |
| WebRTC 1-to-1 audio/video calling | Planned | Offer/Answer/ICE negotiation |
| Call controls (accept, reject, mute, hold, hangup) | Planned | State sync via signaling |
| Coturn STUN/TURN server setup | Planned | NAT traversal & media relay |
| `call_logs` model, migration, & call history API | Planned | Persistent history in PostgreSQL |

---

## Phase 5: Advanced Features & Telephony
**Goal:** Scale to group conferencing, real-time messaging, recording metadata, and traditional SIP telephony.

| Task | Status | Notes |
|---|---|---|
| LiveKit SFU integration | Planned | Group audio/video conferencing |
| Screen sharing support | Planned | 1-to-1 and group rooms |
| Persistent messaging/chat (`conversations`, `messages`) | Planned | Real-time delivery + DB storage |
| Recording metadata management | Planned | Storage keys & call references |
| Asterisk PBX & SIP extensions/trunking | Planned | Future SIP/RTP telephony integration |

