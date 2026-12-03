export type UserRole = 'guest' | 'customer' | 'farmer' | 'admin';

export type FarmerApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type ProduceCategory = 'vegetables' | 'fruits' | 'leafy' | 'grains';

export type ListingAvailabilityStatus = 'Available' | 'Low Stock' | 'Paused' | 'Draft';

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'fulfilled' | 'cancelled';

export type AppScreen =
  | 'browse'
  | 'detail'
  | 'requests'
  | 'farmer-dashboard'
  | 'listing-editor'
  | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  serviceArea: string;
  farmerId?: string;
  status: 'active' | 'suspended';
}

export interface DemoAccountSummary {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  farmerName?: string;
  farmerStatus?: FarmerApprovalStatus;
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
  activeListingsCount?: number;
}

export interface ProductListing {
  id: string;
  farmerId: string;
  farmerName?: string;
  farmerLocality?: string;
  farmerDistanceKm?: number;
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
  moderationHidden: boolean;
  moderationReason?: string;
}

export interface OrderStatusEvent {
  id: string;
  requestId: string;
  fromStatus: RequestStatus | 'new';
  toStatus: RequestStatus;
  actorName: string;
  actorRole: UserRole;
  note?: string;
  timestampLabel: string;
}

export interface PurchaseRequest {
  id: string;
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
}

export interface AuditEvent {
  id: string;
  timestampLabel: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
}
