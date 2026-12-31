
```markdown
# VoIP & Telephony Architecture (Asterisk PBX + SIP.js)

This document summarizes the transition in **ConnectX** from direct peer-to-peer WebRTC signaling to an **Asterisk 24 PBX** architecture for call recording, centralized media handling, CDR persistence, and future PSTN/SIP trunking.

---

## 1. Direct WebRTC vs. Asterisk + SIP.js

| Aspect | Direct WebRTC (Legacy / App-to-App) | Asterisk PBX + SIP.js (VoIP Layer) |
|---|---|---|
| **Signaling** | Custom JSON over FastAPI WebSockets | Standard SIP over WebSocket (`ws://localhost:8088/ws`) |
| **Media Path** | Peer-to-peer (`Browser ↔ Browser`) | Server-routed via Asterisk (`Browser ↔ Asterisk ↔ Browser`, `direct_media=no`) |
| **Call Recording** | Not supported natively | Server-side `.wav` recording via `MixMonitor` |
| **Call Controls** | Basic accept/reject/mute/hangup | Standard PBX features: **Hold/Resume** (`re-INVITE`), **Blind Transfer** (`REFER`) |
| **History / CDR** | Tracked manually via WS lifecycle | Emitted automatically from Asterisk hangup handler (`h` extension) |
| **PSTN / Trunking** | Not supported | Ready for Indian SIP Trunks (e.g., Airtel IQ, Tata Tele, Jio) |

---

## 2. End-to-End Call & CDR Flow

```text
Browser (SIP.js / useSipPhone.ts)
   │  1. REGISTER (WS :8088/ws, PJSIP digest auth)
   │  2. INVITE 1002 + SDP (DTLS/SRTP, Opus/uLaw)
   ▼
Asterisk 24 PBX (Docker: connectx-asterisk)
   │  3. MixMonitor starts recording -> /var/spool/asterisk/monitor/*.wav
   │  4. Dial(PJSIP/1002,30) bridges RTP media (UDP 10000-10020)
   │  5. BYE terminates call -> enters hangup extension (h)
   │  6. System(curl -X POST ...) sends CDR JSON
   ▼
FastAPI Backend (POST /api/v1/calls/cdr-webhook)
   │  7. Idempotency check via `asterisk_uniqueid`
   │  8. Maps SIP extension -> User & disposition -> Call.status
   ▼
PostgreSQL 16 (`calls` table)
   │  9. Stores `duration_seconds`, `recording_file`, `asterisk_uniqueid`
   ▼
Next.js UI (`RecentActivityCard` / `ChatDrawer`)
      10. Fetches `/api/v1/calls` -> streams `.wav` via GET /api/v1/calls/recordings/{filename}

```

---

## 3. Configuration File Map (`infra/asterisk/`)

| File | Role |
| --- | --- |
| `http.conf` | Enables Asterisk's built-in HTTP/WebSocket server on `0.0.0.0:8088` (`/ws` endpoint for `SIP.js`). |
| `rtp.conf` | Defines the UDP port range (`10000–10020`) mapped in Docker for RTP audio media packets. |
| `pjsip.conf` | Configures `transport-ws` and WebRTC-enabled PJSIP endpoints (`1001`, `1002`) with `dtls_auto_generate_cert=yes` and `direct_media=no`. |
| `extensions.conf` | Defines the `[internal]` dialplan: starts `MixMonitor` `.wav` recording, routes `Dial(PJSIP/${EXTEN},30)`, and fires the hangup (`h`) webhook to FastAPI. |
| `recordings/` | Bind-mounted host directory mapped to `/var/spool/asterisk/monitor` inside the container; streamed directly by FastAPI. |

---

## 4. Quick Verification Commands

```powershell
# Start Asterisk container
docker compose up -d asterisk

# Open Asterisk CLI
docker exec -it connectx-asterisk asterisk -rvvv

# Inside CLI: verify endpoints & WebSocket server
pjsip show endpoints
http show status

# Reload dialplan after editing extensions.conf
docker exec connectx-asterisk asterisk -rx "dialplan reload"

```

---

## 5. Production Hardening (Next Steps)

* Replace `ws://` with **`wss://`** (TLS certificates) behind Nginx / reverse proxy.
* Replace the temporary `SIP_EXT_TO_EMAIL` mapping in `calls.py` with a dedicated `sip_extension` column on the `users` table.
* Authenticate the `/cdr-webhook` endpoint with a shared secret header (`X-Webhook-Secret`) and restrict it to internal network traffic.
* Move `.wav` recordings from local disk bind-mount to object storage (S3-compatible) with pre-signed playback URLs.

 