```markdown
# 11 - Development Log

This document maintains a chronological record of major milestones, architectural decisions, troubleshooting outcomes, and documentation updates for **ConnectX**.

> **Workflow:** Understand → Document → Implement → Test → Update

---

## Log Entry Format

Each entry should capture:
- **Date & Phase**
- **Summary of Progress**
- **Decisions / Fixes Made**
- **Verification Status**
- **Next Action**

---

## 2026-12-25 — Complete Initial SSoT Documentation Set
**Phase:** Phase 1 – Backend Foundation (Documentation)

### Completed
- Finalized and drafted the remaining Single Source of Truth (SSoT) documentation files:
  - `docs/04-LOCAL-SETUP.md` (Windows environment, Docker ports, startup & health checks)
  - `docs/05-DATABASE-DESIGN.md` (PostgreSQL 16 schema, `users`, `refresh_tokens`, planned tables, ER diagram)
  - `docs/06-BACKEND-STRUCTURE.md` (FastAPI layered architecture & folder layout)
  - `docs/07-API-DOCUMENTATION.md` (REST API contract for Health, Auth, Users, and future endpoints)
  - `docs/08-AUTHENTICATION.md` (Argon2 hashing, JWT access/refresh token rotation, security rules)
  - `docs/09-WEBRTC-SIGNALING.md` (WebSocket signaling protocol, Redis state model, 1-to-1 call flow)
  - `docs/10-ROADMAP.md` (Phases 1–5 roadmap with explicit statuses)
  - `docs/11-DEVELOPMENT-LOG.md` (this log)

### Next Action
- Verify `GET /health/live` and `GET /health/ready` against running Docker services (`connectx-postgres` and `connectx-redis`).
- Transition to **Phase 2 – Database & Authentication** implementation (`User` & `RefreshToken` models + Alembic migrations).

---

## Previous Milestones (Context Handoff Summary)

### Architecture & Real-Time Concepts Understanding
**Phase:** Pre-Implementation / Design
- **Selected Tech Stack:** Next.js (Frontend), FastAPI (Backend), PostgreSQL 16 (Persistent DB), SQLAlchemy Async + `asyncpg`, Alembic, Redis 7 (Presence/Ephemeral state), WebSocket (Signaling), WebRTC (Media), Coturn (STUN/TURN), LiveKit SFU (Group conferencing), Asterisk (Future SIP/PBX).
- **Core Concepts Reviewed:** Frontend/Backend separation, PostgreSQL vs. Redis, WebSocket signaling vs. WebRTC media transport, Private/Public IP, NAT, STUN, TURN, Coturn, Mesh vs. SFU, LiveKit, and Asterisk/SIP/RTP basics.
- **Documentation Started:** Drafted `README.md`, `docs/01-PROJECT-OVERVIEW.md`, `docs/02-SYSTEM-ARCHITECTURE.md`, and `docs/03-TECH-STACK.md`.

### PostgreSQL Connectivity Fix & Verification
**Phase:** Phase 1 – Backend Foundation
- **Issue Diagnosed:** Local Windows PostgreSQL 18 service and Docker PostgreSQL 16 (`connectx-postgres`) were both competing for port `5432`.
- **Resolution:** Moved Windows PostgreSQL 18 to port `5433` (backup saved at `C:\Program Files\PostgreSQL\18\data\postgresql.conf.backup`).
- **Final Port Allocation:**
  - Docker PostgreSQL 16 (`connectx-postgres`): `5432`
  - Windows PostgreSQL 18 (non-ConnectX): `5433`
  - Docker Redis 7 (`connectx-redis`): `6379`
- **Verification Output:** Python SQLAlchemy Async (`asyncpg`) successfully connected to Docker PostgreSQL 16:
  ```text
  SUCCESS: ('connectx_db', 'connectx_user')

```

*(Subsequent `ROLLBACK` was normal transaction cleanup.)*

* **Note:** Do not delete `connectx_postgres_data` Docker volume during routine troubleshooting.
