# Deployment Guide — FreshFram

## Environment Variables
See `.env.example` (never commit `.env` or real secrets):

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | HTTP server port for `server.ts` |
| `NODE_ENV` | No | `development` | `development` \| `production` \| `test` |
| `SESSION_SECRET` | Prod | Dev fallback | Secret for HMAC-SHA256 session tokens |
| `ENABLE_DEMO_AUTH` | No | `true` | Enables pilot demo switching, auto-customer session, and test OTP `1234` |
| `DEMO_OTP_CODE` | No | `1234` | Test OTP code accepted when `ENABLE_DEMO_AUTH=true` |
| `FRESHFRAM_DATA_DIR` | No | `./data` (or `/tmp/freshfram-data` on Vercel) | Directory for JSON store persistence |
| `RATE_LIMIT_MAX` | No | `60` | Max requests per rate-limit window on sensitive endpoints |
| `ALLOWED_ORIGINS` | No | `""` | Comma-separated CORS allowlist (in addition to same-origin) |

## Commands
- Install: `npm install`
- Development (Vite + Express): `npm run dev`
- Type check: `npm run lint`
- Production build (frontend `dist/`): `npm run build`
- Production server (Node 24): `npm start`
- Tests: `npm test`

## Vercel Deployment
- `vercel.json` rewrites `/api/(.*)` -> `/api/index` (`api/index.ts` exports the Express app from `server/app.ts`) and `/((?!api/).*)` -> `/index.html`.
- `server/store.ts` automatically uses `os.tmpdir()` (`VERCEL` env) since `/var/task` is read-only; data on Vercel `/tmp` is ephemeral across cold starts until MongoDB is provisioned.
- Health check endpoint: `GET /api/health` -> `200 { status: "ok", ... }`.
