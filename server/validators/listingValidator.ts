import {
  LISTING_STATUSES,
  LISTING_UNITS,
  PRODUCE_CATEGORIES,
} from '../constants/index.ts';
import type {
  ListingAvailabilityStatus,
  ProduceCategory,
  ProductListing,
} from '../types.ts';
import type { FieldError } from '../utils/errors.ts';
import {
  asRecord,
  isSafeImageUrl,
  readOptionalString,
  readRequiredString,
  throwIfErrors,
} from './common.ts';

export interface CreateListingInput {
  title: string;
  category: ProduceCategory;
  status?: ListingAvailabilityStatus;
  priceInr: number;
  unit: ProductListing['unit'];
  availableQty: number;
  minOrderQty?: number;
  fulfilmentNote?: string;
  description?: string;
  imageUrl?: string;
}

export type UpdateListingInput = Partial<CreateListingInput>;

export function validateCreateListing(body: unknown): CreateListingInput {
  const obj = asRecord(body);
  const errors: FieldError[] = [];

  const title = readRequiredString(obj, 'title', 2, 120, errors, 'Product name is required.');

  let category: ProduceCategory = 'vegetables';
  if (obj.category !== undefined) {
    if (
      typeof obj.category !== 'string' ||
      !PRODUCE_CATEGORIES.includes(obj.category as ProduceCategory)
    ) {
      errors.push({ field: 'category', message: 'Invalid produce category.' });
    } else {
      category = obj.category as ProduceCategory;
    }
  }

  let status: ListingAvailabilityStatus | undefined;
  if (obj.status !== undefined) {
    if (
      typeof obj.status !== 'string' ||
      !LISTING_STATUSES.includes(obj.status as ListingAvailabilityStatus)
    ) {
      errors.push({ field: 'status', message: 'Invalid listing status.' });
    } else {
      status = obj.status as ListingAvailabilityStatus;
    }
  }

  let unit: ProductListing['unit'] = 'kg';
  if (obj.unit !== undefined) {
    if (
      typeof obj.unit !== 'string' ||
      !LISTING_UNITS.includes(obj.unit as ProductListing['unit'])
    ) {
      errors.push({ field: 'unit', message: 'Invalid unit basis.' });
    } else {
      unit = obj.unit as ProductListing['unit'];
    }
  }

  const price = Number(obj.priceInr);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    errors.push({ field: 'priceInr', message: 'Price must be a positive INR amount.' });
  }

  const qty = Number(obj.availableQty);
  if (!Number.isFinite(qty) || qty < 0 || qty > 100000) {
    errors.push({ field: 'availableQty', message: 'Available quantity cannot be negative.' });
  }

  let minOrderQty: number | undefined;
  if (obj.minOrderQty !== undefined && obj.minOrderQty !== null) {
    const m = Number(obj.minOrderQty);
    if (!Number.isInteger(m) || m < 1 || m > 1000) {
      errors.push({ field: 'minOrderQty', message: 'Minimum order quantity must be at least 1.' });
    } else {
      minOrderQty = m;
    }
  }

  const fulfilmentNote = readOptionalString(obj, 'fulfilmentNote', 160, errors);
  const description = readOptionalString(obj, 'description', 1500, errors);
  const imageUrl = readOptionalString(obj, 'imageUrl', 1000, errors);
  if (imageUrl && !isSafeImageUrl(imageUrl)) {
    errors.push({ field: 'imageUrl', message: 'Image URL must use http(s) or relative path.' });
  }

  throwIfErrors(errors);
  return {
    title,
    category,
    status,
    priceInr: Math.round(price),
    unit,
    availableQty: Math.round(qty),
    minOrderQty,
    fulfilmentNote: fulfilmentNote || undefined,
    description: description || undefined,
    imageUrl: imageUrl || undefined,
  };
}

export function validateUpdateListing(body: unknown): UpdateListingInput {
  const obj = asRecord(body);
  const errors: FieldError[] = [];
  const out: UpdateListingInput = {};

  if (obj.title !== undefined) {
    out.title = readRequiredString(obj, 'title', 2, 120, errors, 'Product name cannot be empty.');
  }

  if (obj.category !== undefined) {
    if (
      typeof obj.category !== 'string' ||
      !PRODUCE_CATEGORIES.includes(obj.category as ProduceCategory)
    ) {
      errors.push({ field: 'category', message: 'Invalid produce category.' });
    } else {
      out.category = obj.category as ProduceCategory;
    }
  }

  if (obj.status !== undefined) {
    if (
      typeof obj.status !== 'string' ||
      !LISTING_STATUSES.includes(obj.status as ListingAvailabilityStatus)
    ) {
      errors.push({ field: 'status', message: 'Invalid listing status.' });
    } else {
      out.status = obj.status as ListingAvailabilityStatus;
    }
  }

  if (obj.unit !== undefined) {
    if (
      typeof obj.unit !== 'string' ||
      !LISTING_UNITS.includes(obj.unit as ProductListing['unit'])
    ) {
      errors.push({ field: 'unit', message: 'Invalid unit basis.' });
    } else {
      out.unit = obj.unit as ProductListing['unit'];
    }
  }

  if (obj.priceInr !== undefined) {
    const p = Number(obj.priceInr);
    if (!Number.isFinite(p) || p <= 0 || p > 100000) {
      errors.push({ field: 'priceInr', message: 'Price must be positive.' });
    } else {
      out.priceInr = Math.round(p);
    }
  }

  if (obj.availableQty !== undefined) {
    const q = Number(obj.availableQty);
    if (!Number.isFinite(q) || q < 0 || q > 100000) {
      errors.push({ field: 'availableQty', message: 'Available quantity cannot be negative.' });
    } else {
      out.availableQty = Math.round(q);
    }
  }

  if (obj.minOrderQty !== undefined && obj.minOrderQty !== null) {
    const m = Number(obj.minOrderQty);
    if (!Number.isInteger(m) || m < 1 || m > 1000) {
      errors.push({ field: 'minOrderQty', message: 'Minimum order quantity must be at least 1.' });
    } else {
      out.minOrderQty = m;
    }
  }

  if (obj.fulfilmentNote !== undefined) {
    out.fulfilmentNote = readOptionalString(obj, 'fulfilmentNote', 160, errors) ?? '';
  }

  if (obj.description !== undefined) {
    out.description = readOptionalString(obj, 'description', 1500, errors) ?? '';
  }

  if (obj.imageUrl !== undefined) {
    const imageUrl = readOptionalString(obj, 'imageUrl', 1000, errors);
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      errors.push({ field: 'imageUrl', message: 'Image URL must use http(s) or relative path.' });
    } else if (imageUrl) {
      out.imageUrl = imageUrl;
    }
  }

  throwIfErrors(errors);
  return out;
}
