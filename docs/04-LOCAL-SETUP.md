```markdown
# 04 - Local Setup Guide

This document describes how to set up and run the ConnectX development environment locally on Windows.

> **Status Legend**
> - **Completed**: Verified working in the local environment.
> - **In Progress**: Implemented or configured, pending full end-to-end verification.
> - **Planned**: Not yet implemented.

---

## 1. Prerequisites

Ensure the following tools are installed on your local machine:

- **Operating System:** Windows 10 / 11
- **Shell:** Windows PowerShell 5.1 (or later)
- **Python:** Python 3.13
- **Docker & Docker Compose:** Docker Desktop for Windows
- **Git:** For version control

---

## 2. Project Directory Structure

```text
C:\Users\PC\Desktop\projects\connectx\
├── .env
├── docker-compose.yml
├── README.md
├── docs/
└── apps/
    └── api/
        ├── .venv/
        └── app/
            ├── core/
            │   └── config.py
            ├── db/
            │   └── database.py
            └── main.py

```

---

## 3. Infrastructure Services & Port Allocation

ConnectX uses Docker containers for PostgreSQL and Redis during local development. To prevent port conflicts with a locally installed Windows PostgreSQL 18 instance, ports are allocated as follows:

| Service | Runtime | Container Name | Port | Status |
| --- | --- | --- | --- | --- |
| PostgreSQL 16 | Docker (`postgres:16-alpine`) | `connectx-postgres` | `5432` | Completed |
| PostgreSQL 18 | Windows Service (Non-ConnectX) | — | `5433` | Completed |
| Redis 7 | Docker (`redis:7-alpine`) | `connectx-redis` | `6379` | Completed |

### Docker Volumes

* `connectx_postgres_data`: Persistent storage for PostgreSQL 16 data.
* `connectx_redis_data`: Storage volume for Redis 7.

> **Important:** Do not delete the `connectx_postgres_data` volume during routine troubleshooting, as it contains the project database state.

---

## 4. Environment Configuration

Create or verify the `.env` file in the **project root** (`connectx/.env`):

```env
APP_NAME=ConnectX
APP_ENV=development

DATABASE_URL=postgresql+asyncpg://connectx_user:12345678@127.0.0.1:5432/connectx_db
REDIS_URL=redis://localhost:6379/0

JWT_SECRET_KEY=<replace-with-strong-random-secret>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

FRONTEND_URL=http://localhost:3000

```

> **Security Note:** The database password and secret values shown above are strictly for local development. Always replace them with strong, unique secrets before any staging or production deployment.

---

## 5. Starting Infrastructure Services

Open PowerShell in the project root directory and start PostgreSQL and Redis:

```powershell
cd C:\Users\PC\Desktop\projects\connectx
docker compose up -d

```

To verify that both containers are running:

```powershell
docker ps

```

Expected running containers: `connectx-postgres` (port `5432`) and `connectx-redis` (port `6379`).

---

## 6. Starting the Backend API (FastAPI)

Open a PowerShell window and navigate to the API directory:

```powershell
cd C:\Users\PC\Desktop\projects\connectx\apps\api

```

Activate the Python virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1

```

Start the FastAPI development server with auto-reload:

```powershell
python -m uvicorn app.main:app --reload --port 8000

```

The API will be available at `http://127.0.0.1:8000`.

---

## 7. Verification & Health Checks

Once the backend server is running, verify the following endpoints:

| Endpoint | Purpose | Status |
| --- | --- | --- |
| `GET /` | Root service check | Completed |
| `GET /health/live` | Liveness probe (confirms FastAPI is running) | In Progress |
| `GET /health/ready` | Readiness probe (checks PostgreSQL and Redis connectivity) | In Progress |

### Database Connectivity Verification

Direct connectivity between Python (`SQLAlchemy Async` + `asyncpg`) and Docker PostgreSQL 16 has been verified:

```text
SUCCESS: ('connectx_db', 'connectx_user')

```

*(Any subsequent `ROLLBACK` during a test script is expected transaction cleanup, not an error.)*

---

## 8. Troubleshooting Notes

* **PostgreSQL Port Conflict (`5432`):** If you ever encounter authentication errors connecting to PostgreSQL on port `5432`, verify that the Windows PostgreSQL 18 service is configured to run on port `5433` and not intercepting `5432`. A backup of the original Windows PostgreSQL configuration is stored at:
`C:\Program Files\PostgreSQL\18\data\postgresql.conf.backup`
* **Virtual Environment Not Active:** Ensure `(.venv)` appears in your PowerShell prompt before running `uvicorn` or Python scripts.

---

## 9. Upcoming Local Setup Additions (Planned)

The following services will be documented here as their respective phases begin:

* Next.js Frontend (`apps/web`) local startup (Phase 3)
* Alembic migration commands (Phase 2)
* Coturn STUN/TURN local setup (Phase 4)
* LiveKit SFU & Asterisk/SIP local configuration (Phase 5)

```
