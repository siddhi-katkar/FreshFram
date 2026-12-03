import type {
  DemoAccountSummary,
  FarmerProfile,
  ListingAvailabilityStatus,
  ProduceCategory,
  ProductListing,
  PurchaseRequest,
  SupportCase,
  AuditEvent,
  UserAccount,
} from './types';

let authToken: string | null = null;
let explicitLogout = false;

export function setAuthToken(token: string | null) {
  authToken = token;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers['x-freshfram-token'] = authToken;
  }
  if (explicitLogout) {
    headers['x-explicit-logout'] = '1';
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface AuthMeResponse {
  user: UserAccount | null;
  farmerProfile: FarmerProfile | null;
  demoAccounts: DemoAccountSummary[];
}

export function fetchMe(): Promise<AuthMeResponse> {
  return apiFetch<AuthMeResponse>('/api/auth/me');
}

export async function switchDemoAccount(userId: string) {
  explicitLogout = false;
  const res = await apiFetch<{ user: UserAccount; farmerProfile: FarmerProfile | null; token: string }>(
    '/api/auth/switch-demo',
    {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }
  );
  authToken = res.token;
  return res;
}

export async function loginWithOtp(identifier: string, otp: string) {
  explicitLogout = false;
  const res = await apiFetch<{ user: UserAccount; farmerProfile: FarmerProfile | null; token: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ identifier, otp }),
    }
  );
  authToken = res.token;
  return res;
}

export async function registerCustomer(payload: {
  name: string;
  phone: string;
  email?: string;
  serviceArea: string;
}) {
  explicitLogout = false;
  const res = await apiFetch<{ user: UserAccount; farmerProfile: null; token: string }>(
    '/api/auth/register-customer',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  authToken = res.token;
  return res;
}

export async function registerFarmer(payload: {
  farmName: string;
  ownerName: string;
  phone: string;
  email?: string;
  locality: string;
  primaryProduce: string;
  description?: string;
}) {
  explicitLogout = false;
  const res = await apiFetch<{ user: UserAccount; farmerProfile: FarmerProfile; token: string }>(
    '/api/auth/register-farmer',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  authToken = res.token;
  return res;
}

export async function logoutSession() {
  explicitLogout = true;
  authToken = null;
  return apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export interface MarketplaceResponse {
  listings: ProductListing[];
  totalPublicListings: number;
  farmers: FarmerProfile[];
  stats: {
    activeGrowersCount: number;
    freshnessPercent: number;
  };
}

export function fetchMarketplace(params: {
  category?: string;
  farmer?: string;
  q?: string;
}): Promise<MarketplaceResponse> {
  const qs = new URLSearchParams();
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.farmer) qs.set('farmer', params.farmer);
  if (params.q) qs.set('q', params.q);
  const query = qs.toString();
  return apiFetch<MarketplaceResponse>(`/api/marketplace${query ? `?${query}` : ''}`);
}

export function fetchListingDetail(id: string): Promise<{ listing: ProductListing; farmer: FarmerProfile }> {
  return apiFetch(`/api/listings/${encodeURIComponent(id)}`);
}

export function fetchCustomerRequests(): Promise<{ requests: PurchaseRequest[] }> {
  return apiFetch('/api/requests/customer');
}

export function createPurchaseRequest(payload: {
  listingId: string;
  quantity: number;
  fulfilmentMethod?: string;
  customerNote?: string;
  idempotencyKey: string;
}): Promise<{ request: PurchaseRequest; deduplicated: boolean }> {
  return apiFetch('/api/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function cancelPurchaseRequest(
  requestId: string,
  reason?: string
): Promise<{ request: PurchaseRequest }> {
  return apiFetch(`/api/requests/${encodeURIComponent(requestId)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export interface FarmerDashboardResponse {
  farmer: FarmerProfile;
  listings: ProductListing[];
  requests: PurchaseRequest[];
  metrics: {
    pendingRequests: number;
    activeListings: number;
    pausedCount: number;
    fulfilledThisWeek: number;
    listingFreshnessPercent: number;
  };
}

export function fetchFarmerDashboard(): Promise<FarmerDashboardResponse> {
  return apiFetch('/api/farmer/dashboard');
}

export function createFarmerListing(payload: {
  title: string;
  category: ProduceCategory;
  status: ListingAvailabilityStatus;
  priceInr: number;
  unit: ProductListing['unit'];
  availableQty: number;
  fulfilmentNote: string;
  description?: string;
}): Promise<{ listing: ProductListing }> {
  return apiFetch('/api/farmer/listings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateFarmerListing(
  id: string,
  payload: Partial<{
    title: string;
    category: ProduceCategory;
    status: ListingAvailabilityStatus;
    priceInr: number;
    unit: ProductListing['unit'];
    availableQty: number;
    fulfilmentNote: string;
    description: string;
  }>
): Promise<{ listing: ProductListing }> {
  return apiFetch(`/api/farmer/listings/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function confirmListingFresh(id: string): Promise<{ listing: ProductListing }> {
  return apiFetch(`/api/farmer/listings/${encodeURIComponent(id)}/confirm-fresh`, {
    method: 'POST',
  });
}

export function toggleListingPause(id: string): Promise<{ listing: ProductListing }> {
  return apiFetch(`/api/farmer/listings/${encodeURIComponent(id)}/toggle-pause`, {
    method: 'POST',
  });
}

export function decidePurchaseRequest(
  id: string,
  payload: { decision: 'accept' | 'decline'; fulfilmentDetails?: string; reason?: string }
): Promise<{ request: PurchaseRequest }> {
  return apiFetch(`/api/farmer/requests/${encodeURIComponent(id)}/decide`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fulfilPurchaseRequest(id: string): Promise<{ request: PurchaseRequest }> {
  return apiFetch(`/api/farmer/requests/${encodeURIComponent(id)}/fulfil`, {
    method: 'POST',
  });
}

export function submitSupportCase(payload: {
  referenceId: string;
  category: string;
  description: string;
}): Promise<{ supportCase: SupportCase }> {
  return apiFetch('/api/support', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface AdminOverviewResponse {
  kpis: {
    approvedFarmers: number;
    pendingApplications: number;
    activeListings: number;
    openSupportCases: number;
  };
  farmers: FarmerProfile[];
  listings: ProductListing[];
  supportCases: SupportCase[];
  requests: PurchaseRequest[];
  auditEvents: AuditEvent[];
}

export function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  return apiFetch('/api/admin/overview');
}

export function decideFarmerApplication(
  farmerId: string,
  decision: 'approved' | 'rejected' | 'suspended' | 'reactivated',
  reason?: string
): Promise<{ farmer: FarmerProfile }> {
  return apiFetch(`/api/admin/farmers/${encodeURIComponent(farmerId)}/decide`, {
    method: 'POST',
    body: JSON.stringify({ decision, reason }),
  });
}

export function moderateListing(
  listingId: string,
  hidden: boolean,
  reason?: string
): Promise<{ listing: ProductListing }> {
  return apiFetch(`/api/admin/listings/${encodeURIComponent(listingId)}/moderate`, {
    method: 'POST',
    body: JSON.stringify({ hidden, reason }),
  });
}

export function resolveSupportCase(
  caseId: string,
  resolutionNote: string
): Promise<{ supportCase: SupportCase }> {
  return apiFetch(`/api/admin/support/${encodeURIComponent(caseId)}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ resolutionNote }),
  });
}
