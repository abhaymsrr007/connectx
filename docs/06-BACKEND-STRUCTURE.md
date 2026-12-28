```markdown
# 06 - Backend Structure (FastAPI)

This document defines the directory layout, architectural layering, and module responsibilities for the **ConnectX** backend located at `apps/api/`.

> **Status Legend**
> - **Completed**: File exists and verified.
> - **In Progress**: File exists, pending full verification.
> - **Planned**: Target structure for upcoming phases; not yet created.

---

## 1. Architectural Pattern (Layered Design)

To keep the codebase modular and testable as ConnectX grows, the backend follows a clean separation of concerns:

```text
HTTP / WebSocket Request
        │
        ▼
  [ API Layer ]         → Routes, request validation (Pydantic), status codes
        │
        ▼
  [ Service Layer ]     → Business logic, auth workflows, call coordination
        │
        ▼
  [ Data / Infra Layer ] → SQLAlchemy ORM models, Redis client, external services

```

* **Routers (`api/v1/`)** should remain thin—no raw SQL queries or complex business logic.
* **Services (`services/`)** contain the core application logic and coordinate PostgreSQL and Redis operations.
* **Schemas (`schemas/`)** handle input validation and response serialization via Pydantic.
* **Models (`models/`)** represent PostgreSQL tables via SQLAlchemy Async ORM.

---

## 2. Target Directory Layout

```text
apps/api/
├── .venv/                         # Python 3.13 virtual environment (Completed)
├── alembic/                       # Database migrations directory (Planned - Phase 2)
│   ├── versions/                  # Auto-generated migration scripts
│   └── env.py                     # Async Alembic configuration
├── alembic.ini                    # Alembic config file (Planned - Phase 2)
├── requirements.txt               # Python dependencies (In Progress)
└── app/
    ├── __init__.py
    ├── main.py                    # FastAPI app entry, lifespan, CORS, health routes (In Progress)
    ├── core/
    │   ├── config.py              # Environment settings loader from root .env (Completed)
    │   ├── security.py            # Argon2 hashing & JWT encode/decode helpers (Planned - Phase 2)
    │   └── exceptions.py          # Custom API exceptions & error handlers (Planned)
    ├── db/
    │   ├── database.py            # Async SQLAlchemy engine & session factory (Completed)
    │   ├── base.py                # Declarative Base for ORM models (Planned - Phase 2)
    │   └── redis.py               # Redis 7 async client & helper utilities (In Progress)
    ├── models/                    # SQLAlchemy ORM models (Planned - Phase 2+)
    │   ├── __init__.py
    │   ├── user.py                # User table model
    │   ├── refresh_token.py       # RefreshToken table model
    │   └── call_log.py            # Call history model (Phase 4)
    ├── schemas/                   # Pydantic request/response schemas (Planned - Phase 2+)
    │   ├── auth.py                # Login, Register, Token schemas
    │   └── user.py                # User profile schemas
    ├── api/
    │   ├── deps.py                # FastAPI dependencies (get_db, get_current_user) (Planned)
    │   └── v1/
    │       ├── router.py          # Aggregates all v1 routers (Planned)
    │       ├── auth.py            # Auth endpoints (/register, /login, /refresh, /logout)
    │       ├── users.py           # User profile & search endpoints
    │       └── ws.py              # WebSocket signaling endpoint (Phase 4)
    └── services/                  # Business logic layer (Planned - Phase 2+)
        ├── auth_service.py        # Registration, authentication, token rotation
        ├── user_service.py        # User lookup and profile management
        └── signaling_service.py   # Presence & WebRTC signaling coordinator (Phase 4)

```

---

## 3. Module Responsibilities

| Module / Path | Responsibility | Status |
| --- | --- | --- |
| `app/main.py` | Initializes FastAPI app, manages startup/shutdown lifespan (DB & Redis), configures CORS, and exposes `/`, `/health/live`, and `/health/ready`. | In Progress |
| `app/core/config.py` | Loads environment variables from the project root `.env` (`PROJECT_ROOT = Path(__file__).resolve().parents[4]`) into typed settings. | Completed |
| `app/core/security.py` | Handles Argon2 password hashing/verification, SHA-256 refresh token hashing, and JWT creation/validation. | Planned |
| `app/db/database.py` | Configures SQLAlchemy `create_async_engine` with `asyncpg`, `pool_pre_ping=True`, and dev SQL logging. | Completed |
| `app/db/redis.py` | Manages async Redis 7 connection pool for presence tracking, active WebSocket references, and temporary call state. | In Progress |
| `app/models/` | Holds SQLAlchemy ORM table definitions mapped to PostgreSQL 16. | Planned |
| `app/schemas/` | Defines strict Pydantic v2 models for API inputs and outputs (preventing exposure of fields like `password_hash`). | Planned |
| `app/api/deps.py` | Provides reusable FastAPI `Depends()` helpers such as async database session injection and authenticated user extraction. | Planned |
| `app/api/v1/` | Versioned REST and WebSocket route definitions. | Planned |
| `app/services/` | Encapsulates core business rules so logic remains independent of HTTP/WebSocket transport details. | Planned |

---

## 4. API Versioning Strategy

All application endpoints (excluding root and health checks) will be prefixed with `/api/v1/`:

* Health probes: `/`, `/health/live`, `/health/ready`
* Authentication: `/api/v1/auth/...`
* Users: `/api/v1/users/...`
* WebSocket signaling (Phase 4): `/ws` or `/api/v1/ws`

---

## 5. Conventions

* Use **`async def`** consistently for route handlers, service methods, and database/Redis operations.
* Never return ORM model instances directly from endpoints; always serialize through Pydantic response schemas.
* Keep secrets, database URLs, and JWT configuration strictly in `.env` and accessed through `app/core/config.py`.

