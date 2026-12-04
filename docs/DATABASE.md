# Database & Persistence Design — FreshFram

## Active Implementation (`JsonFileRepository`)

- **Local path**: `data/freshfram-db.json`
- **Vercel path**: `/tmp/freshfram-data/freshfram-db.json` (ephemeral across cold starts)
- **Persistence**: Atomic temp-file write + rename (`freshfram-db.json.tmp` -> `freshfram-db.json`) with in-memory cache (`memoryDb`) and serialized update helper (`withTransaction`) for single-process atomicity.

## Entities & Fields

1. **`UserAccount`** (`users`): `id` (PK), `name`, `phone` (unique normalized), `email` (unique lowercase), `role` (`guest|customer|farmer|admin`), `serviceArea`, `farmerId?` (FK -> `FarmerProfile.id`), `status` (`active|suspended`), `createdAt`.
2. **`FarmerProfile`** (`farmers`): `id` (PK), `userId` (unique FK -> `UserAccount.id`), `farmName`, `ownerName`, `locality`, `distanceKm`, `primaryProduce`, `description`, `approvedSince?`, `responseTimeText`, `approvalStatus` (`pending|approved|rejected|suspended`), `reviewReason?`, `reviewedAt?`, `reviewedBy?`, `location?` (GeoJSON Point for target MongoDB `2dsphere`).
3. **`ProductListing`** (`listings`): `id` (PK), `farmerId` (FK -> `FarmerProfile.id`), `title`, `category` (`vegetables|fruits|leafy|grains`), `description`, `priceInr`, `unit` (`kg|bunch|dozen|crate`), `availableQty`, `minOrderQty?`, `status` (`Available|Low Stock|Paused|Draft`), `fulfilmentOptions`, `fulfilmentNote`, `imageUrl`, `imageAlt`, `updatedLabel`, `updatedAtIso`, `moderationHidden`, `moderationReason?`.
4. **`PurchaseRequest`** (`requests`): `id` (PK), `idempotencyKey?`, `listingId`, snapshot fields (`listingTitleSnapshot`, `listingImageSnapshot`, `farmerNameSnapshot`, `farmerLocalitySnapshot`, `customerNameSnapshot`, `customerAreaSnapshot`, `unitSnapshot`, `unitPriceInrSnapshot`, `totalInrSnapshot`), `farmerId`, `customerId`, `quantity`, `fulfilmentMethod`, `customerNote`, `confirmedFulfilmentTitle?`, `confirmedFulfilmentDetails?`, `decisionReason?`, `status` (`pending|accepted|declined|fulfilled|cancelled`), `createdAtLabel`, `createdAtIso`, `events` (`OrderStatusEvent[]`).
5. **`SupportCase`** (`supportCases`): `id` (PK), `referenceId`, `reporterId`, `reporterName`, `category`, `description`, `status` (`Open|In Progress|Resolved`), `owner`, `resolutionNote?`, `createdAtLabel`, `createdAtIso`.
6. **`AuditEvent`** (`auditEvents`): Append-only: `id`, `timestampLabel`, `timestampIso`, `actor`, `action`, `targetType`, `targetId`, `reason`.
7. **`AnalyticsEvent`** (`analyticsEvents`, in-memory/structured log): `eventName`, `timestampIso`, `properties` (non-PII).

## Target Production MongoDB Schema & Indexes (per Architecture v1.0)

When migrating `MarketplaceRepository` to MongoDB:
- `users`: unique indexes on `{ email: 1 }`, `{ phoneNormalized: 1 }`.
- `farmers`: unique index on `{ userId: 1 }`, `2dsphere` index on `{ location: "2dsphere" }`, compound `{ approvalStatus: 1, locality: 1 }`.
- `listings`: compound `{ farmerId: 1, status: 1 }`, discovery `{ moderationHidden: 1, status: 1, category: 1 }`, text index on `{ title: "text", description: "text" }`.
- `requests`: unique sparse index on `{ customerId: 1, idempotencyKey: 1 }`, `{ customerId: 1, createdAtIso: -1 }`, `{ farmerId: 1, status: 1, createdAtIso: -1 }`.
- `listings` atomic stock deduction: `findOneAndUpdate({ _id: listingId, farmerId, availableQty: { $gte: qty } }, { $inc: { availableQty: -qty } })`.
- **Soft deletion / retention**: Listings use `status: 'Paused'` or `moderationHidden: true`; requests and audit events are never hard-deleted.
