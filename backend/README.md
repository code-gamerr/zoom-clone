# Zoom Meeting Clone

Educational Zoom-like meeting app: marketing homepage UI kept as-is, plus a **Python FastAPI + SQLite** backend (Scaler assignment stack).

> Not affiliated with Zoom. For local / learning use only.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, TypeScript, Vite (existing Zoom UI) |
| Backend | **Python FastAPI** |
| Database | **SQLite** (`backend/data/app.sqlite`) |
| Realtime | WebSocket signaling (presence, chat, WebRTC mesh) |

## Features (assignment)

- Landing dashboard — New / Join / Schedule, upcoming + recent (seeded)
- Instant meeting creation — unique meeting ID + invite link
- Join by meeting ID + display name (validated against DB)
- Schedule meetings — title, datetime, duration, stored in SQLite
- Bonus: optional register/login, host end meeting, mute/remove via signaling
- In-room: P2P WebRTC + chat (no VideoSDK required)

## Quick start

```bash
# Frontend deps
npm install

# Backend deps
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
cd ..

# Run API + UI together
npm run dev:all
```

- UI: http://localhost:5173  
- API: http://127.0.0.1:8787/api/health  

Vite proxies `/api` and `/ws` to the backend.

## Backend only

```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8787 --reload
```

## Tests

```bash
npm run test:server
```

## API overview

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/dashboard` | Upcoming + recent meetings |
| POST | `/api/meetings` | Create instant or scheduled meeting |
| GET | `/api/meetings/{code}` | Fetch / validate meeting |
| POST | `/api/meetings/{code}/join` | Join meeting |
| POST | `/api/meetings/{code}/end` | Host ends meeting |
| GET | `/api/meetings/{code}/chat` | Chat history (late joiners) |
| GET | `/api/meetings/history` | Meeting history |
| GET | `/api/booking-pages` | List booking pages + checklist (auto-seeds default) |
| POST | `/api/booking-pages` | Create booking page |
| PATCH | `/api/booking-pages/{id}` | Update booking page |
| DELETE | `/api/booking-pages/{id}` | Delete booking page |
| GET/PUT | `/api/booking-pages/checklist` | Onboarding checklist |
| GET | `/api/booking-pages/events` | Scheduled booking events |
| GET | `/api/booking-pages/public/{slug}` | Public booking pages for a host |
| POST | `/api/booking-pages/public/{slug}/{id}/book` | Create a booking event |
| WS | `/ws` | Presence, chat, reactions, polls, host controls, WebRTC signaling |
| POST | `/api/auth/register` | Optional signup |
| POST | `/api/auth/login` | Optional login |

**Auth:** PDF says no login required. The API mints a guest session cookie (`lm_session`) automatically. Optional email/password auth is available.

**Seed user:** `demo@localmeet.test` (password `password123`).

## Routes (frontend unchanged structure)

| Path | Purpose |
|------|---------|
| `/` | Zoom.com-style marketing homepage |
| `/host` | Host launch (app vs browser) |
| `/portal` | Dashboard |
| `/join` | Join by ID |
| `/schedule` | Schedule meeting |
| `/meeting/:roomId` | Pre-join + meeting room |

## Assumptions

- Default / guest session is enough for core flows (per assignment).
- Media is mesh WebRTC (STUN only); no TURN/SFU in MVP.
- Max ~6 participants per room.
