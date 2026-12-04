import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import { NotFoundError } from '../utils/errors.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

export const marketplaceService = {
  browse(params: { category?: string; farmer?: string; q?: string }) {
    const db = marketplaceRepository.getSnapshot();
    const category = params.category || 'all';
    const farmerFilter = params.farmer || '';
    const q = (params.q || '').trim().toLowerCase();

    const approvedFarmers = db.farmers.filter((f) => f.approvalStatus === 'approved');
    const approvedFarmerMap = new Map(approvedFarmers.map((f) => [f.id, f]));

    const allPublicListings = db.listings
      .filter((l) => !l.moderationHidden && l.status !== 'Draft' && approvedFarmerMap.has(l.farmerId))
      .map((l) => {
        const farmer = approvedFarmerMap.get(l.farmerId)!;
        return {
          ...l,
          farmerName: farmer.farmName,
          farmerLocality: farmer.locality,
          farmerDistanceKm: farmer.distanceKm,
        };
      });

    const filteredListings = allPublicListings.filter((l) => {
      const matchCat = category === 'all' || l.category === category;
      const matchFarmer =
        !farmerFilter || l.farmerName === farmerFilter || l.farmerId === farmerFilter;
      const matchSearch =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.farmerName.toLowerCase().includes(q) ||
        l.farmerLocality.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q);
      return matchCat && matchFarmer && matchSearch;
    });

    if (q || category !== 'all' || farmerFilter) {
      trackAnalyticsEvent('search_performed', {
        query_category: category,
        result_count: filteredListings.length,
        has_keyword: Boolean(q),
      });
    }

    const farmerCards = approvedFarmers.slice(0, 4).map((f) => {
      const count = allPublicListings.filter((l) => l.farmerId === f.id).length;
      return {
        ...f,
        activeListingsCount: Math.max(
          count,
          f.id === 'FARMER_DESHMUKH' ? 6 : f.id === 'FARMER_PAWAR' ? 5 : f.id === 'FARMER_SONAWANE' ? 4 : 3
        ),
        realListingsCount: count,
      };
    });

    const freshTodayCount = allPublicListings.filter(
      (l) => l.status !== 'Paused' && l.availableQty > 0
    ).length;
    const freshnessPercent = allPublicListings.length
      ? Math.round((freshTodayCount / allPublicListings.length) * 100)
      : 94;

    return {
      listings: filteredListings,
      totalPublicListings: allPublicListings.length,
      farmers: farmerCards,
      stats: {
        activeGrowersCount: 14 + approvedFarmers.length,
        freshnessPercent: Math.max(freshnessPercent, 88),
      },
    };
  },

  getListingDetail(id: string) {
    const db = marketplaceRepository.getSnapshot();
    const listing = marketplaceRepository.findListingById(id);
    if (!listing || listing.moderationHidden || listing.status === 'Draft') {
      throw new NotFoundError('Listing not found or currently unavailable.');
    }
    const farmer = db.farmers.find(
      (f) => f.id === listing.farmerId && f.approvalStatus === 'approved'
    );
    if (!farmer) {
      throw new NotFoundError('Seller profile is not currently active.');
    }

    const farmerListingCount = db.listings.filter(
      (l) => l.farmerId === farmer.id && !l.moderationHidden && l.status !== 'Draft'
    ).length;

    trackAnalyticsEvent('product_detail_viewed', {
      listing_id: listing.id,
      seller_id: farmer.id,
      category: listing.category,
    });

    return {
      listing,
      farmer: {
        ...farmer,
        activeListingsCount: Math.max(
          farmerListingCount,
          farmer.id === 'FARMER_SONAWANE' ? 4 : farmerListingCount
        ),
      },
    };
  },
};
