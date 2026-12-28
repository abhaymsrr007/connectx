
```markdown
# 08 - Authentication & Security

This document defines the authentication, session management, and security design for **ConnectX** (`apps/api/`).

> **Status Legend**
> - **Completed**: Implemented and verified.
> - **In Progress**: Actively being developed.
> - **Planned (Phase 2+)**: Target design; not yet implemented.

---

## 1. Authentication Strategy Overview

ConnectX uses a **dual-token JWT architecture** paired with **Argon2 password hashing** and server-side refresh token revocation in **PostgreSQL 16**:

| Component | Technology / Standard | Purpose | Status |
|---|---|---|---|
| Password Hashing | **Argon2** (`argon2-cffi` / `pwdlib`) | Memory-hard hashing for user passwords | Planned (Phase 2) |
| Access Token | **JWT (`HS256`)** | Short-lived stateless token for API requests (30 min) | Planned (Phase 2) |
| Refresh Token | **Opaque / JWT + SHA-256 Hash in DB** | Long-lived token (7 days) for renewing access tokens | Planned (Phase 2) |
| Session Revocation | PostgreSQL `refresh_tokens` table | Enables logout, multi-device tracking, and rotation | Planned (Phase 2) |

---

## 2. Password Hashing (Argon2)

- Passwords are **never** stored in plaintext or encrypted reversible formats.
- ConnectX uses **Argon2id** (recommended by OWASP for password storage) because it is resistant to both GPU brute-force attacks and side-channel attacks.
- Automatic per-user random salt generation is handled by the hashing library and embedded in the stored hash string (`users.password_hash`).

### Verification Flow
1. User submits plaintext password during `/api/v1/auth/login`.
2. Backend fetches `user.password_hash` from PostgreSQL by lowercase email.
3. Argon2 verifies the plaintext password against the stored hash.
4. Generic error message (`401 Unauthorized: Invalid email or password`) is returned on failure to prevent user enumeration.

---

## 3. Token Architecture (Access vs. Refresh)

| Property | Access Token | Refresh Token |
|---|---|---|
| **Format** | Signed JWT (`HS256`) | Signed JWT / cryptographically random string |
| **Default Lifetime** | `30 minutes` (`ACCESS_TOKEN_EXPIRE_MINUTES=30`) | `7 days` (configurable via `.env`) |
| **Stored in Database?** | No (stateless verification) | **Yes** (only the **SHA-256 hash** is stored) |
| **Sent on Every Request?** | Yes (`Authorization: Bearer <token>`) | No (only sent to `/refresh` and `/logout`) |
| **Client Storage (Phase 3)** | In-memory / short-lived storage | `HttpOnly`, `Secure`, `SameSite=Lax` cookie (preferred for production) |

### JWT Access Token Claims (Payload)
```json
{
  "sub": "550e8400-e29b-41d4-a716-446655440000",
  "type": "access",
  "iat": 1766676000,
  "exp": 1766677800
}

```

* `sub`: User's UUID (`users.id`).
* `type`: Token type (`"access"` or `"refresh"`) to prevent a refresh token from being used as an access token.
* `iat`: Issued-at UTC timestamp.
* `exp`: Expiration UTC timestamp.

---

## 4. End-to-End Authentication Flows

### 4.1 Login Flow

```mermaid
sequenceDiagram
    participant Client as Next.js Client
    participant API as FastAPI Auth
    participant DB as PostgreSQL 16

    Client->>API: POST /api/v1/auth/login (email, password)
    API->>DB: Fetch user by email
    DB-->>API: User record (with password_hash)
    API->>API: Verify password (Argon2)
    API->>API: Generate Access Token (JWT) + Refresh Token
    API->>DB: Store SHA-256 hash of Refresh Token
    DB-->>API: Saved
    API-->>Client: 200 OK (access_token, refresh_token)

```

### 4.2 Refresh Token Rotation Flow

To limit the impact of a leaked refresh token, ConnectX uses **refresh token rotation**:

1. Client sends `POST /api/v1/auth/refresh` with the current refresh token.
2. Backend hashes the incoming token (`SHA-256`) and looks it up in `refresh_tokens`.
3. Backend verifies:
* Token exists in DB.
* `is_revoked == FALSE`.
* `expires_at > NOW()`.


4. Backend marks the old token as `is_revoked = TRUE`.
5. Backend issues a **new** Access Token and a **new** Refresh Token (storing the new hash in `refresh_tokens`).

### 4.3 Logout Flow

1. Client calls `POST /api/v1/auth/logout` with its refresh token.
2. Backend marks the corresponding row in `refresh_tokens` as `is_revoked = TRUE`.
3. Client discards the in-memory Access Token.

---

## 5. WebSocket Authentication (Phase 4 – Planned)

Browser WebSocket APIs do not support custom `Authorization` headers during the initial handshake. For ConnectX's signaling endpoint (`WS /api/v1/ws`), authentication will follow one of these approaches:

* Pass a valid short-lived JWT Access Token via a **query parameter** (`?token=<access_token>`) or subprotocol during the handshake, **or**
* Authenticate using an `HttpOnly` cookie / short-lived one-time ticket issued by FastAPI and verified in **Redis 7**.

If the token is invalid or expired, the server immediately closes the WebSocket connection with policy violation code `1008`.

---

## 6. Security Checklist & Rules

* **Secret Management:** `JWT_SECRET_KEY` must be a strong cryptographically random string stored strictly in `.env` (never committed to Git).
* **No Sensitive Logs:** Never log plaintext passwords, JWT tokens, or refresh tokens in application logs.
* **Input Normalization:** Always trim and lowercase `email` before registration and lookup.
* **Production Hardening (Planned):** Enforce HTTPS/WSS, enable `Secure` cookies, add rate limiting on `/login` and `/register`, and consider migrating from `HS256` to asymmetric `RS256`/`EdDSA` if multiple microservices verify tokens independently.

