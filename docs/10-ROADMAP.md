```markdown
# 10 - Development Roadmap

This document tracks the phased development plan for **ConnectX**, distinguishing between completed work, active tasks, and planned features.

> **Status Legend**
> - **Completed**: Implemented and verified locally.
> - **In Progress**: Implemented or configured; pending final verification or polish.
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
| FastAPI app lifespan, CORS, and `/` endpoint | Completed | Running on `http://127.0.0.1:8000` |
| `/health/live` and `/health/ready` verification | Completed | Health endpoints active |
| SSoT Documentation (`README.md`, `docs/01` to `docs/11`) | In Progress | `README.md` and `10-ROADMAP.md` synced; `voip-architecture.md` optional |

---

## Phase 2: Database & Authentication
**Goal:** Implement user accounts, secure password storage, and JWT session management with refresh token rotation.

| Task | Status | Notes |
|---|---|---|
| SQLAlchemy declarative base & `User` / `RefreshToken` models | Completed | UUID v4 PKs, UTC `TIMESTAMPTZ` |
| Alembic async migration setup & initial migration | Completed | Migrations applied for users, calls, and messages |
| Argon2 password hashing & JWT utilities (`security.py`) | Completed | `PyJWT` (`decode_access_token` returning dict with `sub`) |
| Auth endpoints (`/register`, `/login`, `/refresh`, `/logout`) | Completed | Under `/api/v1/auth` with `httpOnly` cookie support |
| User endpoints (`/me`, profile update, user search) | Completed | Under `/api/v1/users` |
| Automated unit/integration tests for Auth flows | Planned | Verify validation, hashing, and rotation |

---

## Phase 3: Frontend Foundation (Next.js)
**Goal:** Build the web client interface and connect it to the FastAPI backend.

| Task | Status | Notes |
|---|---|---|
| Next.js project initialization (`apps/web`) | Completed | Next.js 16 (Turbopack) on `http://localhost:3000` |
| Login & Registration screens | Completed | Form validation + API integration |
| Authenticated Dashboard & User search UI | Completed | Contact discovery (`PeopleSearchList`) & call/chat launch |
| Auth state management & token refresh interceptor | Completed | Integrated with API client (`src/lib/api.ts`) |

---

## Phase 4: Real-Time Communication (1-to-1 Calling & Chat)
**Goal:** Enable real-time presence, call signaling, peer-to-peer audio/video calling, and persistent messaging.

| Task | Status | Notes |
|---|---|---|
| Redis 7 presence & active WebSocket state manager | Completed | `presence_snapshot` + live online tracking |
| WebSocket signaling endpoint (`WS /api/v1/ws`) | In Progress | Working end-to-end; debugging intermittent stale WS / `missed audio` race |
| WebRTC 1-to-1 audio/video calling | Completed | Offer/Answer/ICE negotiation; audio (`32s`) & video (`3m 12s`) verified |
| Call controls (accept, reject, cancel, mute, camera toggle, hangup) | Completed | Via `CallPromptModal` & `ActiveCallOverlay` |
| Screen sharing support | Completed | Integrated in `ActiveCallOverlay` |
| Persistent messaging/chat (`messages`) | Completed | Real-time `chat_message`, `chat_read`, `chat_typing` + DB storage |
| Expandable `ChatDrawer` with merged call/message timeline | Completed | WhatsApp-style chronological `ChatMessage` + `CallHistoryItem` view |
| `calls` model, migration, & call history API | In Progress | Working (`GET /api/v1/calls`); add `Map` deduplication in `useCallHistory.ts` |
| Coturn STUN/TURN server setup | Planned | NAT traversal & media relay for production |

---

## Phase 5: VoIP, Telephony & Advanced Features
**Goal:** Integrate browser-based SIP/Asterisk telephony, automated CDR/recording sync, and group conferencing.

| Task | Status | Notes |
|---|---|---|
| Asterisk PBX Docker setup (`infra/asterisk/`) | In Progress | Configs drafted (`http.conf`, `rtp.conf`, `pjsip.conf`, `extensions.conf`) |
| `MixMonitor` call recording (`.wav`) | In Progress | Dialplan configured in `extensions.conf`; pending live verification |
| Browser SIP Dialer (`SIP.js` / `useSipPhone.ts`) | Planned | Click-to-dial, hold, and call transfer via Asterisk WS (`:8088`) |
| Automated CDR & recording sync to FastAPI/PostgreSQL | Planned | Webhook/sync pipeline (`POST /api/v1/calls/cdr-webhook`) |
| Indian SIP Trunk integration | Planned | Future PSTN calling (Airtel IQ / Tata Tele / Jio) |
| LiveKit SFU integration | Planned | Group audio/video conferencing |

```
 