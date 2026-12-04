# FreshFram — Nashik Local Produce Marketplace

Direct-to-consumer hyperlocal marketplace connecting verified Nashik farmers with local customers using a request-and-confirm workflow.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Vite
- **Backend**: Node.js 24, Express 4, TypeScript (Modular Monolith)
- **Persistence**: Repository-abstracted JSON store (`data/freshfram-db.json` locally, `/tmp` on Vercel); target MongoDB schema documented in `docs/DATABASE.md`
- **Deployment**: Node server (`server.ts`) or Vercel (`vercel.json` + `api/index.ts`)

## Requirements

- Node.js 20+ (tested on Node 24)
- npm

## Installation & Environment Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env
   ```
   Set `SESSION_SECRET` before deploying to staging or production.

## Running Locally

- **Development (Vite + Express API)**:
  ```bash
  npm run dev
  ```
- **Type check**:
  ```bash
  npm run lint
  ```
- **Production build & run**:
  ```bash
  npm run build
  npm start
  ```

## Testing

```bash
npm test
```

## Documentation & Architecture Context

All architecture, API contracts, business rules, security, validation, and decision records live in `/docs`:

- [docs/CONTEXT.md](docs/CONTEXT.md)
- [docs/API_CONTRACT.md](docs/API_CONTRACT.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md)
- [docs/DATABASE.md](docs/DATABASE.md)
- [docs/DECISIONS.md](docs/DECISIONS.md)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## Project Structure

```text
api/index.ts            # Vercel serverless entry point
docs/                   # Persistent AI context & engineering specs
server/
  config/               # Env & structured logger
  constants/            # Domain enums & defaults
  controllers/          # Thin HTTP request/response handlers
  middlewares/          # Security headers, request context, rate limiting
  repositories/         # Persistence boundary (MarketplaceRepository)
  routes/               # Modular Express routers
  services/             # Business rules, state transitions, audit, analytics
  validators/           # Input schema & boundary validators
  app.ts                # Express app bootstrap
  auth.ts               # HMAC session & RBAC middleware
  store.ts              # Seed data & JSON persistence
src/                    # React + Vite frontend
tests/                  # Unit and API integration tests
```
