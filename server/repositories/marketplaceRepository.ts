import { appendAudit, getDb, saveDb } from '../store.ts';
import type {
  AuditEvent,
  FarmerProfile,
  MarketplaceDatabase,
  ProductListing,
  PurchaseRequest,
  SupportCase,
  UserAccount,
} from '../types.ts';

export interface MarketplaceRepository {
  getSnapshot(): MarketplaceDatabase;
  save(db: MarketplaceDatabase): void;
  findUserById(id: string): UserAccount | undefined;
  findUserByIdentifier(identifier: string): UserAccount | undefined;
  findUserByPhoneOrEmail(phone: string, email: string): UserAccount | undefined;
  findFarmerById(id: string): FarmerProfile | undefined;
  findListingById(id: string): ProductListing | undefined;
  findListingByIdAndFarmer(id: string, farmerId: string): ProductListing | undefined;
  findRequestById(id: string): PurchaseRequest | undefined;
  findRequestByIdAndFarmer(id: string, farmerId: string): PurchaseRequest | undefined;
  findRequestByIdempotency(customerId: string, key: string): PurchaseRequest | undefined;
  findSupportCaseById(id: string): SupportCase | undefined;
  recordAudit(
    db: MarketplaceDatabase,
    actor: string,
    action: string,
    targetType: AuditEvent['targetType'],
    targetId: string,
    reason: string
  ): void;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, '');
}

/** JSON-file-backed repository matching the single-database modular monolith boundary. */
export class JsonMarketplaceRepository implements MarketplaceRepository {
  getSnapshot(): MarketplaceDatabase {
    return getDb();
  }

  save(db: MarketplaceDatabase): void {
    saveDb(db);
  }

  findUserById(id: string): UserAccount | undefined {
    return getDb().users.find((u) => u.id === id);
  }

  findUserByIdentifier(identifier: string): UserAccount | undefined {
    const normEmail = identifier.trim().toLowerCase();
    const normPhone = normalizePhone(identifier.trim());
    return getDb().users.find(
      (u) => u.email.toLowerCase() === normEmail || normalizePhone(u.phone) === normPhone
    );
  }

  findUserByPhoneOrEmail(phone: string, email: string): UserAccount | undefined {
    const normPhone = normalizePhone(phone);
    const normEmail = email.toLowerCase();
    return getDb().users.find(
      (u) => normalizePhone(u.phone) === normPhone || u.email.toLowerCase() === normEmail
    );
  }

  findFarmerById(id: string): FarmerProfile | undefined {
    return getDb().farmers.find((f) => f.id === id);
  }

  findListingById(id: string): ProductListing | undefined {
    return getDb().listings.find((l) => l.id === id);
  }

  findListingByIdAndFarmer(id: string, farmerId: string): ProductListing | undefined {
    return getDb().listings.find((l) => l.id === id && l.farmerId === farmerId);
  }

  findRequestById(id: string): PurchaseRequest | undefined {
    return getDb().requests.find((r) => r.id === id);
  }

  findRequestByIdAndFarmer(id: string, farmerId: string): PurchaseRequest | undefined {
    return getDb().requests.find((r) => r.id === id && r.farmerId === farmerId);
  }

  findRequestByIdempotency(customerId: string, key: string): PurchaseRequest | undefined {
    return getDb().requests.find(
      (r) => r.customerId === customerId && r.idempotencyKey === key
    );
  }

  findSupportCaseById(id: string): SupportCase | undefined {
    return getDb().supportCases.find((s) => s.id === id);
  }

  recordAudit(
    db: MarketplaceDatabase,
    actor: string,
    action: string,
    targetType: AuditEvent['targetType'],
    targetId: string,
    reason: string
  ): void {
    appendAudit(db, actor, action, targetType, targetId, reason);
  }
}

export const marketplaceRepository: MarketplaceRepository = new JsonMarketplaceRepository();
