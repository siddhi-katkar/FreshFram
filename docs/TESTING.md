# Testing Strategy — FreshFram

## Runner & Approach
- Uses Node.js built-in test runner (`node --test`) via `tsx` (`npm test`) — zero extra test framework dependencies.
- Tests execute against isolated temporary data directories (`FRESHFRAM_DATA_DIR`) so tests never mutate `data/freshfram-db.json`.

## Test Coverage Priorities

1. **Unit Tests (`tests/unit/`)**:
   - Validators: auth payloads, listing bounds, `imageUrl` XSS rejection, purchase request quantity checks.
   - Token & Auth helpers: HMAC signing/verification, tampered token rejection, expiry, logout revocation.
   - State machines & Business rules: valid/invalid request transitions, zero-stock auto-pause.
2. **Integration / API Tests (`tests/integration/`)**:
   - Auth & Onboarding: customer registration, duplicate phone/email `409`, farmer registration enters `pending`, OTP validation, logout revocation, demo auth toggle.
   - RBAC & Seller Isolation: guest/customer blocked from farmer/admin routes (`401`/`403`); pending farmer blocked from creating listings (`403`); Farmer A cannot edit/decide Farmer B's listings or requests (`404`/`403`); Customer A cannot cancel Customer B's request (`403`).
   - Discovery: hidden, draft, and unapproved-farmer listings excluded from `/api/marketplace` and `/api/listings/:id`.
   - Purchase Request Lifecycle & Stock Integrity: idempotency deduplication, quantity > stock `409`, atomic stock deduction on accept, insufficient stock on double-accept `409`, invalid cancel after accept `409`, fulfil after accept.
   - Admin Governance & Audit: farmer approve/suspend/reactivate, suspended user blocked, listing hide/restore, support resolve, audit trail recorded.
   - Error Format & Rate Limiting: consistent `{ success: false, message, error, code }` envelope, unknown `/api/*` returns JSON `404`.
