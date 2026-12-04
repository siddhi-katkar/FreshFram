import type { FieldError } from '../utils/errors.ts';
import {
  asRecord,
  isValidEmail,
  isValidPhone,
  readOptionalString,
  readRequiredString,
  throwIfErrors,
} from './common.ts';

export function validateSwitchDemo(body: unknown): { userId: string } {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const userId = readRequiredString(obj, 'userId', 1, 80, errors, 'userId is required.');
  throwIfErrors(errors);
  return { userId };
}

export function validateLogin(body: unknown): { identifier: string; otp: string } {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const identifier = readRequiredString(
    obj,
    'identifier',
    3,
    160,
    errors,
    'Phone number or email is required.'
  );
  const otp = readRequiredString(
    obj,
    'otp',
    4,
    8,
    errors,
    'Enter the 4-digit verification code (demo: 1234).'
  );
  throwIfErrors(errors);
  return { identifier, otp };
}

export function validateRegisterCustomer(body: unknown): {
  name: string;
  phone: string;
  email?: string;
  serviceArea?: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const name = readRequiredString(obj, 'name', 2, 100, errors, 'Name and phone number are required.');
  const phone = readRequiredString(obj, 'phone', 7, 20, errors, 'Name and phone number are required.');
  if (phone && !isValidPhone(phone)) {
    errors.push({ field: 'phone', message: 'Enter a valid mobile phone number.' });
  }
  const email = readOptionalString(obj, 'email', 160, errors);
  if (email && !isValidEmail(email)) {
    errors.push({ field: 'email', message: 'Enter a valid email address.' });
  }
  const serviceArea = readOptionalString(obj, 'serviceArea', 100, errors);
  throwIfErrors(errors);
  return {
    name,
    phone,
    email: email || undefined,
    serviceArea: serviceArea || undefined,
  };
}

export function validateRegisterFarmer(body: unknown): {
  farmName: string;
  ownerName: string;
  phone: string;
  email?: string;
  locality: string;
  primaryProduce: string;
  description?: string;
} {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const requiredMsg =
    'Farm name, owner name, phone, Nashik locality, and primary produce are required.';
  const farmName = readRequiredString(obj, 'farmName', 2, 120, errors, requiredMsg);
  const ownerName = readRequiredString(obj, 'ownerName', 2, 100, errors, requiredMsg);
  const phone = readRequiredString(obj, 'phone', 7, 20, errors, requiredMsg);
  if (phone && !isValidPhone(phone)) {
    errors.push({ field: 'phone', message: 'Enter a valid mobile phone number.' });
  }
  const locality = readRequiredString(obj, 'locality', 2, 100, errors, requiredMsg);
  const primaryProduce = readRequiredString(obj, 'primaryProduce', 2, 160, errors, requiredMsg);
  const email = readOptionalString(obj, 'email', 160, errors);
  if (email && !isValidEmail(email)) {
    errors.push({ field: 'email', message: 'Enter a valid email address.' });
  }
  const description = readOptionalString(obj, 'description', 1000, errors);
  throwIfErrors(errors);
  return {
    farmName,
    ownerName,
    phone,
    email: email || undefined,
    locality,
    primaryProduce,
    description: description || undefined,
  };
}
