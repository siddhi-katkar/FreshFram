# Backend TODO — FreshFram

## Completed
- [x] Inspect PRD, System Architecture PDF, frontend, and existing backend
- [x] Establish `/docs` AI Context System
- [x] Add `vercel.json` and `api/index.ts` for Vercel serverless API hosting
- [x] Design modular monolith backend structure under `server/`
- [x] Implement config, constants, logger, error classes, and security/rate-limit middlewares
- [x] Implement `MarketplaceRepository` (JSON file adapter)
- [x] Implement validators for auth, listings, requests, support, and admin
- [x] Implement domain services (auth, marketplace, requests, farmer, support, admin, analytics)
- [x] Implement controllers and modular routes preserving `/api/*` contract
- [x] Add `.env.example` and update `README.md`
- [x] Add unit and integration tests covering auth, RBAC, ownership, stock atomicity, and error handling

## Pending / Blocked on External Decisions
- [!] Provision MongoDB Atlas (`MONGODB_URI`) and implement `MongoMarketplaceRepository` (`2dsphere` geospatial index + atomic `findOneAndUpdate`) — waiting for MongoDB cluster credentials
- [!] Integrate SMS/OTP identity provider (PRD Open Question #9) — waiting for provider selection
- [!] Integrate Cloud Object Storage for listing photo uploads (PRD FR-LIST-05) — waiting for bucket/provider selection
- [!] Integrate payment gateway & fulfilment model (PRD DEC-01, DEC-03, DEC-04) — explicitly deferred from MVP
