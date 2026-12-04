import type { FarmerDecision } from '../constants/index.ts';
import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import type { UserAccount } from '../types.ts';
import { NotFoundError } from '../utils/errors.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

export const adminService = {
  getOverview() {
    const db = marketplaceRepository.getSnapshot();
    const approvedFarmers = db.farmers.filter((f) => f.approvalStatus === 'approved');
    const pendingFarmers = db.farmers.filter((f) => f.approvalStatus === 'pending');
    const activeListings = db.listings.filter(
      (l) => !l.moderationHidden && l.status !== 'Paused' && l.status !== 'Draft'
    );
    const openSupportCases = db.supportCases.filter((s) => s.status !== 'Resolved');

    const enrichedListings = db.listings.map((l) => {
      const farmer = marketplaceRepository.findFarmerById(l.farmerId);
      return {
        ...l,
        farmerName: farmer?.farmName || 'Unknown Farm',
      };
    });

    return {
      kpis: {
        approvedFarmers: 14 + approvedFarmers.length,
        pendingApplications: pendingFarmers.length,
        activeListings: 36 + activeListings.length,
        openSupportCases: openSupportCases.length,
      },
      farmers: db.farmers,
      listings: enrichedListings,
      supportCases: db.supportCases,
      requests: db.requests,
      auditEvents: db.auditEvents,
    };
  },

  decideFarmerApplication(
    admin: UserAccount,
    farmerId: string,
    input: { decision: FarmerDecision; reason?: string }
  ) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = marketplaceRepository.findFarmerById(farmerId);
    if (!farmer) {
      throw new NotFoundError('Farmer application not found.');
    }

    const now = new Date();
    if (input.decision === 'approved' || input.decision === 'reactivated') {
      farmer.approvalStatus = 'approved';
      farmer.approvedSince = farmer.approvedSince || 'Dec 2026';
      farmer.responseTimeText = 'Typical farmer response time: under 2 hours';
      const defaultReason =
        input.decision === 'approved'
          ? 'Onboarding verification passed'
          : 'Account reactivated after review';
      farmer.reviewReason = input.reason || defaultReason;
      farmer.reviewedBy = admin.email;
      farmer.reviewedAt = now.toISOString();

      const user = marketplaceRepository.findUserById(farmer.userId);
      if (user) user.status = 'active';

      marketplaceRepository.recordAudit(
        db,
        admin.email,
        `Farmer ${input.decision === 'approved' ? 'Approved' : 'Reactivated'}: ${farmer.farmName}`,
        'farmer',
        farmer.id,
        farmer.reviewReason
      );
    } else {
      farmer.approvalStatus = input.decision;
      const defaultReason =
        input.decision === 'rejected'
          ? 'Incomplete locality verification'
          : 'Suspended pending quality check';
      farmer.reviewReason = input.reason || defaultReason;
      farmer.reviewedBy = admin.email;
      farmer.reviewedAt = now.toISOString();

      if (input.decision === 'suspended') {
        const user = marketplaceRepository.findUserById(farmer.userId);
        if (user) user.status = 'suspended';
        trackAnalyticsEvent('account_suspended', {
          role: 'farmer',
          farmer_id: farmer.id,
        });
      }

      marketplaceRepository.recordAudit(
        db,
        admin.email,
        `Farmer ${input.decision === 'rejected' ? 'Rejected' : 'Suspended'}: ${farmer.farmName}`,
        'farmer',
        farmer.id,
        farmer.reviewReason
      );
    }

    marketplaceRepository.save(db);
    trackAnalyticsEvent('farmer_application_decided', {
      decision: input.decision,
      farmer_id: farmer.id,
    });

    return { farmer };
  },

  moderateListing(
    admin: UserAccount,
    listingId: string,
    input: { hidden?: boolean; reason?: string }
  ) {
    const db = marketplaceRepository.getSnapshot();
    const listing = marketplaceRepository.findListingById(listingId);
    if (!listing) {
      throw new NotFoundError('Listing not found.');
    }

    const nextHidden =
      typeof input.hidden === 'boolean' ? input.hidden : !listing.moderationHidden;
    listing.moderationHidden = nextHidden;
    listing.moderationReason =
      input.reason || (nextHidden ? 'Pending freshness confirmation' : 'Verified fresh stock');

    marketplaceRepository.recordAudit(
      db,
      admin.email,
      `Listing ${nextHidden ? 'Hidden' : 'Restored'}: ${listing.title}`,
      'listing',
      listing.id,
      listing.moderationReason
    );
    marketplaceRepository.save(db);
    return { listing };
  },

  resolveSupportCase(
    admin: UserAccount,
    caseId: string,
    input: { resolutionNote?: string }
  ) {
    const db = marketplaceRepository.getSnapshot();
    const supportCase = marketplaceRepository.findSupportCaseById(caseId);
    if (!supportCase) {
      throw new NotFoundError('Support case not found.');
    }

    supportCase.status = 'Resolved';
    supportCase.owner = admin.name;
    supportCase.resolutionNote =
      input.resolutionNote || 'Resolved via Nashik Operations desk';

    marketplaceRepository.recordAudit(
      db,
      admin.email,
      `Support Case Resolved: #${supportCase.id}`,
      'support',
      supportCase.id,
      supportCase.resolutionNote
    );
    marketplaceRepository.save(db);
    return { supportCase };
  },
};
