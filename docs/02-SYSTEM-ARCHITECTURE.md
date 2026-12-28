# ConnectX – System Architecture

**Document Version:** 1.0  
**Project:** ConnectX  
**Status:** Proposed Architecture  
**Last Updated:** December 2026

---

## 1. Introduction

This document describes the high-level system architecture of ConnectX.

ConnectX follows a modular architecture that separates frontend presentation, backend business logic, real-time signaling, media transport, persistent storage, and telephony integration.

The architecture is designed to support both modern WebRTC-based communication and traditional SIP-based telephony.

This document describes the intended architecture. Components will be marked as implemented only after development and verification.

## 2. Architecture Goals

The architecture aims to achieve:

- Separation of business logic and media transport.
- Low-latency real-time communication.
- Secure user authentication and communication.
- Reliable call lifecycle management.
- Support for one-to-one and group communication.
- Integration with traditional SIP/PBX systems.
- Horizontal scalability.
- Maintainable and modular application code.

## 3. High-Level Architecture

```mermaid
flowchart TB
    Client["Next.js Web Client"]

    API["FastAPI Backend"]
    WS["WebSocket Signaling"]

    DB[("PostgreSQL")]
    Redis[("Redis")]

    WebRTC["WebRTC Media"]
    TURN["Coturn STUN/TURN"]
    SFU["LiveKit SFU"]

    SIP["Asterisk PBX"]
    Trunk["SIP Trunk / PSTN"]

    Client -->|HTTPS| API
    Client <-->|WebSocket| WS

    API --> DB
    API --> Redis
    WS --> Redis

    Client <-->|Peer-to-Peer Media| WebRTC
    Client <-->|NAT Traversal| TURN

    Client <-->|Group Media| SFU

    API -->|Call Control / Integration| SIP
    SIP <-->|SIP| Trunk
```

## 4. System Components

### 4.1 Frontend – Next.js

The frontend is responsible for user interaction and browser-based communication features.

Responsibilities:

- User registration and login.
- User dashboard.
- Contact and user management.
- Incoming and outgoing call interfaces.
- Audio and video device management.
- WebRTC connection management.
- Call controls.
- Messaging interface.
- Conference interface.
- Screen-sharing interface.

The frontend communicates with FastAPI using HTTP APIs and WebSockets.

WebRTC media streams are handled directly by the browser.

### 4.2 Backend – FastAPI

FastAPI is the central application backend.

Responsibilities:

- Authentication and authorization.
- User and profile management.
- Device and session management.
- Call creation and termination.
- Call participant management.
- Call history.
- Signaling coordination.
- Presence management.
- Conference session management.
- SIP/PBX integration.
- API validation and business rules.

**Important:** FastAPI will not directly transport audio or video streams.

### 4.3 Database – PostgreSQL

PostgreSQL stores persistent application data.

Planned entities include:

- Users
- User profiles
- Devices
- Contacts
- Calls
- Call participants
- Call events
- Conversations
- Messages
- Conference rooms
- SIP accounts
- SIP extensions

SQLAlchemy is used for database access, and Alembic is planned for schema migrations.

### 4.4 Redis

Redis provides fast, temporary, and distributed data storage.

Responsibilities:

- User online/offline presence.
- Active WebSocket connection tracking.
- Temporary signaling state.
- Distributed event coordination.
- Pub/Sub messaging where appropriate.
- Short-lived session information.

Persistent business records will remain in PostgreSQL.

### 4.5 WebSocket Signaling

WebSocket provides bidirectional communication between the frontend and backend.

Responsibilities:

- Call invitations.
- Incoming call notifications.
- Call acceptance and rejection.
- WebRTC offer exchange.
- WebRTC answer exchange.
- ICE candidate exchange.
- Call termination events.
- Participant status updates.

WebSocket carries signaling messages, not the actual audio/video media.

### 4.6 WebRTC

WebRTC provides real-time audio and video communication.

It handles:

- Microphone access.
- Camera access.
- Audio/video encoding and decoding.
- Peer connection establishment.
- Media transmission.
- Network connectivity negotiation.

For one-to-one calls, the initial design will use peer-to-peer communication where possible.

When direct connectivity is unavailable, TURN relay through Coturn will be used.

### 4.7 Coturn

Coturn provides STUN and TURN services.

STUN helps WebRTC discover network connectivity information.

TURN relays media traffic when direct peer-to-peer connectivity is not possible.

TURN is especially important for users behind restrictive NATs and firewalls.

### 4.8 LiveKit

LiveKit provides SFU-based group audio/video conferencing.

Responsibilities:

- Conference room management.
- Participant connections.
- Audio/video track publishing.
- Track subscription.
- Participant state management.
- Scalable group media distribution.

Group calls will use an SFU architecture rather than a full peer-to-peer mesh.

### 4.9 Asterisk

Asterisk provides traditional telephony and PBX functionality.

Planned responsibilities:

- SIP registration and extensions.
- Internal SIP calling.
- SIP trunk integration.
- Call routing.
- Telephony event handling.
- PSTN connectivity through supported providers.

Asterisk integration will be introduced after the core WebRTC functionality.

## 5. Communication Protocols

| Communication | Protocol |
|---|---|
| Frontend to Backend API | HTTPS |
| Frontend to Signaling | WebSocket over TLS |
| Browser Media | WebRTC |
| NAT Traversal | STUN / TURN |
| Group Media | WebRTC through LiveKit SFU |
| Database | PostgreSQL protocol |
| Cache / Events | Redis protocol |
| Telephony | SIP |
| Telephony Media | RTP / SRTP where configured |

## 6. One-to-One Audio/Video Call Flow

The following sequence describes the intended one-to-one call establishment process.

