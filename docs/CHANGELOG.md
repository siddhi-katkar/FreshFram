# Changelog — FreshFram

## [2026-12-04]
### Added
- Created `/docs` AI Context System (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `TODO.md`).
- Modularized backend under `server/` (`config`, `constants`, `utils`, `middlewares`, `validators`, `repositories`, `services`, `controllers`, `routes`).
- Added centralized error handling (`AppError`, `errorHandler`, `notFoundHandler`), structured logging, security headers, sliding-window rate limiter, input validators, analytics event recording, and audit logging on order transitions.
- Added `.env.example` and automated unit + integration test suite under `tests/`.
- Added configurable CORS allowlist middleware (`ALLOWED_ORIGINS`), `docs/MEMORY.md`, and `503 SERVICE_UNAVAILABLE` handling when `ENABLE_DEMO_AUTH=false` on OTP login.
- Fixed Vercel TypeScript 7.0.2 transpilation error `TS2688` (`vite/client` missing in serverless build) by updating `tsconfig.json` (`types: ["node"]`, `rootDir`, `rewriteRelativeImportExtensions`), adding `src/vite-env.d.ts`, and adding `api/tsconfig.json`.

### Changed
- Refactored `server/routes.ts` monolith into domain services, controllers, and routers while preserving exact `/api/*` compatibility for `src/api.ts`.
- Enhanced `POST /api/requests` to enforce `minOrderQty` (when stock permits) and `POST /api/auth/login` to validate OTP against `DEMO_OTP_CODE` when demo auth is enabled.

### Fixed
- Added missing `AuditEvent` logging for order state changes (`create`, `cancel`, `accept`, `decline`, `fulfil`).

## [2026-12-03]
### Added
- Added `api/index.ts`, `vercel.json`, and `server/app.ts` for Vercel serverless deployment.
- Added `/tmp` store fallback and HMAC-SHA256 stateless session tokens for serverless compatibility.
