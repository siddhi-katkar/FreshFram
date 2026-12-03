import { useEffect, useState } from 'react';
import {
  confirmListingFresh,
  decidePurchaseRequest,
  fetchFarmerDashboard,
  fulfilPurchaseRequest,
  switchDemoAccount,
  toggleListingPause,
  type FarmerDashboardResponse,
} from '../api';
import { FarmerApprovalBadge, ListingStatusBadge } from '../components/StatusBadge';
import type { AppScreen, FarmerProfile, UserAccount } from '../types';

interface FarmerDashboardProps {
  currentUser: UserAccount | null;
  farmerProfile: FarmerProfile | null;
  onNavigate: (
    screen: AppScreen,
    opts?: { listingId?: string; editListingId?: string }
  ) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
  onAuthenticated: (user: UserAccount | null, farmerProfile: FarmerProfile | null) => void;
}

export function FarmerDashboard({
  currentUser,
  farmerProfile,
  onNavigate,
  onOpenAuth,
  onAuthenticated,
}: FarmerDashboardProps) {
  const [data, setData] = useState<FarmerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const isFarmer = currentUser?.role === 'farmer';

  async function loadDashboard() {
    if (!isFarmer) {
      setData(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchFarmerDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Farmer Portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [currentUser?.id, farmerProfile?.approvalStatus]);

  async function handleQuickDemoFarmer(userId: string) {
    setError('');
    try {
      const res = await switchDemoAccount(userId);
      onAuthenticated(res.user, res.farmerProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    }
  }

  async function handleDecideRequest(reqId: string, decision: 'accept' | 'decline') {
    setBusyId(reqId);
    setError('');
    setActionMsg('');
    try {
      await decidePurchaseRequest(reqId, {
        decision,
        fulfilmentDetails:
          decision === 'accept'
            ? `${data?.farmer.locality || 'Panchavati'} Farm Shed • Today, 5:00 PM – 6:30 PM IST • Pay at pickup`
            : undefined,
        reason:
          decision === 'decline'
            ? 'Requested quantity unavailable in today’s harvest.'
            : undefined,
      });
      setActionMsg(
        decision === 'accept'
          ? `Request #${reqId} confirmed and stock updated.`
          : `Request #${reqId} declined.`
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleFulfilRequest(reqId: string) {
    setBusyId(reqId);
    setError('');
    try {
      await fulfilPurchaseRequest(reqId);
      setActionMsg(`Request #${reqId} marked fulfilled.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark fulfilled.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmFresh(listingId: string) {
    setBusyId(listingId);
    setError('');
    try {
      await confirmListingFresh(listingId);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm freshness.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleTogglePause(listingId: string) {
    setBusyId(listingId);
    setError('');
    try {
      await toggleListingPause(listingId);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not toggle listing status.');
    } finally {
      setBusyId(null);
    }
  }

  const activeFarmer = data?.farmer || farmerProfile;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Farmer App Shell Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-3 flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="flex items-center gap-gutter-sm text-left"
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
                  Farmer Portal
                </span>
              </div>
            </button>

            {activeFarmer && activeFarmer.approvalStatus === 'approved' && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm">
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  verified
                </span>
                <span>Approved Seller: {activeFarmer.farmName.replace(' Farm', '')}</span>
              </span>
            )}
          </div>

          <nav aria-label="Farmer navigation" className="flex items-center gap-gutter-md">
            <button
              type="button"
              aria-current="page"
              onClick={() => onNavigate('farmer-dashboard')}
              className="font-body text-label-lg text-light-primary border-b-2 border-light-primary py-1 whitespace-nowrap"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('listing-editor')}
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1 whitespace-nowrap"
            >
              Listing Editor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
            >
              Customer View
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('switch')}
              className="px-2.5 py-1.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant whitespace-nowrap"
            >
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
        {!isFarmer ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md max-w-2xl mx-auto w-full">
            <div className="flex items-center gap-gutter-sm text-light-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                lock_person
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Farmer Portal Access Required
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You are currently signed in as{' '}
              <strong>{currentUser ? `${currentUser.name} (${currentUser.role})` : 'Guest'}</strong>.
              Seller dashboards and listing controls are restricted to authenticated Nashik farmer accounts.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-sm pt-2">
              <button
                type="button"
                onClick={() => handleQuickDemoFarmer('USER_DESHMUKH')}
                className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
              >
                Sign in as Deshmukh Krishi Farm
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register-farmer')}
                className="px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
              >
                Register New Farm
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('switch')}
                className="px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-lg hover:bg-light-surface-variant"
              >
                Choose Another Account
              </button>
            </div>
          </section>
        ) : loading && !data ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Loading Farmer Dashboard...
            </p>
          </div>
        ) : activeFarmer && activeFarmer.approvalStatus !== 'approved' ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md max-w-2xl mx-auto w-full">
            <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
              <div>
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  {activeFarmer.farmName} — {activeFarmer.locality}
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Owner: {activeFarmer.ownerName} • Primary produce: {activeFarmer.primaryProduce}
                </p>
              </div>
              <FarmerApprovalBadge status={activeFarmer.approvalStatus} />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {activeFarmer.approvalStatus === 'pending'
                ? 'Your farmer onboarding application is currently pending review by FreshFram Nashik Operations. Public produce listings cannot be published until your seller profile is approved.'
                : `Your seller account status is ${activeFarmer.approvalStatus}. ${
                    activeFarmer.reviewReason ? `Reason: ${activeFarmer.reviewReason}` : ''
                  }`}
            </p>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onOpenAuth('switch')}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
              >
                Switch Account / Open Admin Review
              </button>
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg"
              >
                Back to Marketplace
              </button>
            </div>
          </section>
        ) : (
          data && (
            <>
              {/* Top Action & Summary Row */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    {data.farmer.farmName} — {data.farmer.locality}
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Manage incoming customer purchase requests and keep today’s harvest stock current.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('listing-editor')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container shrink-0 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add
                  </span>
                  <span>Create New Listing</span>
                </button>
              </div>

              {error && (
                <div className="rounded border border-light-error bg-light-error-container px-4 py-3 font-body text-body-md text-light-on-error-container">
                  {error}
                </div>
              )}

              {actionMsg && (
                <div className="rounded border border-light-primary bg-light-surface-variant px-4 py-3 font-body text-body-md text-light-primary font-semibold">
                  {actionMsg}
                </div>
              )}

              {/* Glanceable Farmer Metrics */}
              <section aria-label="Selling metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Pending Requests
                  </span>
                  <span className="font-mono text-headline-md text-light-secondary tabular-nums">
                    {data.metrics.pendingRequests}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Awaiting your response
                  </span>
                </div>
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Active Listings
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums">
                    {data.metrics.activeListings}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {data.metrics.pausedCount} paused
                  </span>
                </div>
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Fulfilled This Week
                  </span>
                  <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                    {data.metrics.fulfilledThisWeek}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Nashik local orders
                  </span>
                </div>
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Listing Freshness
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums">
                    {data.metrics.listingFreshnessPercent}%
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Confirmed within 24h
                  </span>
                </div>
              </section>

              {/* Incoming Purchase Requests Queue */}
              <section aria-labelledby="incoming-heading" className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="incoming-heading" className="font-headline text-headline-md text-light-on-surface">
                    Incoming Purchase Requests
                  </h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Respond promptly so buyers know pickup or drop times
                  </span>
                </div>

                {data.requests.length === 0 ? (
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg text-center">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No customer purchase requests yet. Keep your listings fresh so Nashik buyers can discover your harvest.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                    {data.requests.map((req) => {
                      const unitPlural =
                        req.unitSnapshot === 'bunch' && req.quantity !== 1
                          ? 'bunches'
                          : req.unitSnapshot;
                      return (
                        <article
                          key={req.id}
                          className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md"
                        >
                          <div className="flex items-start justify-between gap-gutter-sm">
                            <div>
                              <div className="flex items-center gap-gutter-sm">
                                <span className="font-mono text-label-md text-light-on-surface-variant tabular-nums">
                                  #{req.id}
                                </span>
                                {req.status === 'pending' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                                      schedule
                                    </span>
                                    <span>Pending Action</span>
                                  </span>
                                )}
                                {req.status === 'accepted' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm">
                                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                                      check_circle
                                    </span>
                                    <span>Confirmed</span>
                                  </span>
                                )}
                                {req.status === 'fulfilled' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface font-body text-label-sm">
                                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                                      task_alt
                                    </span>
                                    <span>Fulfilled</span>
                                  </span>
                                )}
                                {(req.status === 'declined' || req.status === 'cancelled') && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm">
                                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                                      cancel
                                    </span>
                                    <span>{req.status === 'declined' ? 'Declined' : 'Cancelled'}</span>
                                  </span>
                                )}
                              </div>
                              <h3 className="font-body text-title-lg text-light-on-surface mt-1">
                                {req.listingTitleSnapshot} — {req.quantity} {unitPlural}
                              </h3>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                Customer: {req.customerNameSnapshot} • {req.customerAreaSnapshot} •{' '}
                                {req.createdAtLabel}
                              </p>
                            </div>
                            <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
                              ₹{req.totalInrSnapshot}
                            </span>
                          </div>

                          <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-sm">
                            Customer note: “{req.customerNote}”
                          </p>

                          {req.status === 'pending' && (
                            <div className="flex items-center gap-gutter-sm">
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => handleDecideRequest(req.id, 'accept')}
                                className="flex-1 px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                              >
                                Accept &amp; Confirm Pickup
                              </button>
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => handleDecideRequest(req.id, 'decline')}
                                className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-lg hover:bg-light-error-container disabled:opacity-60"
                              >
                                Decline
                              </button>
                            </div>
                          )}

                          {req.status === 'accepted' && (
                            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                              <span className="font-body text-body-sm text-light-primary font-semibold">
                                Fulfilment instructions sent to customer.
                              </span>
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => handleFulfilRequest(req.id)}
                                className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-body text-label-md hover:bg-light-primary-container disabled:opacity-60"
                              >
                                Mark Fulfilled
                              </button>
                            </div>
                          )}

                          {req.status === 'declined' && (
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              Declined • Customer notified.
                            </span>
                          )}

                          {req.status === 'fulfilled' && (
                            <span className="font-body text-body-sm text-light-primary">
                              Order fulfilled and recorded in history.
                            </span>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* My Listings Ledger Table */}
              <section aria-labelledby="listings-heading" className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <h2 id="listings-heading" className="font-headline text-headline-md text-light-on-surface">
                    My Produce Listings
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('listing-editor')}
                    className="font-body text-label-md text-light-primary hover:underline"
                  >
                    + Add Listing
                  </button>
                </div>

                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                          Produce
                        </th>
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                          Price / Unit
                        </th>
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                          Stock
                        </th>
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                          Status
                        </th>
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                          Freshness
                        </th>
                        <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {data.listings.map((item) => {
                        const isPaused = item.status === 'Paused';
                        const unitPlural =
                          item.unit === 'bunch' && item.availableQty !== 1 ? 'bunches' : item.unit;

                        return (
                          <tr key={item.id}>
                            <td className="px-gutter-md py-3 font-body text-title-md text-light-on-surface">
                              {item.title}
                              {item.moderationHidden && (
                                <span className="ml-2 font-body text-label-sm text-light-error">
                                  (Hidden by Ops)
                                </span>
                              )}
                            </td>
                            <td className="px-gutter-md py-3 font-mono text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                              ₹{item.priceInr} / {item.unit}
                            </td>
                            <td className="px-gutter-md py-3 font-mono text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                              {item.availableQty} {unitPlural}
                            </td>
                            <td className="px-gutter-md py-3">
                              <ListingStatusBadge status={item.status} />
                            </td>
                            <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                              {item.updatedLabel}
                            </td>
                            <td className="px-gutter-md py-3 text-right">
                              <div className="inline-flex items-center gap-gutter-sm">
                                <button
                                  type="button"
                                  disabled={busyId === item.id}
                                  onClick={() => handleConfirmFresh(item.id)}
                                  className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low text-light-primary font-body text-label-sm hover:bg-light-surface-variant whitespace-nowrap"
                                >
                                  {item.updatedLabel === 'Confirmed Just Now (IST)'
                                    ? 'Confirmed'
                                    : 'Confirm Fresh'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === item.id}
                                  onClick={() => handleTogglePause(item.id)}
                                  className={`px-2.5 py-1 rounded border border-light-outline-variant font-body text-label-sm whitespace-nowrap ${
                                    isPaused
                                      ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                                      : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                                  }`}
                                >
                                  {isPaused ? 'Resume' : 'Pause'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate('listing-editor', { editListingId: item.id })
                                  }
                                  className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
                                >
                                  Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-low mt-auto">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            FreshFram Farmer Portal • Approved Nashik Growers
          </p>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="font-body text-label-md text-light-primary hover:underline"
            >
              Customer Marketplace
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
    </div>
  );
}
