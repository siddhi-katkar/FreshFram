# Business Rules — FreshFram

All rules below are enforced server-side in `server/services/` and `server/middlewares/`.

- **BR-001 (Unique Identity)**: Customer and farmer registrations reject duplicate normalized phone numbers or email addresses (`409 Conflict`).
- **BR-002 (Farmer Onboarding State)**: Newly registered farmers always start with `approvalStatus = 'pending'` and `role = 'farmer'`. Client cannot self-approve.
- **BR-003 (Approved Seller Gate)**: Only farmers with `approvalStatus === 'approved'` and `user.status === 'active'` can create, edit, confirm-fresh, or toggle listings, or decide on purchase requests (`403 Forbidden`).
- **BR-004 (Suspended User Block)**: Suspended accounts (`user.status === 'suspended'`) cannot sign in, switch demo accounts, or access any protected endpoint (`403 Forbidden`).
- **BR-005 (Seller-Level Data Isolation)**: `farmerId` is always derived from `req.currentUser.farmerId` on the server, never from request body or query params. A farmer can only view/modify their own listings and assigned requests.
- **BR-006 (Public Discovery Eligibility)**: Public marketplace and listing detail endpoints return only listings where `!moderationHidden`, `status !== 'Draft'`, and the owning farmer has `approvalStatus === 'approved'`.
- **BR-007 (INR & Unit Integrity)**: Listing price must be a finite positive integer in INR (`priceInr >= 1`), `availableQty >= 0`, and `unit` must be one of `kg | bunch | dozen | crate`.
- **BR-008 (Zero Stock Auto-Pause)**: Creating a listing with `availableQty === 0` (when not `Draft`), updating `availableQty` to `0` while requesting `Available`, or accepting an order that reduces `availableQty` to `0` transitions listing status to `Paused`. Low stock (`<= 8` when `availableQty > 0`) sets `Low Stock` on creation/resume/deduction.
- **BR-009 (Purchase Request Validation)**: Customers can submit requests only for public, non-paused listings with `availableQty > 0` from approved farmers. Quantity must be an integer `>= 1` (and `>= minOrderQty` if configured, unless `availableQty < minOrderQty`) and `<= availableQty`.
- **BR-010 (Idempotent Request Submission)**: Duplicate `POST /api/requests` calls with the same `(customerId, idempotencyKey)` return the existing `PurchaseRequest` (`200 OK`, `deduplicated: true`) without creating duplicates.
- **BR-011 (Order State Machine & Atomic Stock Deduction)**:
  - `pending -> accepted` (farmer only): revalidates `listing.availableQty >= request.quantity`, atomically deducts quantity, updates listing status, sets confirmed fulfilment details, appends `OrderStatusEvent` + `AuditEvent`.
  - `pending -> declined` (farmer only): closes request with reason, no stock change, appends `OrderStatusEvent` + `AuditEvent`.
  - `pending -> cancelled` (owning customer or admin only): cancels request with reason, appends `OrderStatusEvent` + `AuditEvent`. Accepted/fulfilled/declined/cancelled requests cannot be cancelled via API (`409 Conflict`).
  - `accepted -> fulfilled` (assigned farmer only): marks handover complete, appends `OrderStatusEvent` + `AuditEvent`.
- **BR-012 (Order Snapshot Immutability)**: `PurchaseRequest` preserves title, image, farm name, locality, unit, unit price, and total INR at submission time; subsequent listing edits do not mutate historical requests.
- **BR-013 (Admin Governance & Audit Trail)**: Only `admin` users can access `/api/admin/*`, decide farmer applications, moderate listings, or resolve support cases. Sensitive actions (auth failures/successes, farmer approvals/rejections/suspensions/reactivations, listing moderation, order state changes, support resolutions) emit append-only `AuditEvent` records.
