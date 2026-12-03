import { useEffect, useState, type FormEvent } from 'react';
import { createPurchaseRequest, fetchListingDetail } from '../api';
import { ProduceImage } from '../components/ProduceImage';
import { ListingStatusBadge } from '../components/StatusBadge';
import { SupportModal } from '../components/SupportModal';
import type { AppScreen, FarmerProfile, ProductListing, UserAccount } from '../types';

const CATEGORY_LABELS: Record<string, string> = {
  vegetables: 'Vegetables',
  fruits: 'Fruits',
  leafy: 'Leafy Greens',
  grains: 'Grains',
};

interface ProductDetailProps {
  listingId: string;
  currentUser: UserAccount | null;
  activeRequestCount: number;
  onNavigate: (screen: AppScreen, opts?: { listingId?: string; farmerFilter?: string }) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
  onRequestCreated: () => void;
}

export function ProductDetail({
  listingId,
  currentUser,
  activeRequestCount,
  onNavigate,
  onOpenAuth,
  onRequestCreated,
}: ProductDetailProps) {
  const [listing, setListing] = useState<ProductListing | null>(null);
  const [farmer, setFarmer] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [qty, setQty] = useState(2);
  const [fulfilmentMethod, setFulfilmentMethod] = useState('');
  const [pickupNote, setPickupNote] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedReqId, setConfirmedReqId] = useState('');

  const [issueModalOpen, setIssueModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      setConfirmedReqId('');
      setSubmitError('');
      try {
        const data = await fetchListingDetail(listingId);
        if (!active) return;
        setListing(data.listing);
        setFarmer(data.farmer);
        setQty(Math.min(data.listing.minOrderQty || 2, Math.max(1, data.listing.availableQty)));
        setFulfilmentMethod(`Farm Pickup (${data.farmer.locality})`);
        setIdempotencyKey(`pdp-${data.listing.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load product details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [listingId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!listing) return;
    if (!currentUser) {
      onOpenAuth('switch');
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await createPurchaseRequest({
        listingId: listing.id,
        quantity: qty,
        fulfilmentMethod,
        customerNote: pickupNote,
        idempotencyKey,
      });
      setConfirmedReqId(res.request.id);
      onRequestCreated();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  const isUnavailable = !listing || listing.status === 'Paused' || listing.availableQty <= 0;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Application Header (Customer Shell) */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-3 flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  agriculture
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-surface leading-none">
                  FreshFram
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Nashik Pilot
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Browse</span>
            </button>
          </div>

          <nav aria-label="Primary navigation" className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1 whitespace-nowrap"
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
              className="inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-container-low transition-colors whitespace-nowrap"
            >
              Farmer Portal
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {loading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Loading listing details...
            </p>
          </div>
        ) : error || !listing || !farmer ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-lg text-light-error" aria-hidden="true">
              error_outline
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Listing Unavailable
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {error || 'This listing could not be found or has been moderated.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg"
            >
              Return to Marketplace
            </button>
          </div>
        ) : (
          <>
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant"
            >
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="hover:text-light-primary hover:underline"
              >
                Nashik Marketplace
              </button>
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                chevron_right
              </span>
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="hover:text-light-primary hover:underline"
              >
                {CATEGORY_LABELS[listing.category] || listing.category}
              </button>
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                chevron_right
              </span>
              <span className="text-light-on-surface font-semibold">{listing.title}</span>
            </nav>

            {/* 2-Column Product Detail + Purchase Request Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left Column: Product Media + Details + Farmer Profile */}
              <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden">
                  <div className="aspect-[16/10] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                    <ProduceImage
                      src={listing.imageUrl}
                      alt={listing.imageAlt}
                      className={`w-full h-full object-cover ${isUnavailable ? 'grayscale-[40%]' : ''}`}
                    />
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-md">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <ListingStatusBadge status={isUnavailable ? 'Paused' : listing.status} />
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {CATEGORY_LABELS[listing.category] || listing.category} • Listing #{listing.id}
                        </span>
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {listing.updatedLabel}
                      </span>
                    </div>

                    <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                      {listing.title}
                    </h1>

                    <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                      {listing.description}
                    </p>

                    {/* Key Attributes Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Price &amp; Unit
                        </span>
                        <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
                          ₹{listing.priceInr} / {listing.unit}
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Available Quantity
                        </span>
                        <span className="font-mono text-title-lg text-light-primary tabular-nums">
                          {listing.availableQty} {listing.unit}
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Fulfilment Options
                        </span>
                        <span className="font-body text-title-md text-light-on-surface">
                          {listing.fulfilmentOptions}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Approved Farmer Card */}
                <section
                  aria-labelledby="seller-heading"
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-md">
                      <span className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface-variant text-light-primary shrink-0">
                        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                          storefront
                        </span>
                      </span>
                      <div>
                        <div className="flex items-center gap-gutter-xs">
                          <h2 id="seller-heading" className="font-headline text-headline-md text-light-on-surface">
                            {farmer.farmName}
                          </h2>
                          <span
                            className="material-symbols-outlined text-title-md text-light-primary"
                            aria-label="Verified Farmer"
                          >
                            verified
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {farmer.locality}, Nashik • {farmer.distanceKm} km from Gangapur Road • Approved since{' '}
                          {farmer.approvedSince || 'Oct 2026'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('browse', { farmerFilter: farmer.farmName })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-md hover:bg-light-surface-variant shrink-0 whitespace-nowrap"
                    >
                      View {farmer.activeListingsCount} Listings
                    </button>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {farmer.description}
                  </p>
                  <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {farmer.responseTimeText}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth('switch');
                          return;
                        }
                        setIssueModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-body text-label-md text-light-error hover:underline"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        flag
                      </span>
                      <span>Report listing issue</span>
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Structured Purchase Request Card */}
              <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md sticky top-24">
                <div className="border-b border-light-outline-variant pb-gutter-sm">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Send Purchase Request
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No online payment now. Farmer confirms stock and fulfilment first.
                  </p>
                </div>

                {isUnavailable ? (
                  <div className="bg-light-error-container border border-light-error rounded p-gutter-md flex flex-col gap-gutter-xs">
                    <p className="font-body text-label-lg text-light-on-error-container">
                      Listing Currently Paused
                    </p>
                    <p className="font-body text-body-sm text-light-on-error-container">
                      {listing.fulfilmentNote || 'This produce item has 0 available quantity right now.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('browse')}
                      className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-md self-start"
                    >
                      Browse Available Produce
                    </button>
                  </div>
                ) : confirmedReqId ? (
                  <div className="flex flex-col gap-gutter-md bg-light-surface-variant border border-light-primary rounded p-gutter-md">
                    <div className="flex items-center gap-gutter-sm text-light-primary">
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        check_circle
                      </span>
                      <div>
                        <h3 className="font-headline text-title-lg text-light-on-surface">
                          Request Submitted (#{confirmedReqId})
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Pending confirmation from {farmer.farmName}
                        </p>
                      </div>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface">
                      {qty} {listing.unit} {listing.title} (₹{qty * listing.priceInr}) — {fulfilmentMethod}.
                    </p>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => onNavigate('requests')}
                        className="flex-1 text-center px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
                      >
                        Track in My Requests
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('browse')}
                        className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
                      >
                        Browse More
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                    {submitError && (
                      <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
                        {submitError}
                      </div>
                    )}
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="qty-input" className="font-body text-label-md text-light-on-surface">
                        Quantity ({listing.unit}) — max {listing.availableQty} {listing.unit}
                      </label>
                      <div className="flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                          className="w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-title-lg hover:bg-light-surface-variant"
                        >
                          −
                        </button>
                        <input
                          id="qty-input"
                          type="number"
                          min={1}
                          max={listing.availableQty}
                          value={qty}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (isNaN(val) || val < 1) setQty(1);
                            else if (val > listing.availableQty) setQty(listing.availableQty);
                            else setQty(val);
                          }}
                          required
                          className="w-24 text-center rounded border border-light-outline-variant bg-light-surface-container-lowest py-2 font-mono text-title-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                        />
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setQty((prev) => Math.min(listing.availableQty, prev + 1))}
                          className="w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-title-lg hover:bg-light-surface-variant"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="fulfilment-select"
                        className="font-body text-label-md text-light-on-surface"
                      >
                        Preferred Fulfilment Method
                      </label>
                      <select
                        id="fulfilment-select"
                        value={fulfilmentMethod}
                        onChange={(e) => setFulfilmentMethod(e.target.value)}
                        className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      >
                        <option value={`Farm Pickup (${farmer.locality})`}>
                          Farm Pickup ({farmer.locality})
                        </option>
                        <option value="Local Drop (Gangapur / Panchavati)">
                          Local Drop (Gangapur / Panchavati)
                        </option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="pickup-note" className="font-body text-label-md text-light-on-surface">
                        Preferred Time / Note for Farmer
                      </label>
                      <input
                        id="pickup-note"
                        type="text"
                        value={pickupNote}
                        onChange={(e) => setPickupNote(e.target.value)}
                        placeholder="e.g., Today around 5:30 PM IST"
                        className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                    </div>

                    {/* Request Summary Box */}
                    <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-body-sm text-light-on-surface-variant">Seller</span>
                        <span className="font-body text-label-md text-light-on-surface">
                          {farmer.farmName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          Item &amp; Unit
                        </span>
                        <span className="font-mono text-body-sm text-light-on-surface tabular-nums">
                          {qty} {listing.unit} × ₹{listing.priceInr} / {listing.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant">
                        <span className="font-body text-label-md text-light-on-surface">
                          Estimated Total (INR)
                        </span>
                        <span className="font-mono text-title-lg text-light-primary tabular-nums">
                          ₹{qty * listing.priceInr}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors disabled:opacity-60"
                    >
                      {submitting ? 'Submitting Request...' : 'Submit Purchase Request'}
                    </button>
                  </form>
                )}
              </aside>
            </div>
          </>
        )}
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
              My Requests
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

      <SupportModal
        open={issueModalOpen}
        referenceId={listing ? `#${listing.id} (${listing.title})` : 'Listing'}
        mode="listing-issue"
        onClose={() => setIssueModalOpen(false)}
      />
    </div>
  );
}
