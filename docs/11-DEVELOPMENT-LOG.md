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

## 2026-12-28 — Phase 2 Completed: Database, Authentication & HttpOnly Cookies
**Phase:** Phase 2 – Database & Authentication

### Completed
- **Database Models & Alembic Migrations:**
  - Created SQLAlchemy async models: `User` (`users`) and `RefreshToken` (`refresh_tokens`) with UUID v4 primary keys and timezone-aware UTC timestamps.
  - Exported both models in `app/models/__init__.py` and configured `alembic/env.py` for async migrations using `settings.DATABASE_URL`.
  - Generated and applied initial migration `8b6e88316294_create_users_and_refresh_tokens.py` on Docker PostgreSQL 16 (`connectx_db`).
  - Indexes created: `ix_users_email`, `ix_users_username`, `ix_refresh_tokens_expires_at`, `ix_refresh_tokens_token_hash`, `ix_refresh_tokens_user_id`.
- **Security & Service Layer:**
  - Implemented `app/core/security.py` using **Argon2id** (`argon2-cffi`) for password hashing, **SHA-256** for refresh token hashing, and **PyJWT** for short-lived access tokens (`30 min`) + opaque refresh tokens (`7 days`).
  - Created Pydantic schemas in `app/schemas/auth.py` and `app/schemas/user.py` (using `ConfigDict(from_attributes=True)` for ORM serialization).
  - Implemented `app/services/auth_service.py` covering registration, login, refresh token rotation (revoke old → issue new pair), and logout.
- **API Routing & Protected Endpoints:**
  - Added central API router at `app/api/v1/router.py` mounted under `/api/v1` in `app/main.py`.
  - Implemented Auth endpoints (`app/api/v1/auth.py`): `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`.
  - Implemented User endpoints (`app/api/v1/users.py`): `GET /users/me`, `PATCH /users/me`, `GET /users/search`.
  - Implemented `get_db` and `get_current_user` dependencies in `app/api/deps.py`.

### Decisions / Fixes Made
- **Switched to `HttpOnly` Cookie Authentication:** Updated `/login`, `/refresh`, and `/logout` to set/clear `access_token` (`path="/"`) and `refresh_token` (`path="/api/v1/auth"`) as `HttpOnly`, `SameSite=Lax` cookies (`secure=True` in production). Updated `get_current_user` to read the `access_token` cookie first, with `Authorization: Bearer` header fallback for tooling/Swagger convenience.
- **CORS Configuration:** Confirmed `allow_credentials=True` with explicit origin `http://localhost:3000` in `app/main.py` for Next.js cookie transport.
- **Cleanup & Environment Fixes:**
  - Removed duplicate `Base` and `get_db` definitions from `app/db/database.py` (kept `Base` in `app/db/base.py` and `get_db` in `app/api/deps.py`).
  - Configured VS Code Python interpreter to `apps/api/.venv/Scripts/python.exe` to resolve Pylance `reportMissingImports` warnings.
  - Installed missing `email-validator` (`pydantic[email]`) required by Pydantic `EmailStr`.
  - Created missing `app/models/refresh_token.py` to resolve Alembic `ModuleNotFoundError`.

### Verification Status
- **Alembic Upgrade:** `alembic upgrade head` succeeded cleanly against Docker PostgreSQL 16 (`connectx_db`).
- **Auth Endpoints (Swagger UI):** `POST /register`, `POST /login`, `POST /refresh`, and `POST /logout` tested and working.
- **Protected Endpoints (`HttpOnly` Cookies):** `GET /api/v1/users/me` verified working (`200 OK`) via `HttpOnly` cookies after resolving the initial `401 Unauthorized` issue.

### Next Action
- Run `pip freeze > requirements.txt` inside `apps/api/.venv` to persist `argon2-cffi`, `pyjwt`, and `email-validator`.
- Update `docs/10-ROADMAP.md` to mark **Phase 2** as completed.
- Begin **Phase 3 – Frontend (Next.js)**: scaffold `apps/web`, configure `.env.local`, build API client with `credentials: "include"` + auto-refresh retry, and implement `/login`, `/register`, and `/dashboard`.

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