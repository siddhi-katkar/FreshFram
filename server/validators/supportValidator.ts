import type { FieldError } from '../utils/errors.ts';
import {
  asRecord,
  readOptionalString,
  readRequiredString,
  throwIfErrors,
} from './common.ts';

export function validateCreateSupportCase(body: unknown): {
  referenceId?: string;
  category?: string;
  description: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const description = readRequiredString(
    obj,
    'description',
    3,
    1000,
    errors,
    'Please provide details about the issue.'
  );
  const referenceId = readOptionalString(obj, 'referenceId', 120, errors);
  const category = readOptionalString(obj, 'category', 120, errors);
  throwIfErrors(errors);
  return {
    description,
    referenceId: referenceId || undefined,
    category: category || undefined,
  };
}
