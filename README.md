# ConnectX

**A Modern Real-Time Communication Platform**

ConnectX is a real-time communication platform designed to provide internet-based audio and video calling, messaging, conferencing, and integration with traditional telephony systems.

The platform combines WebRTC, SIP, and PBX technologies to deliver a unified communication experience.

## Vision

To build a scalable, secure, and reliable communication platform that connects modern internet-based communication with traditional telephony infrastructure.

## Core Features

### Planned Platform Capabilities

- User registration and authentication
- One-to-one audio and video calling
- Real-time call signaling
- Incoming and outgoing call management
- Mute, hold, and disconnect controls
- Group audio/video conferencing
- Screen sharing
- Real-time messaging
- Call history and activity tracking
- SIP extension management
- Asterisk PBX integration
- SIP trunk integration

> Features are planned capabilities and should not be considered implemented until verified.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Backend | Python, FastAPI |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy |
| Database Driver | asyncpg |
| Migrations | Alembic |
| Cache / Messaging | Redis 7 |
| Real-time Media | WebRTC |
| NAT Traversal | Coturn |
| Group Conferencing | LiveKit |
| Telephony Integration | Asterisk |
| Containerization | Docker |

## Project Structure

```text
connectx/
├── apps/
│   ├── api/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   ├── db/
│   │   │   ├── api/
│   │   │   ├── models/
│   │   │   ├── schemas/
│   │   │   ├── services/
│   │   │   └── websocket/
│   │   ├── tests/
│   │   └── requirements.txt
│   │
│   └── web/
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

- Windows 10/11
- Python 3.13
- Docker Desktop
- Node.js (for frontend development)
- Git

### Infrastructure Services

| Service | Port |
|---|---:|
| PostgreSQL (Docker) | 5432 |
| Redis | 6379 |
| FastAPI | 8000 |
| Next.js | 3000 |
| Windows PostgreSQL (separate instance) | 5433 |

### Start Infrastructure

From the project root:

```powershell
docker compose up -d
```

Verify containers:

```powershell
docker compose ps
```

### Start Backend

```powershell
cd apps/api
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --port 8000
```

### API Documentation

Once the backend is running:

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- Health Check: http://127.0.0.1:8000/health/ready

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

**Current Phase:** Infrastructure Setup and Backend Foundation

Completed and verified:
- Docker-based PostgreSQL and Redis services.
- FastAPI backend foundation.
- SQLAlchemy asynchronous database connectivity.
- PostgreSQL authentication and connection verification.
- Local development environment configuration.

Pending implementation:
- Authentication and user management.
- Database models and migrations.
- WebSocket signaling.
- WebRTC calling.
- Group conferencing.
- SIP/PBX integration.

See [Development Roadmap](docs/10-ROADMAP.md) for planned milestones.

---

**Project:** ConnectX  
**Status:** Under Active Development  
**Documentation:** Living Documentation