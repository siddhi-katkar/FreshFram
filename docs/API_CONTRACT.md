# API Contract — FreshFram

Base path: `/api` (per DEC-001 to preserve compatibility with `src/api.ts`).
Auth mechanisms: `freshfram_sid` HttpOnly cookie or `x-freshfram-token` header.
Error payload format: `{ success: false, message, error, code, errors?: Array<{ field, message }> }`.

## Health

### `GET /api/health`
- **Auth**: Public
- **Response (`200`)**: `{ status: "ok", service: "freshfram-api", region: "Nashik", timestamp }`

## Auth & Session

### `GET /api/auth/me`
- **Auth**: Public (auto-creates `CUST_ANJALI` session only when `ENABLE_DEMO_AUTH=true` and `x-explicit-logout` header is absent)
- **Response (`200`)**: `{ user, farmerProfile, demoAccounts }` (when `ENABLE_DEMO_AUTH=false`, `demoAccounts` is `[]`)

### `POST /api/auth/switch-demo`
- **Auth**: Public (requires `ENABLE_DEMO_AUTH=true`, else `403`)
- **Request**: `{ userId: string }`
- **Response (`200`)**: `{ user, farmerProfile, token }`
- **Errors**: `400` invalid input, `403` suspended or demo disabled, `404` account not found

### `POST /api/auth/login`
- **Auth**: Public (rate-limited)
- **Request**: `{ identifier: string, otp: string }`
- **Response (`200`)**: `{ user, farmerProfile, token }`
- **Validation**: `identifier` non-empty; `otp` 4–8 chars (validates against configured demo OTP `1234` when `ENABLE_DEMO_AUTH=true`)
- **Errors**: `400` validation, `401` unknown account or invalid OTP, `403` suspended

### `POST /api/auth/register-customer`
- **Auth**: Public (rate-limited)
- **Request**: `{ name: string, phone: string, email?: string, serviceArea?: string }`
- **Response (`201`)**: `{ user, farmerProfile: null, token }`
- **Errors**: `400` validation, `409` duplicate phone or email

### `POST /api/auth/register-farmer`
- **Auth**: Public (rate-limited)
- **Request**: `{ farmName, ownerName, phone, email?, locality, primaryProduce, description? }`
- **Response (`201`)**: `{ user, farmerProfile, token }` (`approvalStatus: "pending"`)
- **Errors**: `400` validation, `409` duplicate phone or email

### `POST /api/auth/logout`
- **Auth**: Public
- **Response (`200`)**: `{ ok: true }` (revokes active token and clears cookie)

## Public Discovery

### `GET /api/marketplace`
- **Auth**: Public
- **Query**: `category` (`all|vegetables|fruits|leafy|grains`), `farmer`, `q`
- **Response (`200`)**: `{ listings, totalPublicListings, farmers, stats: { activeGrowersCount, freshnessPercent } }`

### `GET /api/listings/:id`
- **Auth**: Public
- **Response (`200`)**: `{ listing, farmer }`
- **Errors**: `404` if missing, `Draft`, `moderationHidden`, or farmer not `approved`

## Customer Requests

### `GET /api/requests/customer`
- **Auth**: Required (`customer | farmer | admin`) — scoped to `req.currentUser.id`
- **Response (`200`)**: `{ requests }`

### `POST /api/requests`
- **Auth**: Required (`customer | farmer | admin`), rate-limited
- **Request**: `{ listingId, quantity, fulfilmentMethod?, customerNote?, idempotencyKey? }`
- **Response (`201` new / `200` deduplicated)**: `{ request, deduplicated }`
- **Errors**: `400` validation, `404` listing unavailable, `409` paused/out-of-stock/exceeds stock/below minOrderQty

### `POST /api/requests/:id/cancel`
- **Auth**: Required (`customer | farmer | admin`), ownership check (`request.customerId === user.id || user.role === 'admin'`)
- **Request**: `{ reason?: string }`
- **Response (`200`)**: `{ request }`
- **Errors**: `403` not owner, `404` not found, `409` status !== `pending`

## Farmer Portal (Seller-Isolated)

### `GET /api/farmer/dashboard`
- **Auth**: Required (`farmer`)
- **Response (`200`)**: `{ farmer, listings, requests, metrics }`

### `POST /api/farmer/listings`
- **Auth**: Required (`farmer` + `approved`)
- **Request**: `{ title, category?, status?, priceInr, unit?, availableQty, minOrderQty?, fulfilmentNote?, description?, imageUrl? }`
- **Response (`201`)**: `{ listing }`

### `PUT /api/farmer/listings/:id`
- **Auth**: Required (`farmer` + `approved` + owns listing)
- **Request**: Partial listing update fields
- **Response (`200`)**: `{ listing }`

### `POST /api/farmer/listings/:id/confirm-fresh`
- **Auth**: Required (`farmer` + `approved` + owns listing)
- **Response (`200`)**: `{ listing }`

### `POST /api/farmer/listings/:id/toggle-pause`
- **Auth**: Required (`farmer` + `approved` + owns listing)
- **Response (`200`)**: `{ listing }`

### `POST /api/farmer/requests/:id/decide`
- **Auth**: Required (`farmer` + `approved` + owns assigned request)
- **Request**: `{ decision: "accept" | "decline", fulfilmentDetails?: string, reason?: string }`
- **Response (`200`)**: `{ request }`
- **Errors**: `400` invalid decision, `404` not found, `409` non-pending or insufficient stock

### `POST /api/farmer/requests/:id/fulfil`
- **Auth**: Required (`farmer` + `approved` + owns assigned request)
- **Response (`200`)**: `{ request }`
- **Errors**: `404` not found, `409` status !== `accepted`

## Support

### `POST /api/support`
- **Auth**: Required (`customer | farmer | admin`), rate-limited
- **Request**: `{ referenceId?, category?, description }`
- **Response (`201`)**: `{ supportCase }`

## Admin Operations

### `GET /api/admin/overview`
- **Auth**: Required (`admin`)
- **Response (`200`)**: `{ kpis, farmers, listings, supportCases, requests, auditEvents }`

### `POST /api/admin/farmers/:id/decide`
- **Auth**: Required (`admin`)
- **Request**: `{ decision: "approved" | "rejected" | "suspended" | "reactivated", reason?: string }`
- **Response (`200`)**: `{ farmer }`

### `POST /api/admin/listings/:id/moderate`
- **Auth**: Required (`admin`)
- **Request**: `{ hidden?: boolean, reason?: string }`
- **Response (`200`)**: `{ listing }`

### `POST /api/admin/support/:id/resolve`
- **Auth**: Required (`admin`)
- **Request**: `{ resolutionNote?: string }`
- **Response (`200`)**: `{ supportCase }`
