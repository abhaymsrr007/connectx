
---

```markdown
# 05 - Database Design

This document defines the relational database schema design for **ConnectX** using **PostgreSQL 16**, **SQLAlchemy Async**, and **Alembic** migrations.

> **Status Legend**
> - **Completed**: Implemented and migrated in the database.
> - **In Progress**: Actively being developed.
> - **Planned (Phase X)**: Designed here as the target schema; not yet migrated.

---

## 1. Design Principles

- **Primary Keys:** Use **UUID v4** (`uuid.UUID`) for all primary keys to avoid sequential ID enumeration and to simplify future distributed scaling.
- **Timestamps:** Store all timestamps in **UTC** using `TIMESTAMPTZ` (`DateTime(timezone=True)`). Every table includes `created_at` and (where mutable) `updated_at`.
- **Naming Conventions:** Use `snake_case` for all table and column names, with plural table names (`users`, `refresh_tokens`, `call_logs`).
- **Soft Deletes / Status Flags:** Prefer `is_active` flags or status enums over hard deletes for users and call records to preserve auditability and call history.
- **Separation of Concerns:** Permanent records live in PostgreSQL. Ephemeral data (online presence, active WebSocket mappings, temporary SDP/ICE state) is stored in **Redis 7**.

---

## 2. Schema Roadmap by Phase

| Table | Purpose | Phase | Status |
|---|---|---|---|
| `users` | User accounts, credentials, and profile data | Phase 2 | Planned |
| `refresh_tokens` | Active refresh tokens and session revocation | Phase 2 | Planned |
| `call_logs` | One-to-one and group call history metadata | Phase 4 | Planned |
| `conversations` | Direct and group chat threads | Phase 5 | Planned |
| `conversation_members` | Participants in a conversation | Phase 5 | Planned |
| `messages` | Persistent chat messages | Phase 5 | Planned |
| `recordings` | Metadata and storage keys for call recordings | Phase 5 | Planned |
| `sip_extensions` | SIP/Asterisk extension mappings for telephony | Phase 5 | Planned |

---

## 3. Core Tables (Phase 2: Authentication & Users)

### 3.1 `users`
Stores permanent user account information and authentication credentials.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Unique user identifier (UUID v4) |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL`, Indexed | User login email (stored lowercase) |
| `username` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL`, Indexed | Unique display handle for calling/search |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | User's display name |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Argon2 password hash (never store plaintext) |
| `avatar_url` | `VARCHAR(500)` | `NULLABLE` | Optional profile picture URL |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Whether the account is enabled |
| `is_verified` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | Email verification status |
| `last_seen_at` | `TIMESTAMPTZ` | `NULLABLE` | Last recorded active timestamp |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Account creation time (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Last profile update time (UTC) |

**Indexes:**
- Unique index on `email`
- Unique index on `username`

---

### 3.2 `refresh_tokens`
Supports secure **JWT access + refresh token** rotation and multi-device logout/revocation. Only a cryptographic hash of the refresh token is stored in the database.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Unique token record identifier |
| `user_id` | `UUID` | `FOREIGN KEY (users.id) ON DELETE CASCADE`, Indexed | Owner of the session |
| `token_hash` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL`, Indexed | SHA-256 hash of the issued refresh token |
| `device_info` | `VARCHAR(255)` | `NULLABLE` | Optional browser/device label |
| `is_revoked` | `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE` | `TRUE` after logout or token rotation |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL`, Indexed | Expiration timestamp (UTC) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Token issuance time (UTC) |

**Relationships:**
- One `user` can have many `refresh_tokens` (one per active device/session).

---

## 4. Planned Future Tables (High-Level Design)

These tables will be refined and migrated during Phases 4 and 5:

### 4.1 `call_logs` (Phase 4)
Stores historical records of 1-to-1 and group calls.
- `id` (`UUID`, PK)
- `caller_id` (`UUID`, FK -> `users.id`)
- `callee_id` (`UUID`, FK -> `users.id`, nullable for group calls)
- `call_type` (`ENUM`: `audio`, `video`, `group`)
- `status` (`ENUM`: `ringing`, `accepted`, `rejected`, `missed`, `ended`, `failed`)
- `started_at`, `answered_at`, `ended_at` (`TIMESTAMPTZ`)
- `duration_seconds` (`INTEGER`, nullable)

### 4.2 Messaging Tables (Phase 5)
- **`conversations`**: `id`, `type` (`direct` / `group`), `title`, `created_at`
- **`conversation_members`**: `conversation_id`, `user_id`, `role`, `joined_at`
- **`messages`**: `id`, `conversation_id`, `sender_id`, `content`, `message_type`, `created_at`

### 4.3 `recordings` (Phase 5)
- `id`, `call_id` (FK -> `call_logs.id`), `storage_key`, `format`, `duration_seconds`, `file_size_bytes`, `created_at`

### 4.4 `sip_extensions` (Phase 5)
- `id`, `user_id` (FK -> `users.id`), `extension_number`, `sip_username`, `is_enabled`, `created_at`

---

## 5. Entity-Relationship Overview (Phase 2)

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "has sessions"

    USERS {
        uuid id PK
        string email UK
        string username UK
        string full_name
        string password_hash
        boolean is_active
        timestamptz created_at
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        boolean is_revoked
        timestamptz expires_at
        timestamptz created_at
    }

```

---

## 6. Migration Strategy (Alembic)

1. Define/update SQLAlchemy ORM models under `apps/api/app/models/`.
2. Register all models in the Alembic target metadata (`alembic/env.py`).
3. Generate migration scripts with:
```powershell
alembic revision --autogenerate -m "create users and refresh_tokens"

```


4. Review the generated migration file manually before applying.
5. Apply migrations to Docker PostgreSQL:
```powershell
alembic upgrade head

```
