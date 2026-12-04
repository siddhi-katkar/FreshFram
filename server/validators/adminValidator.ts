import { FARMER_DECISIONS, type FarmerDecision } from '../constants/index.ts';
import type { FieldError } from '../utils/errors.ts';
import { asRecord, readOptionalString, throwIfErrors } from './common.ts';

export function validateFarmerDecision(body: unknown): {
  decision: FarmerDecision;
  reason?: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  if (
    typeof obj.decision !== 'string' ||
    !FARMER_DECISIONS.includes(obj.decision as FarmerDecision)
  ) {
    errors.push({ field: 'decision', message: 'Invalid farmer review decision.' });
  }
  const reason = readOptionalString(obj, 'reason', 300, errors);
  throwIfErrors(errors);
  return {
    decision: obj.decision as FarmerDecision,
    reason: reason || undefined,
  };
}

export function validateModerateListing(body: unknown): {
  hidden?: boolean;
  reason?: string;
} {
  if (body === undefined || body === null) return {};
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  if (obj.hidden !== undefined && typeof obj.hidden !== 'boolean') {
    errors.push({ field: 'hidden', message: 'hidden must be a boolean.' });
  }
  const reason = readOptionalString(obj, 'reason', 300, errors);
  throwIfErrors(errors);
  return {
    hidden: obj.hidden as boolean | undefined,
    reason: reason || undefined,
  };
}

export function validateResolveSupport(body: unknown): { resolutionNote?: string } {
  if (body === undefined || body === null) return {};
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const resolutionNote = readOptionalString(obj, 'resolutionNote', 500, errors);
  throwIfErrors(errors);
  return { resolutionNote: resolutionNote || undefined };
}