```mermaid
sequenceDiagram
    participant A as Caller
    participant API as FastAPI
    participant B as Receiver
    participant DB as PostgreSQL
    participant R as Redis

    A->>API: Request call
    API->>DB: Create call record
    API->>R: Publish call invitation
    API-->>B: Incoming call notification
    B->>API: Accept call
    API->>DB: Update call status
    API-->>A: Call accepted

    A->>API: WebRTC Offer
    API-->>B: Forward Offer
    B->>API: WebRTC Answer
    API-->>A: Forward Answer

    A->>API: ICE Candidates
    API-->>B: Forward Candidates
    B->>API: ICE Candidates
    API-->>A: Forward Candidates

    Note over A,B: WebRTC media connection established
    A<<->>B: Audio / Video Media

    A->>API: End call
    API->>DB: Save call termination
    API-->>B: Call ended notification
```

### Call lifecycle

1. Caller initiates a call.
2. Backend creates a call record.
3. Receiver receives an incoming call notification.
4. Receiver accepts or rejects the call.
5. WebRTC offer and answer are exchanged through signaling.
6. ICE candidates are exchanged.
7. WebRTC establishes the media connection.
8. Audio/video communication begins.
9. Call termination is recorded.

The call lifecycle must handle timeouts, disconnections, rejected calls, and failed connections.

## 7. Group Conference Architecture

Group conferencing will use an SFU architecture.

```mermaid
flowchart TB
    A["Participant A"]
    B["Participant B"]
    C["Participant C"]
    D["Participant D"]

    SFU["LiveKit SFU"]

    A <-->|WebRTC| SFU
    B <-->|WebRTC| SFU
    C <-->|WebRTC| SFU
    D <-->|WebRTC| SFU
```

Each participant establishes a media connection with the SFU.

The SFU receives media tracks and forwards selected tracks to other participants.

This avoids the high connection overhead of a full mesh architecture as the number of participants grows.

FastAPI will manage application-level authorization and conference business rules.

LiveKit will manage real-time conference media sessions.

## 8. SIP / Asterisk Integration

The planned telephony architecture:

```mermaid
flowchart LR
    Web["ConnectX Web Client"]
    API["FastAPI"]
    PBX["Asterisk PBX"]
    SIP["SIP Provider"]
    PSTN["Traditional Phone Network"]

    Web <-->|WebRTC / SIP Client| PBX
    API <-->|Control Integration| PBX
    PBX <-->|SIP / RTP| SIP
    SIP <-->|Telephony| PSTN
```

Asterisk will provide integration between ConnectX and traditional telephony infrastructure.

The exact integration approach, including browser SIP connectivity, call control, and media handling, will be finalized during the telephony implementation phase.

## 9. Security Architecture

Security is a core requirement.

Planned security controls:

- HTTPS for API communication.
- Secure WebSocket connections.
- JWT-based authentication.
- Password hashing using Argon2.
- Authorization checks for protected resources.
- Secure handling of refresh tokens.
- Validation of WebSocket connections.
- Authorization before joining conference rooms.
- Secure TURN credentials.
- Protection against unauthorized call participation.
- Rate limiting for sensitive endpoints.

Media encryption will rely on WebRTC's mandatory transport encryption. SIP-side encryption will be configured according to the selected telephony integration.

## 10. Scalability Strategy

The architecture supports future scaling through:

- Stateless FastAPI application instances where possible.
- Redis-based distributed coordination.
- PostgreSQL connection pooling.
- Multiple WebSocket backend instances.
- Shared signaling infrastructure.
- LiveKit SFU deployment scaling.
- Dedicated Asterisk infrastructure.
- Reverse proxy and load balancing.

Scaling decisions will be based on actual usage, latency, and infrastructure requirements.

## 11. Deployment Architecture

The local development environment currently uses Docker for PostgreSQL and Redis.

The intended production deployment may include:

- Reverse proxy using Nginx.
- FastAPI application services.
- Next.js frontend.
- PostgreSQL database.
- Redis service.
- Coturn server.
- LiveKit SFU infrastructure.
- Asterisk PBX.

Production deployment topology, monitoring, backup strategy, and high availability will be documented separately.

## 12. Architecture Decisions

| Decision | Selected Approach | Reason |
|---|---|---|
| Backend framework | FastAPI | Async Python backend |
| Primary database | PostgreSQL | Reliable relational storage |
| ORM | SQLAlchemy | Structured database access |
| Cache | Redis | Fast distributed state |
| One-to-one media | WebRTC P2P | Direct media where possible |
| NAT traversal | Coturn | Connectivity across restrictive networks |
| Group conferencing | LiveKit SFU | Better scalability than mesh |
| Telephony | Asterisk | SIP/PBX integration |
| Frontend | Next.js | Modern web application |

## 13. Current Implementation Status

### Verified

- Docker PostgreSQL 16 running.
- PostgreSQL database connection from Python verified.
- SQLAlchemy asynchronous connectivity verified.
- Redis Docker service running.
- FastAPI application foundation created.
- Local development port conflict resolved.

### Planned / Not Yet Verified

- Authentication module.
- Application database models.
- Alembic migrations.
- WebSocket signaling implementation.
- WebRTC one-to-one calls.
- Coturn integration.
- LiveKit conferencing.
- Asterisk SIP integration.

## 14. Future Architecture Documentation

The following documents will provide additional technical details:

- Database Design.
- Backend Module Architecture.
- API Specification.
- Authentication and Authorization.
- WebSocket Signaling Protocol.
- WebRTC Connection Management.
- Deployment and Infrastructure.
- Security and Monitoring.

---

**Document:** System Architecture  
**Project:** ConnectX  
**Status:** Proposed Architecture  
**Maintenance:** Update whenever an approved architecture decision changes.