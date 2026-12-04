import type {
  FarmerApprovalStatus,
  ListingAvailabilityStatus,
  ProduceCategory,
  ProductListing,
  RequestStatus,
  UserRole,
} from '../types.ts';

export const USER_ROLES: readonly UserRole[] = ['guest', 'customer', 'farmer', 'admin'];

export const PRODUCE_CATEGORIES: readonly ProduceCategory[] = [
  'vegetables',
  'fruits',
  'leafy',
  'grains',
];

export const LISTING_UNITS: readonly ProductListing['unit'][] = [
  'kg',
  'bunch',
  'dozen',
  'crate',
];

export const LISTING_STATUSES: readonly ListingAvailabilityStatus[] = [
  'Available',
  'Low Stock',
  'Paused',
  'Draft',
];

export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'pending',
  'accepted',
  'declined',
  'fulfilled',
  'cancelled',
];

export const FARMER_DECISIONS = ['approved', 'rejected', 'suspended', 'reactivated'] as const;
export type FarmerDecision = (typeof FARMER_DECISIONS)[number];

export const FARMER_APPROVAL_STATUSES: readonly FarmerApprovalStatus[] = [
  'pending',
  'approved',
  'rejected',
  'suspended',
];

export const LOW_STOCK_THRESHOLD = 8;

export const DEFAULT_PRODUCE_IMAGES: Record<ProduceCategory, { url: string; alt: string }> = {
  vegetables: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrACP3pUNlOTC-CeY4dxM1U0Gyf5ZXkvMhu9D1FHLOX871_PEjM-vr3htcghXQcrLVUR33rN6CdwAOUThpY-3dXPUnGc1jFH5X8uRkwqSoXJUQ82oHDBDRMMp8Da2LAHdi70xCicUoR2CHEO9ipVQydr8m_48kf3_B_WYTzBg9c8lChS9cTQtBOJG2Yv45ST4Zxb14FSu8ZWUzHlMO1RuGh1HsEtil1chF1g9-bCdkAJv9o4',
    alt: 'Fresh Nashik farm vegetables',
  },
  fruits: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrC0bXUurWVrwJAmyEu8sVcIj40R8n0dVSYNQJnxDJb7s38z3eUc2w7CX2zq10mBh-ZAHMnpd96EZd4ycGExoXt0Af8E61esiDmO2tgp77FrhEL04-MQRKgsD3CpAMex3rmg_waiyUR9Kt1hxr6Zer-cuDoFVEx5S92UpS3lcm68y4GBOEd27YX0Gi6KdSQqYlsVE8ThRTW160AjscOxZLkL2MgcFBBid4NqZC3DVvpjmQNSm4OJI7g5',
    alt: 'Fresh Nashik orchard fruits',
  },
  leafy: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
    alt: 'Freshly harvested leafy greens bunches',
  },
  grains: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrCDltdD5cx9w-BKF4fslQkUF8z-NMU9uEUJ-Ney6ACoymjiIcFJLC8c0sG54hJ6PujGxt5pazYV_mVSOhfC28lkfps5MrvLj4igkRUEZ_ZCOhQraZacNXOAOV-6r5XLQKi4MtBuA6gupmM_-NIoJhj5bCSdryQLCBz5XwBqJP-Y6zkW_aD8Ai1YhiHJZEYAIZK_dUDBYMztLQDrP91AZE6EJH9n1LnOb3g7uMMptIe44ZphVy7B',
    alt: 'Cleaned grains in burlap sack',
  },
};
