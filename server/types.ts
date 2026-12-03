export type UserRole = 'guest' | 'customer' | 'farmer' | 'admin';

export type FarmerApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type ProduceCategory = 'vegetables' | 'fruits' | 'leafy' | 'grains';

export type ListingAvailabilityStatus = 'Available' | 'Low Stock' | 'Paused' | 'Draft';

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'fulfilled' | 'cancelled';

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  serviceArea: string;
  farmerId?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface FarmerProfile {
  id: string;
  userId: string;
  farmName: string;
  ownerName: string;
  locality: string;
  distanceKm: number;
  primaryProduce: string;
  description: string;
  approvedSince?: string;
  responseTimeText: string;
  approvalStatus: FarmerApprovalStatus;
  reviewReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ProductListing {
  id: string;
  farmerId: string;
  title: string;
  category: ProduceCategory;
  description: string;
  priceInr: number;
  unit: 'kg' | 'bunch' | 'dozen' | 'crate';
  availableQty: number;
  minOrderQty?: number;
  status: ListingAvailabilityStatus;
  fulfilmentOptions: string;
  fulfilmentNote: string;
  imageUrl: string;
  imageAlt: string;
  updatedLabel: string;
  updatedAtIso: string;
  moderationHidden: boolean;
  moderationReason?: string;
}

export interface OrderStatusEvent {
  id: string;
  requestId: string;
  fromStatus: RequestStatus | 'new';
  toStatus: RequestStatus;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  note?: string;
  timestampLabel: string;
  timestampIso: string;
}

export interface PurchaseRequest {
  id: string;
  idempotencyKey?: string;
  listingId: string;
  listingTitleSnapshot: string;
  listingImageSnapshot: string;
  farmerId: string;
  farmerNameSnapshot: string;
  farmerLocalitySnapshot: string;
  customerId: string;
  customerNameSnapshot: string;
  customerAreaSnapshot: string;
  quantity: number;
  unitSnapshot: string;
  unitPriceInrSnapshot: number;
  totalInrSnapshot: number;
  fulfilmentMethod: string;
  customerNote: string;
  confirmedFulfilmentTitle?: string;
  confirmedFulfilmentDetails?: string;
  decisionReason?: string;
  status: RequestStatus;
  createdAtLabel: string;
  createdAtIso: string;
  events: OrderStatusEvent[];
}

export interface SupportCase {
  id: string;
  referenceId: string;
  reporterId: string;
  reporterName: string;
  category: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  owner: string;
  resolutionNote?: string;
  createdAtLabel: string;
  createdAtIso: string;
}

export interface AuditEvent {
  id: string;
  timestampLabel: string;
  timestampIso: string;
  actor: string;
  action: string;
  targetType: 'farmer' | 'listing' | 'request' | 'support' | 'auth';
  targetId: string;
  reason: string;
}

export interface MarketplaceDatabase {
  users: UserAccount[];
  farmers: FarmerProfile[];
  listings: ProductListing[];
  requests: PurchaseRequest[];
  supportCases: SupportCase[];
  auditEvents: AuditEvent[];
  nextRequestSeq: number;
  nextSupportSeq: number;
  nextListingSeq: number;
}
