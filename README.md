# Zoom Meeting Clone

Zoom-like video conferencing app.

- **Frontend:** Next.js 15 (App Router) + React 18 + TypeScript + Tailwind v4 → `frontend/`
- **Backend:** Python FastAPI + SQLite + WebSocket → `backend/`

> Not affiliated with Zoom. For learning / local use only. **No VideoSDK or Zoom API keys required.**

## Quick start (dev)

```bash
npm install
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cd ..
cp .env.example .env   # optional
npm run dev:all
```

| Service | URL |
|---------|-----|
| UI | http://localhost:5173 |
| API | http://127.0.0.1:8787/api/health |

## Production

### Option A — local production process

```bash
npm run build
# Terminal 1
npm run start:server
# Terminal 2
BACKEND_URL=http://127.0.0.1:8787 npm run start
# Or both:
npm run start:all
```

### Option B — Docker Compose

```bash
docker compose up --build
```

- Web: http://localhost:5173  
- API: http://localhost:8787/api/health  

Set `COOKIE_SECURE=true` and `CORS_ORIGINS_CSV=https://your-domain` when deploying behind HTTPS.

### Option C — Backend on Render

Repo: [github.com/Arnav112-l/zzom](https://github.com/Arnav112-l/zzom)

1. Open [Render Blueprint](https://dashboard.render.com/blueprint/new?repo=https://github.com/Arnav112-l/zzom) and deploy (uses `render.yaml`).
2. Set `CORS_ORIGINS_CSV` to your frontend origin(s), e.g. `https://your-app.vercel.app`.
3. Render provisions `CRON_SECRET` automatically and runs the cron job every 10 minutes (`/api/cron/ping` + `/api/cron/cleanup`).

Optional: mirror the same cron via GitHub Actions (`.github/workflows/render-cron.yml`) with secrets `RENDER_API_URL` and `CRON_SECRET`.

## Commands

| Command | What it does |
|---------|----------------|
| `npm run dev:all` | Dev frontend + backend |
| `npm run build` | Next.js production build |
| `npm run start:all` | Production UI + API (no reload) |
| `npm run test:server` | Backend pytest |
| `npm run test:e2e` | Playwright E2E |
| `npm run typecheck` / `npm run lint` | Frontend checks |

## Architecture

```
Browser (Next.js server.mjs)
  ├─ REST  /api/*  → FastAPI
  ├─ WS    /ws     → FastAPI signaling
  └─ WebRTC P2P    → peers (mesh, max 6)
```

## Routes

| Path | Purpose |
|------|---------|
| `/` | Marketing homepage |
| `/products` | Products hub |
| `/products/meetings` … `/products/online-whiteboard` | Harvested product pages |
| `/products/developers` | App Marketplace clone |
| `/host` `/join` `/portal` | Meeting launch / join / dashboard |
| `/meeting/:roomId` | Pre-join + meeting room |
| `/me/booking-pages` | Scheduler booking pages |
| `/contact-sales` | Contact Sales |

## Assumptions

- Guest session cookie (optional `/api/auth/*`)
- Max 6 participants / room (mesh WebRTC)
- `localhost` is a secure context for mic/cam; use HTTPS if opening via LAN IP
- Marketing pages are static harvests — no third-party API keys

Details: [`backend/README.md`](backend/README.md) · [`.env.example`](.env.example)
