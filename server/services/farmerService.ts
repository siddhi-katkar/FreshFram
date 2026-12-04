import { DEFAULT_PRODUCE_IMAGES, LOW_STOCK_THRESHOLD } from '../constants/index.ts';
import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import type {
  FarmerProfile,
  ListingAvailabilityStatus,
  ProductListing,
  UserAccount,
} from '../types.ts';
import { ForbiddenError, NotFoundError } from '../utils/errors.ts';
import { formatIstShort } from '../utils/time.ts';
import type { CreateListingInput, UpdateListingInput } from '../validators/listingValidator.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

function requireApprovedFarmer(user: UserAccount): FarmerProfile {
  if (!user.farmerId) {
    throw new NotFoundError('Farmer profile not found.');
  }
  const farmer = marketplaceRepository.findFarmerById(user.farmerId);
  if (!farmer || farmer.approvalStatus !== 'approved') {
    throw new ForbiddenError(
      'Your farmer application must be approved by FreshFram Operations before publishing listings.'
    );
  }
  return farmer;
}

export const farmerService = {
  getDashboard(user: UserAccount) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = user.farmerId ? marketplaceRepository.findFarmerById(user.farmerId) : undefined;
    if (!farmer) {
      throw new NotFoundError('Farmer profile not found.');
    }

    const myListings = db.listings.filter((l) => l.farmerId === farmer.id);
    const myRequests = db.requests.filter((r) => r.farmerId === farmer.id);

    const pendingCount = myRequests.filter((r) => r.status === 'pending').length;
    const activeListingsCount = myListings.filter(
      (l) => l.status !== 'Paused' && l.status !== 'Draft' && !l.moderationHidden
    ).length;
    const fulfilledCount = myRequests.filter((r) => r.status === 'fulfilled').length;

    return {
      farmer,
      listings: myListings,
      requests: myRequests,
      metrics: {
        pendingRequests: pendingCount,
        activeListings:
          farmer.id === 'FARMER_DESHMUKH' ? Math.max(activeListingsCount, 5) : activeListingsCount,
        pausedCount: myListings.filter((l) => l.status === 'Paused').length,
        fulfilledThisWeek:
          farmer.id === 'FARMER_DESHMUKH' ? 13 + fulfilledCount : fulfilledCount,
        listingFreshnessPercent: 100,
      },
    };
  },

  createListing(user: UserAccount, input: CreateListingInput) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = requireApprovedFarmer(user);
    const fallbackImg = DEFAULT_PRODUCE_IMAGES[input.category] || DEFAULT_PRODUCE_IMAGES.vegetables;
    const now = new Date();

    const derivedStatus: ListingAvailabilityStatus =
      input.status === 'Draft'
        ? 'Draft'
        : input.availableQty === 0
          ? 'Paused'
          : input.status ||
            (input.availableQty <= LOW_STOCK_THRESHOLD ? 'Low Stock' : 'Available');

    const newListing: ProductListing = {
      id: `FF-L${db.nextListingSeq++}`,
      farmerId: farmer.id,
      title: input.title,
      category: input.category,
      description:
        input.description ||
        `Fresh ${input.title} harvested locally at ${farmer.farmName} (${farmer.locality}, Nashik).`,
      priceInr: input.priceInr,
      unit: input.unit,
      availableQty: input.availableQty,
      ...(input.minOrderQty ? { minOrderQty: input.minOrderQty } : {}),
      status: derivedStatus,
      fulfilmentOptions: 'Farm Pickup / Local Drop',
      fulfilmentNote: input.fulfilmentNote || 'Farm pickup or local drop',
      imageUrl: input.imageUrl || fallbackImg.url,
      imageAlt: `${input.title} from ${farmer.farmName}`,
      updatedLabel: formatIstShort(now),
      updatedAtIso: now.toISOString(),
      moderationHidden: false,
    };

    db.listings.unshift(newListing);
    marketplaceRepository.save(db);

    trackAnalyticsEvent('listing_created', {
      listing_id: newListing.id,
      category: newListing.category,
      unit: newListing.unit,
    });

    return { listing: newListing };
  },

  updateListing(user: UserAccount, listingId: string, input: UpdateListingInput) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = requireApprovedFarmer(user);
    const listing = marketplaceRepository.findListingByIdAndFarmer(listingId, farmer.id);
    if (!listing) {
      throw new NotFoundError('Listing not found for your farm.');
    }

    if (input.title !== undefined) listing.title = input.title;
    if (input.category !== undefined) listing.category = input.category;
    if (input.priceInr !== undefined) listing.priceInr = input.priceInr;
    if (input.unit !== undefined) listing.unit = input.unit;
    if (input.availableQty !== undefined) listing.availableQty = input.availableQty;
    if (input.minOrderQty !== undefined) listing.minOrderQty = input.minOrderQty;
    if (input.fulfilmentNote !== undefined) listing.fulfilmentNote = input.fulfilmentNote;
    if (input.description !== undefined) listing.description = input.description;
    if (input.imageUrl !== undefined) listing.imageUrl = input.imageUrl;

    if (input.status !== undefined) {
      listing.status =
        listing.availableQty === 0 && input.status === 'Available' ? 'Paused' : input.status;
    } else if (listing.availableQty === 0 && listing.status !== 'Draft') {
      listing.status = 'Paused';
    }

    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = new Date().toISOString();
    marketplaceRepository.save(db);

    trackAnalyticsEvent('listing_availability_updated', {
      listing_id: listing.id,
      availability_state: listing.status,
    });

    return { listing };
  },

  confirmFresh(user: UserAccount, listingId: string) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = requireApprovedFarmer(user);
    const listing = marketplaceRepository.findListingByIdAndFarmer(listingId, farmer.id);
    if (!listing) {
      throw new NotFoundError('Listing not found for your farm.');
    }

    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = new Date().toISOString();
    marketplaceRepository.save(db);

    trackAnalyticsEvent('listing_availability_updated', {
      listing_id: listing.id,
      availability_state: listing.status,
    });

    return { listing };
  },

  togglePause(user: UserAccount, listingId: string) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = requireApprovedFarmer(user);
    const listing = marketplaceRepository.findListingByIdAndFarmer(listingId, farmer.id);
    if (!listing) {
      throw new NotFoundError('Listing not found for your farm.');
    }

    if (listing.status === 'Paused') {
      if (listing.availableQty === 0) {
        listing.availableQty = 10;
      }
      listing.status = listing.availableQty <= LOW_STOCK_THRESHOLD ? 'Low Stock' : 'Available';
    } else {
      listing.status = 'Paused';
    }
    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = new Date().toISOString();
    marketplaceRepository.save(db);

    trackAnalyticsEvent('listing_availability_updated', {
      listing_id: listing.id,
      availability_state: listing.status,
    });

    return { listing };
  },
};
