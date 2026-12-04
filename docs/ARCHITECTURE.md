# System Architecture — FreshFram

Based on `FreshFram_System_Architecture_3138e1ec.pdf` (v1.0) adapted to the existing Express + Vite codebase.

## High-Level Topology

```text
React 19 Web / PWA (src/)
   │  HTTPS /api/* (same-origin)
   ▼
Edge / Hosting (Vercel CDN + Serverless / Node Express)
   │
   ▼
Express Modular Monolith (server/app.ts)
   ├── Middlewares (Security Headers, Request ID, Rate Limiter, Auth/RBAC, Error Handler)
   ├── Routes (server/routes/*)
   ├── Validators (server/validators/*)
   ├── Controllers (server/controllers/*)
   ├── Services (server/services/* — Business Rules, State Machines, Audit, Analytics)
   └── Repositories (server/repositories/* — Atomic Persistence Boundary)
           │
           ▼
Data Store (JsonFileRepository active; MongoDB Atlas + 2dsphere target schema)
```

## Layer Responsibilities

- **Frontend (`src/`)**: React SPA consuming `/api/*` via `src/api.ts`. Never accesses DB or secrets directly.
- **Ingress (`server.ts` / `api/index.ts`)**: `server.ts` serves Vite middleware (dev) or `dist/` (prod) + `/api`; `api/index.ts` exports the Express app for Vercel Serverless Functions.
- **API & Middlewares (`server/middlewares/`)**: Security headers, JSON parsing (`2mb` limit), sliding-window rate limiting, HMAC session resolution (`attachCurrentUser`), RBAC (`requireRole`), and centralized error serialization.
- **Domain Services (`server/services/`)**: Enforces PRD business rules, state machines (`Request`, `Farmer`, `Listing`), seller-level data isolation, idempotency, atomic stock deduction, audit logging, and analytics recording.
- **Persistence (`server/repositories/`)**: Encapsulates all storage reads/writes behind `MarketplaceRepository`.

## Key Data Flows

1. **Purchase Request Flow**:
   `Customer -> POST /api/requests -> Validator -> RequestService (idempotency check, listing/farmer/qty check, snapshot creation) -> Repository.save() -> 201 Created`
2. **Farmer Confirmation & Atomic Stock Deduction**:
   `Farmer -> POST /api/farmer/requests/:id/decide -> requireRole(['farmer']) -> RequestService (ownership check, state=pending, stock >= qty, atomic decrement + status transition + OrderStatusEvent + AuditEvent) -> Repository.save() -> 200 OK`
3. **Admin Moderation & Onboarding**:
   `Admin -> POST /api/admin/farmers/:id/decide | /listings/:id/moderate -> requireRole(['admin']) -> AdminService -> AuditEvent -> Repository.save() -> 200 OK`
