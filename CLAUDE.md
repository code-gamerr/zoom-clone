# CLAUDE.md

Zoom web-client clone (Scaler assignment).

## Layout

| Folder | Role |
|--------|------|
| `frontend/` | Next.js 15 App Router + mesh WebRTC client |
| `backend/` | FastAPI + SQLite + WS signaling |

## Commands (repo root)

- `npm run dev:all` — Next (`server.mjs` :5173) + FastAPI :8787
- `npm run build` / `npm run typecheck` / `npm run lint`
- `npm run test:server` — backend pytest
- `npm run test:e2e` — Playwright in `frontend/src/test/`

## Meeting path

`frontend/src/app/meeting/[roomId]/page.tsx` → `LocalMeeting` + `useMeetingSocket` + `useMeshWebRTC`.

`frontend/server.mjs` proxies `/api` and `/ws` to FastAPI (WebSocket-capable).

Marketing assets: `frontend/public/assets/zoom` (alias `@zoom`).
