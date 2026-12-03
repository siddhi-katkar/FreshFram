import { useEffect, useState } from 'react';
import {
  decideFarmerApplication,
  fetchAdminOverview,
  moderateListing,
  resolveSupportCase,
  switchDemoAccount,
  type AdminOverviewResponse,
} from '../api';
import { FarmerApprovalBadge, RequestStatusBadge } from '../components/StatusBadge';
import type { AppScreen, FarmerProfile, UserAccount } from '../types';

interface AdminConsoleProps {
  currentUser: UserAccount | null;
  onNavigate: (screen: AppScreen) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
  onAuthenticated: (user: UserAccount | null, farmerProfile: FarmerProfile | null) => void;
}

export function AdminConsole({
  currentUser,
  onNavigate,
  onOpenAuth,
  onAuthenticated,
}: AdminConsoleProps) {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'farmers' | 'listings' | 'support' | 'audit'>('farmers');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'suspended'>('all');

  const isAdmin = currentUser?.role === 'admin';

  async function loadOverview() {
    if (!isAdmin) {
      setData(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Operations Console.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, [currentUser?.id]);

  async function handleAdminQuickSignIn() {
    setError('');
    try {
      const res = await switchDemoAccount('ADMIN_PRIYA');
      onAuthenticated(res.user, res.farmerProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in as Admin.');
    }
  }

  async function handleFarmerDecision(
    farmerId: string,
    decision: 'approved' | 'rejected' | 'suspended' | 'reactivated'
  ) {
    setBusyId(farmerId);
    setError('');
    try {
      await decideFarmerApplication(farmerId, decision, reasonDraft.trim() || undefined);
      setReasonDraft('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update farmer status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleModerateListing(listingId: string, hidden: boolean) {
    setBusyId(listingId);
    setError('');
    try {
      await moderateListing(
        listingId,
        hidden,
        hidden ? 'Pending freshness confirmation' : 'Verified fresh stock'
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation action failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleResolveCase(caseId: string) {
    setBusyId(caseId);
    setError('');
    try {
      await resolveSupportCase(caseId, 'Coordinated with farmer & customer via Nashik Ops.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resolve support case.');
    } finally {
      setBusyId(null);
    }
  }

  const sortedFarmers = data
    ? [...data.farmers]
        .filter((f) => statusFilter === 'all' || f.approvalStatus === statusFilter)
        .sort((a, b) => {
          if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
          if (a.approvalStatus !== 'pending' && b.approvalStatus === 'pending') return 1;
          return a.farmName.localeCompare(b.farmName);
        })
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Admin Shell Header */}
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
                  admin_panel_settings
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-surface leading-none">
                  FreshFram
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Operations Console
                </span>
              </div>
            </button>
          </div>

          <nav aria-label="Admin navigation" className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
            >
              Customer View
            </button>
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
            >
              Farmer Portal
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {!isAdmin ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md max-w-2xl mx-auto w-full">
            <div className="flex items-center gap-gutter-sm text-light-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                admin_panel_settings
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Operations Console Authorization Required
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Only authorized FreshFram Operations staff can inspect farmer applications, moderate listings, and view append-only audit logs.
            </p>
            {error && (
              <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
                {error}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={handleAdminQuickSignIn}
                className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
              >
                Sign in as Ops Admin (ops.priya@freshfram)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg"
              >
                Return to Marketplace
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="border-b border-light-outline-variant pb-gutter-md">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                Nashik Pilot Operations &amp; Trust
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Review farmer onboarding applications, moderate listings, resolve support cases, and inspect audit events.
              </p>
            </div>

            {error && (
              <div className="rounded border border-light-error bg-light-error-container px-4 py-3 font-body text-body-md text-light-on-error-container">
                {error}
              </div>
            )}

            {loading && !data ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Loading Operations Console...
                </p>
              </div>
            ) : (
              data && (
                <>
                  {/* Operational KPIs */}
                  <section aria-label="Operational metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Approved Farmers
                      </span>
                      <span className="font-mono text-headline-md text-light-primary tabular-nums">
                        {data.kpis.approvedFarmers}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Target: 20 in pilot
                      </span>
                    </div>
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Pending Applications
                      </span>
                      <span className="font-mono text-headline-md text-light-secondary tabular-nums">
                        {data.kpis.pendingApplications}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Awaiting verification
                      </span>
                    </div>
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Active Listings
                      </span>
                      <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                        {data.kpis.activeListings}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        94% freshness rate
                      </span>
                    </div>
                    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Open Support Cases
                      </span>
                      <span className="font-mono text-headline-md text-light-error tabular-nums">
                        {data.kpis.openSupportCases}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Assigned to Nashik Ops
                      </span>
                    </div>
                  </section>

                  {/* Admin Section Tabs */}
                  <div
                    className="flex flex-wrap items-center gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm"
                    role="tablist"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'farmers'}
                      onClick={() => setActiveTab('farmers')}
                      className={`px-4 py-2 rounded font-body text-label-lg whitespace-nowrap ${
                        activeTab === 'farmers'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      Farmer Applications
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'listings'}
                      onClick={() => setActiveTab('listings')}
                      className={`px-4 py-2 rounded font-body text-label-lg whitespace-nowrap ${
                        activeTab === 'listings'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      Listings Moderation
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'support'}
                      onClick={() => setActiveTab('support')}
                      className={`px-4 py-2 rounded font-body text-label-lg whitespace-nowrap ${
                        activeTab === 'support'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      Support &amp; Orders
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'audit'}
                      onClick={() => setActiveTab('audit')}
                      className={`px-4 py-2 rounded font-body text-label-lg whitespace-nowrap ${
                        activeTab === 'audit'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      Audit Log
                    </button>
                  </div>

                  {/* Tab Panel 1: Farmer Applications */}
                  {activeTab === 'farmers' && (
                    <section className="flex flex-col gap-gutter-md">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          {(['all', 'pending', 'approved', 'rejected', 'suspended'] as const).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStatusFilter(st)}
                                className={`px-3 py-1 rounded-full font-body text-label-sm capitalize ${
                                  statusFilter === st
                                    ? 'bg-light-primary text-light-on-primary'
                                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                                }`}
                              >
                                {st}
                              </button>
                            )
                          )}
                        </div>
                        <input
                          type="text"
                          value={reasonDraft}
                          onChange={(e) => setReasonDraft(e.target.value)}
                          placeholder="Optional audit reason for next decision..."
                          className="w-full sm:w-72 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm text-light-on-surface"
                        />
                      </div>

                      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Farm / Seller
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Nashik Locality
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Primary Produce
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Status
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant text-right">
                                Review Decision
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-light-outline-variant">
                            {sortedFarmers.map((farm) => (
                              <tr key={farm.id}>
                                <td className="px-gutter-md py-3 font-body text-title-md text-light-on-surface">
                                  {farm.farmName}
                                </td>
                                <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                                  {farm.locality} • {farm.distanceKm} km
                                </td>
                                <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface-variant">
                                  {farm.primaryProduce}
                                </td>
                                <td className="px-gutter-md py-3">
                                  <FarmerApprovalBadge status={farm.approvalStatus} />
                                </td>
                                <td className="px-gutter-md py-3 text-right">
                                  <div className="inline-flex items-center gap-gutter-sm">
                                    {farm.approvalStatus === 'pending' && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busyId === farm.id}
                                          onClick={() => handleFarmerDecision(farm.id, 'approved')}
                                          className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-body text-label-md hover:bg-light-primary-container"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busyId === farm.id}
                                          onClick={() => handleFarmerDecision(farm.id, 'rejected')}
                                          className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-md hover:bg-light-error-container"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    )}
                                    {farm.approvalStatus === 'approved' && (
                                      <button
                                        type="button"
                                        disabled={busyId === farm.id}
                                        onClick={() => handleFarmerDecision(farm.id, 'suspended')}
                                        className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-md hover:bg-light-error-container"
                                      >
                                        Suspend
                                      </button>
                                    )}
                                    {(farm.approvalStatus === 'suspended' ||
                                      farm.approvalStatus === 'rejected') && (
                                      <button
                                        type="button"
                                        disabled={busyId === farm.id}
                                        onClick={() => handleFarmerDecision(farm.id, 'reactivated')}
                                        className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-body text-label-md hover:bg-light-surface-variant"
                                      >
                                        Reactivate
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* Tab Panel 2: Listings Moderation */}
                  {activeTab === 'listings' && (
                    <section className="flex flex-col gap-gutter-md">
                      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Listing
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Seller
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Moderation State
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant text-right">
                                Action
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-light-outline-variant">
                            {data.listings.map((item) => (
                              <tr key={item.id}>
                                <td className="px-gutter-md py-3 font-body text-title-md text-light-on-surface">
                                  {item.title} (₹{item.priceInr}/{item.unit})
                                </td>
                                <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface-variant">
                                  {item.farmerName}
                                </td>
                                <td className="px-gutter-md py-3">
                                  <span
                                    className={`inline-flex px-2.5 py-0.5 rounded-full font-body text-label-sm ${
                                      item.moderationHidden
                                        ? 'bg-light-error-container text-light-on-error-container'
                                        : 'bg-light-surface-variant text-light-primary'
                                    }`}
                                  >
                                    {item.moderationHidden ? 'Hidden' : 'Visible'}
                                  </span>
                                </td>
                                <td className="px-gutter-md py-3 text-right">
                                  <button
                                    type="button"
                                    disabled={busyId === item.id}
                                    onClick={() =>
                                      handleModerateListing(item.id, !item.moderationHidden)
                                    }
                                    className="px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-md hover:bg-light-error-container"
                                  >
                                    {item.moderationHidden ? 'Restore Listing' : 'Hide Listing'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* Tab Panel 3: Support Cases & Purchase Requests Oversight */}
                  {activeTab === 'support' && (
                    <section className="flex flex-col gap-gutter-lg">
                      <div className="flex flex-col gap-gutter-sm">
                        <h2 className="font-headline text-headline-md text-light-on-surface">
                          Support &amp; Issue Cases
                        </h2>
                        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Case ID
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Reference &amp; Category
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Details
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Status
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant text-right">
                                  Action
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-light-outline-variant">
                              {data.supportCases.map((sc) => (
                                <tr key={sc.id}>
                                  <td className="px-gutter-md py-3 font-mono text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">
                                    #{sc.id}
                                  </td>
                                  <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface">
                                    <div className="font-semibold">{sc.referenceId}</div>
                                    <div className="text-body-sm text-light-on-surface-variant">
                                      {sc.category}
                                    </div>
                                  </td>
                                  <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant">
                                    {sc.description}
                                  </td>
                                  <td className="px-gutter-md py-3">
                                    <span
                                      className={`inline-flex px-2.5 py-0.5 rounded-full font-body text-label-sm ${
                                        sc.status === 'Resolved'
                                          ? 'bg-light-surface-variant text-light-primary'
                                          : 'bg-light-secondary-container text-light-on-secondary-container'
                                      }`}
                                    >
                                      {sc.status}
                                    </span>
                                  </td>
                                  <td className="px-gutter-md py-3 text-right">
                                    {sc.status !== 'Resolved' ? (
                                      <button
                                        type="button"
                                        disabled={busyId === sc.id}
                                        onClick={() => handleResolveCase(sc.id)}
                                        className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-body text-label-md hover:bg-light-primary-container"
                                      >
                                        Resolve Case
                                      </button>
                                    ) : (
                                      <span className="font-body text-body-sm text-light-on-surface-variant">
                                        {sc.resolutionNote || 'Resolved'}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="flex flex-col gap-gutter-sm">
                        <h2 className="font-headline text-headline-md text-light-on-surface">
                          Order &amp; Request Oversight
                        </h2>
                        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Request
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Participants
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  Amount
                                </th>
                                <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                  State
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-light-outline-variant">
                              {data.requests.map((r) => (
                                <tr key={r.id}>
                                  <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface">
                                    <span className="font-mono text-body-sm text-light-on-surface-variant mr-2">
                                      #{r.id}
                                    </span>
                                    {r.listingTitleSnapshot} ({r.quantity} {r.unitSnapshot})
                                  </td>
                                  <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant">
                                    {r.customerNameSnapshot} → {r.farmerNameSnapshot}
                                  </td>
                                  <td className="px-gutter-md py-3 font-mono text-body-md text-light-on-surface tabular-nums">
                                    ₹{r.totalInrSnapshot}
                                  </td>
                                  <td className="px-gutter-md py-3">
                                    <RequestStatusBadge status={r.status} />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Tab Panel 4: Audit Log */}
                  {activeTab === 'audit' && (
                    <section className="flex flex-col gap-gutter-md">
                      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Timestamp (IST)
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Actor
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Action
                              </th>
                              <th className="px-gutter-md py-3 font-body text-label-md text-light-on-surface-variant">
                                Reason / Note
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-light-outline-variant">
                            {data.auditEvents.map((evt) => (
                              <tr key={evt.id}>
                                <td className="px-gutter-md py-3 font-mono text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                                  {evt.timestampLabel}
                                </td>
                                <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface">
                                  {evt.actor}
                                </td>
                                <td className="px-gutter-md py-3 font-body text-label-md text-light-primary">
                                  {evt.action}
                                </td>
                                <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant">
                                  {evt.reason}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                </>
              )
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-low mt-auto">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            FreshFram Operations Console • Append-only audit logging active
          </p>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="font-body text-label-md text-light-primary hover:underline"
          >
            Back to Customer Marketplace
          </button>
        </div>
      </footer>
    </div>
  );
}
