import type { FieldError } from '../utils/errors.ts';
import {
  asRecord,
  readOptionalString,
  readRequiredString,
  throwIfErrors,
} from './common.ts';

export function validateCreateRequest(body: unknown): {
  listingId: string;
  quantity: number;
  fulfilmentMethod?: string;
  customerNote?: string;
  idempotencyKey?: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];

  const listingId = readRequiredString(obj, 'listingId', 1, 64, errors, 'listingId is required.');

  const qty = Number(obj.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10000) {
    errors.push({
      field: 'quantity',
      message: 'Quantity must be a whole number of at least 1.',
    });
  }

  const fulfilmentMethod = readOptionalString(obj, 'fulfilmentMethod', 120, errors);
  const customerNote = readOptionalString(obj, 'customerNote', 500, errors);
  const idempotencyKey = readOptionalString(obj, 'idempotencyKey', 128, errors);

  throwIfErrors(errors);
  return {
    listingId,
    quantity: qty,
    fulfilmentMethod: fulfilmentMethod || undefined,
    customerNote: customerNote || undefined,
    idempotencyKey: idempotencyKey || undefined,
  };
}

export function validateCancelRequest(body: unknown): { reason?: string } {
  if (body === undefined || body === null) return {};
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const reason = readOptionalString(obj, 'reason', 300, errors);
  throwIfErrors(errors);
  return { reason: reason || undefined };
}

export function validateDecideRequest(body: unknown): {
  decision: 'accept' | 'decline';
  fulfilmentDetails?: string;
  reason?: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  if (obj.decision !== 'accept' && obj.decision !== 'decline') {
    errors.push({ field: 'decision', message: 'Invalid decision. Must be accept or decline.' });
  }
  const fulfilmentDetails = readOptionalString(obj, 'fulfilmentDetails', 240, errors);
  const reason = readOptionalString(obj, 'reason', 300, errors);
  throwIfErrors(errors);
  return {
    decision: obj.decision as 'accept' | 'decline',
    fulfilmentDetails: fulfilmentDetails || undefined,
    reason: reason || undefined,
  };
}
