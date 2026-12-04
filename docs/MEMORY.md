# PROJECT MEMORY

## Current State
- Current backend status: Complete for MVP — modular monolith implemented, hardened, and verified (`tsc --noEmit`, 12/12 tests, `vite build`, `esbuild` Vercel bundle, live `server.ts` probe all passing).
- Current module: All MVP modules complete.
- Current implementation phase: Phase 1 — Local Marketplace MVP (Nashik Pilot) complete; ready for deployment/external provider provisioning.

## Completed
- `/docs` AI Context System (all 15 docs including `MEMORY.md`).
- Vercel serverless deployment (`vercel.json`, `api/index.ts`, `/tmp` store fallback, stateless HMAC-SHA256 tokens).
- Modular backend under `server/` (`config/`, `constants/`, `utils/`, `middlewares/`, `validators/`, `repositories/`, `services/`, `controllers/`, `routes/`).
- Security & ops: configurable CORS allowlist (`ALLOWED_ORIGINS`), security headers, sliding-window rate limiting, HMAC auth + revocation, strict RBAC & seller isolation, structured redacting logger, analytics events, append-only audit log.
- `.env.example`, updated `README.md`, and 12 unit + integration tests (`tests/`).

## In Progress
- None (MVP backend complete).

## Important Decisions
- DEC-001: Preserve `/api/*` base path for compatibility with `src/api.ts`.
- DEC-002: Abstract persistence behind `MarketplaceRepository` (`JsonFileRepository` active; MongoDB + `2dsphere` target schema in `DATABASE.md`).
- DEC-003: Stateless HMAC-SHA256 session tokens (`freshfram_sid` cookie + `x-freshfram-token` header) with logout revocation set.
- DEC-004: Gate pilot demo switching/auto-session/test OTP behind `ENABLE_DEMO_AUTH` (returns `503 SERVICE_UNAVAILABLE` on OTP login when disabled without external provider).
- DEC-005: Error envelope includes both `message` and `error` (`{ success: false, message, error, code, errors }`).
- DEC-006: Request-and-confirm model only; no online payments or delivery routing in MVP.

## Important Constraints
- Initial geography: Nashik, Maharashtra; currency: INR; timezone: `Asia/Kolkata` (IST).
- Vercel `/var/task` is read-only; `/tmp` JSON persistence is ephemeral across cold starts until MongoDB is provisioned.
- Use `.ts` extensions in relative imports inside `server/` and `api/` for Node 24 native TS + `tsc` (`rewriteRelativeImportExtensions: true`) + `esbuild` compatibility.
- Keep `vite/client` scoped to `src/vite-env.d.ts` (not root `tsconfig.json` `types`) so Vercel's serverless TypeScript transpiler does not fail with `TS2688`.

## Known Issues
- External providers (MongoDB Atlas, SMS/OTP provider, Object Storage, Payment Gateway) are not provisioned; see `docs/TODO.md`.

## Next Actions
- Provision external infrastructure (`MONGODB_URI`, SMS/OTP provider, object storage) when moving beyond pilot JSON persistence, and redeploy to Vercel.

## Important Files
- `server/app.ts` — Express app bootstrap (security, CORS, auth, `/api`, error handler).
- `server/auth.ts` — HMAC token signing/verification, session cookies, `requireRole`.
- `server/middlewares/security.ts` — Security headers, CORS allowlist, request ID/logging.
- `server/repositories/marketplaceRepository.ts` — Persistence interface & JSON adapter.
- `server/services/*` — Core business logic, RBAC ownership isolation, atomic stock updates, audit & analytics.
- `api/index.ts` & `vercel.json` — Vercel serverless entry & rewrites.
- `server.ts` — Local dev/prod server entrypoint.
