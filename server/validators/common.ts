import { ValidationError, type FieldError } from '../utils/errors.ts';

export function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

export function readOptionalString(
  obj: Record<string, unknown>,
  field: string,
  maxLen: number,
  errors: FieldError[]
): string | undefined {
  const val = obj[field];
  if (val === undefined || val === null) return undefined;
  if (typeof val !== 'string') {
    errors.push({ field, message: `${field} must be a string.` });
    return undefined;
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    errors.push({ field, message: `${field} must be at most ${maxLen} characters.` });
    return undefined;
  }
  return trimmed;
}

export function readRequiredString(
  obj: Record<string, unknown>,
  field: string,
  minLen: number,
  maxLen: number,
  errors: FieldError[],
  customMessage?: string
): string {
  const val = obj[field];
  if (typeof val !== 'string' || val.trim().length < minLen) {
    errors.push({
      field,
      message: customMessage || `${field} is required (minimum ${minLen} characters).`,
    });
    return '';
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    errors.push({ field, message: `${field} must be at most ${maxLen} characters.` });
    return '';
  }
  return trimmed;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function throwIfErrors(errors: FieldError[]): void {
  if (errors.length > 0) {
    throw new ValidationError(errors[0].message, errors);
  }
}
