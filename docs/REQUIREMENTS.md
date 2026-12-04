# Backend Requirements — FreshFram

Derived from `FreshFram_Product_Requirements_Document_bf25d701.pdf` (v0.9) and existing frontend expectations (`src/api.ts`).

| ID | Description | Source | Priority | Backend Impact | Status |
|---|---|---|---|---|---|
| REQ-001 | Customer registration with required fields and duplicate identity protection | PRD FR-AUTH-01 | High (P0) | `POST /api/auth/register-customer`, validation, `users` repository | Implemented |
| REQ-002 | Farmer onboarding registration entering `pending` state without public listing rights | PRD FR-AUTH-02, FR-FARM-01, FR-FARM-02 | High (P0) | `POST /api/auth/register-farmer`, `users` + `farmers` creation, audit event | Implemented |
| REQ-003 | OTP / credential authentication, token issuance, and session sign-out revocation | PRD FR-AUTH-03 | High (P0) | `POST /api/auth/login`, `POST /api/auth/logout`, HMAC token + revocation, audit | Implemented |
| REQ-004 | Server-side role-based access control across guest, customer, farmer, admin | PRD FR-AUTH-05, NFR-SEC-01 | High (P0) | `requireRole` middleware, ownership checks | Implemented |
| REQ-005 | Admin approval, rejection, suspension, and reactivation of farmer accounts with reason & audit | PRD FR-FARM-03, FR-ADM-02, FR-ADM-03 | High (P0) | `POST /api/admin/farmers/:id/decide`, user status sync, audit log | Implemented |
| REQ-006 | Approved farmer CRUD for produce listings (create, edit, pause/resume, confirm-fresh, draft) | PRD FR-LIST-01, FR-LIST-02, FR-LIST-03, FR-LIST-04 | High (P0) | `POST/PUT /api/farmer/listings*`, approved-farmer + ownership guard, INR/unit rules | Implemented |
| REQ-007 | Admin listing moderation (hide/restore) with reason and audit trail | PRD FR-LIST-06 | High (P0) | `POST /api/admin/listings/:id/moderate`, filter hidden from public discovery | Implemented |
| REQ-008 | Public customer discovery by category, farmer, and keyword search; product detail with seller info | PRD FR-DISC-01 to FR-DISC-05 | High (P0) | `GET /api/marketplace`, `GET /api/listings/:id` | Implemented |
| REQ-009 | Customer purchase request submission with idempotency key and stock/min-qty validation | PRD FR-ORD-01, FR-ORD-02, NFR-REL-01 | High (P0) | `POST /api/requests`, snapshot fields, idempotency deduplication | Implemented |
| REQ-010 | Farmer accept/decline and mark fulfilled with atomic stock deduction and state history | PRD FR-ORD-03, FR-ORD-04, FR-ORD-07, NFR-REL-02 | High (P0) | `POST /api/farmer/requests/:id/decide`, `POST /api/farmer/requests/:id/fulfil`, atomic stock check | Implemented |
| REQ-011 | Customer request history viewing and eligible cancellation (`pending` only) | PRD FR-ORD-05, FR-ORD-06, FR-HIST-01 | High (P0) | `GET /api/requests/customer`, `POST /api/requests/:id/cancel` | Implemented |
| REQ-012 | Support case creation linked to user and reference ID, plus admin resolution | PRD FR-NOT-02, FR-SUP-01, FR-ADM-05 | Medium (P1) | `POST /api/support`, `POST /api/admin/support/:id/resolve` | Implemented |
| REQ-013 | Admin operational overview (KPIs, farmers, listings, requests, support, append-only audit log) | PRD FR-ADM-01, FR-ADM-04, FR-ADM-06, §18 | High (P0) | `GET /api/admin/overview`, audit service | Implemented |
| REQ-014 | Rate limiting, security headers, centralized error handling, structured logging, analytics events | PRD NFR-SEC-03, NFR-OBS-01, §17 | High (P0) | Middlewares, error handler, logger, analytics service | Implemented |
| REQ-015 | ASSUMPTION: Pilot demo account switching & auto-session when `ENABLE_DEMO_AUTH=true` | Frontend `AuthModal.tsx` & `src/api.ts` | Medium (P1) | `GET /api/auth/me`, `POST /api/auth/switch-demo` gated by env flag | Implemented |
