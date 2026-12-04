# Error Handling — FreshFram

## Standard Error Envelope

All API errors pass through the centralized `errorHandler` middleware in `server/utils/errors.ts` and return:

```json
{
  "success": false,
  "message": "Human-readable error explanation",
  "error": "Human-readable error explanation",
  "code": "MACHINE_READABLE_CODE",
  "errors": [
    { "field": "quantity", "message": "Quantity must be an integer of at least 1." }
  ]
}
```

> Note: `error` mirrors `message` so existing `src/api.ts` (`data.error`) works seamlessly alongside `success`/`message`/`code`/`errors`.

## Error Classes & HTTP Status Codes

- `ValidationError` -> `400` (`VALIDATION_ERROR`)
- `UnauthorizedError` -> `401` (`UNAUTHORIZED`)
- `ForbiddenError` -> `403` (`FORBIDDEN`)
- `NotFoundError` -> `404` (`NOT_FOUND`)
- `ConflictError` -> `409` (`CONFLICT`)
- `RateLimitError` -> `429` (`RATE_LIMITED`)
- Unknown / unhandled errors -> `500` (`INTERNAL_ERROR`, generic message in production, logged server-side with request ID).

## 404 Handling

Unknown `/api/*` paths hit the API `notFoundHandler` middleware and return structured JSON `404` instead of HTML.
