import { useEffect, useState, type FormEvent } from 'react';
import { createPurchaseRequest, fetchMarketplace } from '../api';
import { ProduceImage } from '../components/ProduceImage';
import { ListingStatusBadge } from '../components/StatusBadge';
import type {
  AppScreen,
  FarmerProfile,
  ProduceCategory,
  ProductListing,
  UserAccount,
} from '../types';

const NASHIK_AREAS = [
  'Gangapur Road, Nashik',
  'Panchavati, Nashik',
  'Nashik Road',
  'Dindori Road, Nashik',
];

const CATEGORY_TABS: Array<{ id: 'all' | ProduceCategory; label: string }> = [
  { id: 'all', label: 'All Produce' },
  { id: 'vegetables', label: 'Vegetables' },
  { id: 'fruits', label: 'Fruits' },
  { id: 'leafy', label: 'Leafy Greens' },
  { id: 'grains', label: 'Grains' },
];

interface CustomerBrowseProps {
  currentUser: UserAccount | null;
  activeRequestCount: number;
  initialFarmerFilter?: string;
  onNavigate: (screen: AppScreen, opts?: { listingId?: string; farmerFilter?: string }) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
  onRequestCreated: () => void;
}

export function CustomerBrowse({
  currentUser,
  activeRequestCount,
  initialFarmerFilter = '',
  onNavigate,
  onOpenAuth,
  onRequestCreated,
}: CustomerBrowseProps) {
  const [selectedArea, setSelectedArea] = useState(
    currentUser?.serviceArea || 'Gangapur Road, Nashik'
  );
  const [areaModalOpen, setAreaModalOpen] = useState(false);

  const [activeCategory, setActiveCategory] = useState<'all' | ProduceCategory>('all');
  const [activeFarmer, setActiveFarmer] = useState(initialFarmerFilter);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [listings, setListings] = useState<ProductListing[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [stats, setStats] = useState({ activeGrowersCount: 18, freshnessPercent: 94 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Purchase Request modal state
  const [modalListing, setModalListing] = useState<ProductListing | null>(null);
  const [reqQty, setReqQty] = useState(2);
  const [reqNote, setReqNote] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqError, setReqError] = useState('');
  const [createdRequestId, setCreatedRequestId] = useState('');

  useEffect(() => {
    setActiveFarmer(initialFarmerFilter);
  }, [initialFarmerFilter]);

  async function loadMarketplace() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMarketplace({
        category: activeCategory,
        farmer: activeFarmer,
        q: searchQuery,
      });
      setListings(data.listings);
      setFarmers(data.farmers);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Nashik marketplace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMarketplace();
  }, [activeCategory, activeFarmer, searchQuery]);

  function openQuickRequest(item: ProductListing) {
    if (!currentUser) {
      onOpenAuth('switch');
      return;
    }
    setModalListing(item);
    setReqQty(Math.min(item.minOrderQty || 2, Math.max(1, item.availableQty)));
    setReqNote('');
    setReqError('');
    setCreatedRequestId('');
    setIdempotencyKey(`req-${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  }

  async function handleQuickRequestSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modalListing) return;
    setReqError('');
    setSubmittingReq(true);
    try {
      const res = await createPurchaseRequest({
        listingId: modalListing.id,
        quantity: reqQty,
        customerNote: reqNote,
        idempotencyKey,
      });
      setCreatedRequestId(res.request.id);
      onRequestCreated();
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'Unable to submit purchase request.');
    } finally {
      setSubmittingReq(false);
    }
  }

  function handleResetFilters() {
    setActiveCategory('all');
    setActiveFarmer('');
    setSearchInput('');
    setSearchQuery('');
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Application Header (Customer Shell) */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-3 flex flex-wrap items-center justify-between gap-gutter-md">
          {/* Brand + Area Selector */}
          <div className="flex items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => {
                handleResetFilters();
                onNavigate('browse');
              }}
              className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  agriculture
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-surface leading-none whitespace-nowrap">
                  FreshFram
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Nashik Pilot
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAreaModalOpen(true)}
              className="hidden sm:inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-low text-light-primary border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                location_on
              </span>
              <span>{selectedArea}</span>
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                expand_more
              </span>
            </button>
          </div>

          {/* Searchbar */}
          <div className="order-3 lg:order-2 w-full lg:w-96">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setSearchQuery(searchInput.trim());
              }}
              className="flex items-center w-full bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary"
            >
              <input
                type="search"
                aria-label="Search produce or farmers in Nashik"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setSearchQuery(e.target.value.trim());
                }}
                placeholder="Search tomatoes, grapes, methi, or farm..."
                className="w-full px-3 py-1.5 bg-transparent border-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-0"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="px-3 py-1.5 text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low border-l border-light-outline-variant transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">search</span>
              </button>
            </form>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="order-2 lg:order-3 flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              aria-current="page"
              className="font-body text-label-lg text-light-primary border-b-2 border-light-primary py-1 whitespace-nowrap"
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="inline-flex items-center gap-1.5 font-body text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1 whitespace-nowrap"
            >
              <span>My Requests</span>
              <span
                role="status"
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums"
              >
                {activeRequestCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
              className="inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap"
            >
              Farmer Portal
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('switch')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant whitespace-nowrap"
              title="Switch user or sign in"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                person
              </span>
              <span className="hidden xl:inline max-w-[110px] truncate">
                {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {/* Compact Local Market Header & Service Area Notice */}
        <section
          aria-labelledby="market-heading"
          className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm">
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  verified
                </span>
                <span>Nashik Direct Harvest</span>
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Wednesday, 3 Dec 2026 • Prices in INR
              </span>
            </div>
            <h1
              id="market-heading"
              className="font-headline text-headline-lg text-light-on-surface text-balance"
            >
              Today’s verified farm produce in Nashik
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
              Browse live harvest quantities from approved local growers. Send a purchase request and confirm pickup or delivery directly with the farmer.
            </p>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0 bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm">
            <div className="flex flex-col">
              <span className="font-body text-label-sm text-light-on-surface-variant">Active Growers</span>
              <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                {stats.activeGrowersCount} Farms
              </span>
            </div>
            <div className="w-px h-7 bg-light-outline-variant" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="font-body text-label-sm text-light-on-surface-variant">Freshness Check</span>
              <span className="font-mono text-title-md text-light-primary tabular-nums">
                {stats.freshnessPercent}% Today
              </span>
            </div>
          </div>
        </section>

        {/* Verified Nashik Farmers Spotlight Strip */}
        <section aria-labelledby="farmers-strip-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2 id="farmers-strip-heading" className="font-headline text-headline-md text-light-on-surface">
              Approved farmers near {selectedArea.replace(', Nashik', '')}
            </h2>
            {activeFarmer && (
              <button
                type="button"
                onClick={() => setActiveFarmer('')}
                className="font-body text-label-md text-light-primary hover:underline"
              >
                Show all farmers
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {farmers.map((farmer) => {
              const selected = activeFarmer === farmer.farmName;
              return (
                <button
                  key={farmer.id}
                  type="button"
                  onClick={() => setActiveFarmer(selected ? '' : farmer.farmName)}
                  className={`text-left border rounded p-gutter-md flex flex-col justify-between gap-gutter-xs hover:border-light-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary h-full ${
                    selected
                      ? 'border-light-primary bg-light-surface-variant'
                      : 'bg-light-surface-container-lowest border-light-outline-variant'
                  }`}
                >
                  <div className="flex items-start justify-between gap-gutter-sm w-full">
                    <div>
                      <h3 className="font-body text-title-md text-light-on-surface">{farmer.farmName}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {farmer.locality} • {farmer.distanceKm} km
                      </p>
                    </div>
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary shrink-0"
                      aria-hidden="true"
                    >
                      verified
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-xs border-t border-light-surface-container w-full">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {farmer.primaryProduce}
                    </span>
                    <span className="font-mono text-label-sm text-light-primary tabular-nums whitespace-nowrap">
                      {farmer.activeListingsCount} listings
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Category Shelf & Produce Ledger Grid */}
        <section aria-labelledby="catalogue-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter by produce category">
              {CATEGORY_TABS.map((cat) => {
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-body text-label-md transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-gutter-md shrink-0">
              <h2 id="catalogue-heading" className="sr-only">
                Produce listings
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Showing {listings.length} {listings.length === 1 ? 'listing' : 'listings'}
              </span>
            </div>
          </div>

          {error && (
            <div className="bg-light-error-container border border-light-error rounded p-gutter-md flex items-center justify-between gap-gutter-sm">
              <p className="font-body text-body-md text-light-on-error-container">{error}</p>
              <button
                type="button"
                onClick={loadMarketplace}
                className="px-3 py-1.5 rounded bg-light-error text-light-on-error font-body text-label-md"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-light-surface-container" />
                  <div className="p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="h-4 bg-light-surface-container rounded w-2/3" />
                    <div className="h-5 bg-light-surface-container rounded w-3/4" />
                    <div className="h-9 bg-light-surface-container rounded w-full mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-headline-lg text-light-on-surface-variant"
                aria-hidden="true"
              >
                inventory_2
              </span>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                No matching listings in this area
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md mx-auto">
                Try clearing your search or category filter to view all available produce from verified Nashik farmers.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
              {listings.map((item) => {
                const isPaused = item.status === 'Paused' || item.availableQty <= 0;
                const unitPlural =
                  item.unit === 'bunch' && item.availableQty !== 1 ? 'bunches' : item.unit;

                return (
                  <article
                    key={item.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col justify-between h-full"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onNavigate('detail', { listingId: item.id })}
                        className="aspect-[4/3] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        <ProduceImage
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          className={`w-full h-full object-cover ${isPaused ? 'grayscale-[40%]' : ''}`}
                        />
                      </button>
                      <div className="p-gutter-md flex flex-col gap-gutter-sm">
                        <header className="flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between gap-gutter-xs">
                            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                              {item.farmerName} • {item.farmerLocality}
                            </p>
                            <ListingStatusBadge status={isPaused ? 'Paused' : item.status} />
                          </div>
                          <h3 className="font-body text-title-md text-light-on-surface">
                            <button
                              type="button"
                              onClick={() => onNavigate('detail', { listingId: item.id })}
                              className="text-left hover:text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
                            >
                              {item.title}
                            </button>
                          </h3>
                        </header>
                        <div className="flex items-baseline justify-between pt-1.5 border-t border-light-surface-container">
                          <span
                            className={`font-mono text-mono-md tabular-nums ${
                              isPaused ? 'text-light-on-surface-variant' : 'text-light-on-surface'
                            }`}
                          >
                            ₹{item.priceInr} / {item.unit}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                            {isPaused
                              ? `0 ${item.unit} available`
                              : `${item.availableQty} ${unitPlural} left`}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {isPaused
                            ? item.fulfilmentNote
                            : `${item.updatedLabel} • ${item.fulfilmentNote}`}
                        </p>
                      </div>
                    </div>
                    <footer className="px-gutter-md pb-gutter-md">
                      {isPaused ? (
                        <button
                          type="button"
                          disabled
                          className="w-full inline-flex items-center justify-center px-3 py-2 rounded bg-light-surface-container-high text-light-on-surface-variant border border-light-outline-variant font-body text-label-lg cursor-not-allowed"
                        >
                          Currently Paused
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openQuickRequest(item)}
                          className="w-full inline-flex items-center justify-center px-3 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors"
                        >
                          Request Produce
                        </button>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-low mt-auto">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            FreshFram Nashik Pilot • Direct farmer-confirmed purchase requests • No online payment required
          </p>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="font-body text-label-md text-light-primary hover:underline"
            >
              My Requests &amp; Support
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              Operations Console
            </button>
          </div>
        </div>
      </footer>

      {/* Nashik Service Area Picker Modal */}
      {areaModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="area-modal-title"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded max-w-sm w-full p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
              <h2 id="area-modal-title" className="font-headline text-headline-md text-light-on-surface">
                Select Nashik Area
              </h2>
              <button
                type="button"
                onClick={() => setAreaModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              {NASHIK_AREAS.map((area) => {
                const isSelected = selectedArea === area;
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      setSelectedArea(area);
                      setAreaModalOpen(false);
                    }}
                    className={`text-left px-3 py-2 rounded border font-body text-label-lg transition-colors ${
                      isSelected
                        ? 'border-light-primary bg-light-surface-variant text-light-primary'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Purchase Request Modal */}
      {modalListing && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h2 id="modal-title" className="font-headline text-headline-md text-light-on-surface">
                  Send Purchase Request
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Direct confirmation with farmer
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalListing(null)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-body text-title-md text-light-on-surface">
                  {modalListing.title}
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums whitespace-nowrap">
                  ₹{modalListing.priceInr} / {modalListing.unit}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {modalListing.farmerName} • Available: {modalListing.availableQty} {modalListing.unit}
              </p>
            </div>

            {createdRequestId ? (
              <div className="flex flex-col gap-gutter-sm py-2">
                <div className="flex items-center gap-gutter-sm text-light-primary">
                  <span className="material-symbols-outlined text-headline-md">check_circle</span>
                  <span className="font-headline text-title-lg">
                    Request Sent (#{createdRequestId})
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Your purchase request ({reqQty} {modalListing.unit} • ₹
                  {reqQty * modalListing.priceInr}) is now pending farmer confirmation. Track status anytime in My Requests.
                </p>
                <div className="flex items-center gap-gutter-sm mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalListing(null);
                      onNavigate('requests');
                    }}
                    className="flex-1 text-center px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
                  >
                    Track in My Requests
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalListing(null)}
                    className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuickRequestSubmit} className="flex flex-col gap-gutter-md">
                {reqError && (
                  <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
                    {reqError}
                  </div>
                )}
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="req-qty" className="font-body text-label-md text-light-on-surface">
                    Requested Quantity ({modalListing.unit}) — max {modalListing.availableQty}
                  </label>
                  <input
                    id="req-qty"
                    type="number"
                    min={1}
                    max={modalListing.availableQty}
                    required
                    value={reqQty}
                    onChange={(e) => setReqQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="req-note" className="font-body text-label-md text-light-on-surface">
                    Preferred Pickup / Fulfilment Note (Optional)
                  </label>
                  <input
                    id="req-note"
                    type="text"
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    placeholder="e.g., Evening pickup around 5:30 PM"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
                <div className="flex items-center justify-between text-body-sm font-body text-light-on-surface-variant border-t border-light-outline-variant pt-gutter-xs">
                  <span>Estimated Total</span>
                  <span className="font-mono text-title-md text-light-primary tabular-nums">
                    ₹{reqQty * modalListing.priceInr}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Next step: The farmer will review availability and confirm pickup or local delivery details.
                </p>
                <div className="flex items-center justify-end gap-gutter-sm pt-1">
                  <button
                    type="button"
                    onClick={() => setModalListing(null)}
                    className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                  >
                    {submittingReq ? 'Sending...' : 'Confirm Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
