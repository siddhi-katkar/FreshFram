import { useEffect, useState } from 'react';
import { cancelPurchaseRequest, fetchCustomerRequests } from '../api';
import { ProduceImage } from '../components/ProduceImage';
import { RequestStatusBadge } from '../components/StatusBadge';
import { SupportModal } from '../components/SupportModal';
import type { AppScreen, PurchaseRequest, RequestStatus, UserAccount } from '../types';

interface MyRequestsProps {
  currentUser: UserAccount | null;
  onNavigate: (screen: AppScreen, opts?: { listingId?: string; farmerFilter?: string }) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
  onRequestsChanged: (activeCount: number) => void;
}

export function MyRequests({
  currentUser,
  onNavigate,
  onOpenAuth,
  onRequestsChanged,
}: MyRequestsProps) {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [supportRef, setSupportRef] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function loadRequests() {
    if (!currentUser) {
      setRequests([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchCustomerRequests();
      setRequests(data.requests);
      const activeCount = data.requests.filter(
        (r) => r.status === 'pending' || r.status === 'accepted'
      ).length;
      onRequestsChanged(activeCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, [currentUser?.id]);

  async function handleCancel(id: string) {
    setCancellingId(id);
    try {
      const res = await cancelPurchaseRequest(id, 'Cancelled by customer');
      const next = requests.map((r) => (r.id === id ? res.request : r));
      setRequests(next);
      const activeCount = next.filter(
        (r) => r.status === 'pending' || r.status === 'accepted'
      ).length;
      onRequestsChanged(activeCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel request.');
    } finally {
      setCancellingId(null);
    }
  }

  const activeBadgeCount = requests.filter(
    (r) => r.status === 'pending' || r.status === 'accepted'
  ).length;

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    accepted: requests.filter((r) => r.status === 'accepted').length,
    fulfilled: requests.filter((r) => r.status === 'fulfilled').length,
  };

  const visibleRequests = requests.filter(
    (r) => statusFilter === 'all' || r.status === statusFilter
  );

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
              aria-current="page"
              onClick={() => onNavigate('requests')}
              className="inline-flex items-center gap-1.5 font-body text-label-lg text-light-primary border-b-2 border-light-primary py-1 whitespace-nowrap"
            >
              <span>My Requests</span>
              <span
                role="status"
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums"
              >
                {activeBadgeCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
              className="inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-container-low transition-colors whitespace-nowrap"
            >
              Farmer Portal
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('switch')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                person
              </span>
              <span className="hidden sm:inline">
                {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              My Purchase Requests
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Track farmer confirmations, view pickup or drop instructions, and manage active requests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Browse Produce</span>
          </button>
        </div>

        {!currentUser ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Sign in to view your purchase requests
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Request records are private to the owning customer account. Sign in with your registered Nashik account to track confirmations.
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('switch')}
              className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg"
            >
              Sign In / Switch Account
            </button>
          </div>
        ) : (
          <>
            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter requests by status">
              <button
                type="button"
                aria-pressed={statusFilter === 'all'}
                onClick={() => setStatusFilter('all')}
                className={`px-3.5 py-1.5 rounded-full font-body text-label-md whitespace-nowrap ${
                  statusFilter === 'all'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                All ({counts.all})
              </button>
              <button
                type="button"
                aria-pressed={statusFilter === 'pending'}
                onClick={() => setStatusFilter('pending')}
                className={`px-3.5 py-1.5 rounded-full font-body text-label-md whitespace-nowrap ${
                  statusFilter === 'pending'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                Pending Farmer ({counts.pending})
              </button>
              <button
                type="button"
                aria-pressed={statusFilter === 'accepted'}
                onClick={() => setStatusFilter('accepted')}
                className={`px-3.5 py-1.5 rounded-full font-body text-label-md whitespace-nowrap ${
                  statusFilter === 'accepted'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                Confirmed ({counts.accepted})
              </button>
              <button
                type="button"
                aria-pressed={statusFilter === 'fulfilled'}
                onClick={() => setStatusFilter('fulfilled')}
                className={`px-3.5 py-1.5 rounded-full font-body text-label-md whitespace-nowrap ${
                  statusFilter === 'fulfilled'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                Fulfilled ({counts.fulfilled})
              </button>
            </div>

            {error && (
              <div className="rounded border border-light-error bg-light-error-container px-4 py-3 font-body text-body-md text-light-on-error-container">
                {error}
              </div>
            )}

            {loading ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Loading your purchase requests...
                </p>
              </div>
            ) : visibleRequests.length === 0 ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  No requests in this view
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Explore today’s harvest from verified Nashik farms to send a purchase request.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('browse')}
                  className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg"
                >
                  Browse Produce
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                {visibleRequests.map((req) => {
                  const unitPlural =
                    req.unitSnapshot === 'bunch' && req.quantity !== 1 ? 'bunches' : req.unitSnapshot;

                  return (
                    <article
                      key={req.id}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md"
                    >
                      <div
                        className={`flex flex-wrap items-start justify-between gap-gutter-md ${
                          req.status !== 'fulfilled'
                            ? 'border-b border-light-surface-container pb-gutter-sm'
                            : ''
                        }`}
                      >
                        <div className="flex items-center gap-gutter-md">
                          <div className="w-14 h-14 rounded overflow-hidden border border-light-outline-variant shrink-0 bg-light-surface-container-low">
                            <ProduceImage
                              src={req.listingImageSnapshot}
                              alt={req.listingTitleSnapshot}
                            />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <span className="font-mono text-label-md text-light-on-surface-variant tabular-nums">
                                #{req.id}
                              </span>
                              <RequestStatusBadge status={req.status} />
                            </div>
                            <h2 className="font-body text-title-lg text-light-on-surface">
                              {req.listingTitleSnapshot} — {req.quantity} {unitPlural}
                            </h2>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {req.farmerNameSnapshot} • {req.farmerLocalitySnapshot} •{' '}
                              {req.status === 'fulfilled'
                                ? req.createdAtLabel
                                : `Requested ${req.createdAtLabel}`}
                            </p>
                          </div>
                        </div>

                        {req.status === 'fulfilled' ? (
                          <div className="flex items-center gap-gutter-md">
                            <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
                              ₹{req.totalInrSnapshot}
                            </span>
                            <button
                              type="button"
                              onClick={() => onNavigate('detail', { listingId: req.listingId })}
                              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-body text-label-md hover:bg-light-primary-container whitespace-nowrap"
                            >
                              Request Again
                            </button>
                          </div>
                        ) : (
                          <div className="text-left sm:text-right">
                            <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
                              ₹{req.totalInrSnapshot}
                            </span>
                            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                              ₹{req.unitPriceInrSnapshot} / {req.unitSnapshot}
                            </p>
                          </div>
                        )}
                      </div>

                      {req.status === 'accepted' && (
                        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                          <div className="flex items-start gap-gutter-sm">
                            <span
                              className="material-symbols-outlined text-title-md text-light-primary mt-0.5"
                              aria-hidden="true"
                            >
                              local_shipping
                            </span>
                            <div>
                              <p className="font-body text-label-md text-light-on-surface">
                                {req.confirmedFulfilmentTitle || `Confirmed Fulfilment: ${req.fulfilmentMethod}`}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant">
                                {req.confirmedFulfilmentDetails}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => setSupportRef(`#${req.id}`)}
                              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container whitespace-nowrap"
                            >
                              Report Issue
                            </button>
                          </div>
                        </div>
                      )}

                      {req.status === 'pending' && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            Next step: Waiting for {req.farmerNameSnapshot} to confirm stock and pickup window.
                          </p>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('detail', { listingId: req.listingId })}
                              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
                            >
                              View Listing
                            </button>
                            <button
                              type="button"
                              disabled={cancellingId === req.id}
                              onClick={() => handleCancel(req.id)}
                              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-md hover:bg-light-error-container whitespace-nowrap disabled:opacity-60"
                            >
                              {cancellingId === req.id ? 'Cancelling...' : 'Cancel Request'}
                            </button>
                          </div>
                        </div>
                      )}

                      {(req.status === 'cancelled' || req.status === 'declined') && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {req.decisionReason ||
                              (req.status === 'cancelled'
                                ? 'Cancelled by customer • Recorded in request history.'
                                : 'Declined by farmer.')}
                          </p>
                          <button
                            type="button"
                            onClick={() => onNavigate('detail', { listingId: req.listingId })}
                            className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container-low self-start sm:self-auto"
                          >
                            View Listing
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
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
              onClick={() => {
                if (!currentUser) {
                  onOpenAuth('switch');
                  return;
                }
                setSupportRef('General');
              }}
              className="font-body text-label-md text-light-primary hover:underline"
            >
              Report an Issue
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
        open={supportRef !== null}
        referenceId={supportRef || 'General'}
        mode="support"
        onClose={() => setSupportRef(null)}
      />
    </div>
  );
}
