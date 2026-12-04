# Architecture Decision Log — FreshFram

## DEC-001
- **Decision**: Preserve `/api/*` base path instead of `/api/v1/*`.
- **Why**: The existing frontend (`src/api.ts`) calls `/api/auth/*`, `/api/marketplace`, `/api/requests/*`, `/api/farmer/*`, `/api/support`, and `/api/admin/*`. Changing paths would break existing frontend integration without benefit in MVP.
- **Alternatives considered**: Introducing `/api/v1/*` and updating all frontend calls, or duplicating routes under both prefixes.
- **Impact**: All backend routes remain mounted under `/api` (per API Design Rule exception for existing frontend conventions).
- **Date**: 2026-12-04

## DEC-002
- **Decision**: Use a `MarketplaceRepository` interface with `JsonFileRepository` (local `./data/` and Vercel `/tmp/`) as the active adapter, keeping MongoDB as the documented production target.
- **Why**: The project currently has no `mongodb` driver installed or `MONGODB_URI` configured, and runs both locally and on Vercel. Abstracting persistence behind a repository allows swapping in MongoDB (`2dsphere` + `findOneAndUpdate`) without altering services or controllers.
- **Alternatives considered**: Requiring a live MongoDB instance immediately (would break zero-config local/Vercel deployment).
- **Impact**: Services stay database-agnostic; `DATABASE.md` specifies both current JSON structure and target MongoDB collections/indexes.
- **Date**: 2026-12-04

## DEC-003
- **Decision**: Use HMAC-SHA256 signed stateless session tokens (`freshfram_sid` cookie + `x-freshfram-token` header) with an in-memory revocation set for explicit sign-out.
- **Why**: Vercel serverless invocations do not share in-memory `Map` state across instances. Signed tokens carry `{ userId, exp }` verified on every instance via `SESSION_SECRET`.
- **Alternatives considered**: Server-side session store in Redis/MongoDB (requires external infrastructure not yet provisioned).
- **Impact**: Stateless auth works across Vercel functions; `SESSION_SECRET` must be set in production environments.
- **Date**: 2026-12-04

## DEC-004
- **Decision**: Gate demo persona switching and default `CUST_ANJALI` auto-login behind `ENABLE_DEMO_AUTH` (default `true` in pilot/dev unless explicitly set to `'false'`), and validate OTP `1234` only when demo OTP mode is active or via issued OTP.
- **Why**: Existing frontend (`AuthModal.tsx`, `FarmerDashboard.tsx`, `AdminConsole.tsx`) relies on pilot persona switching and test OTP `1234` during evaluation, while production hardening requires a single env switch to disable demo shortcuts.
- **Alternatives considered**: Removing demo endpoints (breaks current UI flows).
- **Impact**: Safe toggle for staging/production vs pilot demo.
- **Date**: 2026-12-04

## DEC-005
- **Decision**: Return `{ success: false, message, error, code, errors }` on error responses.
- **Why**: Satisfies the standardized error contract (`success`, `message`, `code`, `errors`) while preserving `data.error` expected by `src/api.ts`.
- **Alternatives considered**: Returning only `message` (would cause `src/api.ts` to fall back to generic `Request failed (status)`).
- **Impact**: Uniform error handling with zero frontend breakage.
- **Date**: 2026-12-04

## DEC-006
- **Decision**: Adopt request-and-confirm transaction model without online payment or delivery routing; preserve optional area selection in UI while returning Nashik pilot supply.
- **Why**: PRD §9.8/§11.5 explicitly excludes payments until commercial model approval, and existing frontend implements request-and-confirm directly.
- **Alternatives considered**: Adding payment stubs or multi-vendor cart.
- **Impact**: Orders follow `pending -> accepted/declined -> fulfilled/cancelled` with INR prices settled off-platform.
- **Date**: 2026-12-04
