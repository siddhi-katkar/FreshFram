# Input Validation Rules — FreshFram

All request bodies and query parameters are validated server-side in `server/validators/` before reaching services.

## Auth & Onboarding
- `login`: `identifier` trimmed non-empty (`3..160` chars); `otp` trimmed (`4..8` chars).
- `registerCustomer`: `name` (`2..100`), `phone` (`7..20` digits/symbols, normalized `>= 7` digits), optional `email` (valid email format, max `160`), optional `serviceArea` (max `100`).
- `registerFarmer`: `farmName` (`2..120`), `ownerName` (`2..100`), `phone` (`7..20` chars), `locality` (`2..100`), `primaryProduce` (`2..160`), optional `email`, optional `description` (max `1000`).
- `switchDemo`: `userId` non-empty string (`1..80`).

## Listings
- `createListing` / `updateListing`:
  - `title`: `2..120` chars
  - `category`: enum `vegetables | fruits | leafy | grains`
  - `status`: enum `Available | Low Stock | Paused | Draft`
  - `priceInr`: finite number `>= 1` and `<= 100000` (rounded to integer INR)
  - `unit`: enum `kg | bunch | dozen | crate`
  - `availableQty`: finite number `>= 0` and `<= 100000` (rounded to integer)
  - `minOrderQty`: optional integer `>= 1` and `<= 1000`
  - `fulfilmentNote`: optional string max `160` chars
  - `description`: optional string max `1500` chars
  - `imageUrl`: optional URL starting with `https://`, `http://`, or `/` (max `1000` chars)

## Purchase Requests
- `createRequest`:
  - `listingId`: non-empty string (`1..64`)
  - `quantity`: integer `>= 1` and `<= 10000`
  - `fulfilmentMethod`: optional string max `120`
  - `customerNote`: optional string max `500`
  - `idempotencyKey`: optional string (`1..128`)
- `decideRequest`: `decision` enum `accept | decline`; optional `fulfilmentDetails` (max `240`), `reason` (max `300`).
- `cancelRequest`: optional `reason` (max `300`).

## Support & Admin
- `createSupportCase`: `description` non-empty (`5..1000` chars), optional `referenceId` (max `120`), optional `category` (max `120`).
- `decideFarmer`: `decision` enum `approved | rejected | suspended | reactivated`; optional `reason` (max `300`).
- `moderateListing`: optional boolean `hidden`, optional `reason` (max `300`).
- `resolveSupport`: optional `resolutionNote` (max `500`).
