import { useEffect, useState, type FormEvent } from 'react';
import {
  createFarmerListing,
  fetchFarmerDashboard,
  updateFarmerListing,
} from '../api';
import { ProduceImage } from '../components/ProduceImage';
import { ListingStatusBadge } from '../components/StatusBadge';
import type {
  AppScreen,
  FarmerProfile,
  ListingAvailabilityStatus,
  ProduceCategory,
  ProductListing,
  UserAccount,
} from '../types';

const CATEGORY_TO_IMAGE: Record<ProduceCategory, string> = {
  leafy:
    'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
  vegetables:
    'https://lh3.googleusercontent.com/aida/ALJJyrACP3pUNlOTC-CeY4dxM1U0Gyf5ZXkvMhu9D1FHLOX871_PEjM-vr3htcghXQcrLVUR33rN6CdwAOUThpY-3dXPUnGc1jFH5X8uRkwqSoXJUQ82oHDBDRMMp8Da2LAHdi70xCicUoR2CHEO9ipVQydr8m_48kf3_B_WYTzBg9c8lChS9cTQtBOJG2Yv45ST4Zxb14FSu8ZWUzHlMO1RuGh1HsEtil1chF1g9-bCdkAJv9o4',
  fruits:
    'https://lh3.googleusercontent.com/aida/ALJJyrC0bXUurWVrwJAmyEu8sVcIj40R8n0dVSYNQJnxDJb7s38z3eUc2w7CX2zq10mBh-ZAHMnpd96EZd4ycGExoXt0Af8E61esiDmO2tgp77FrhEL04-MQRKgsD3CpAMex3rmg_waiyUR9Kt1hxr6Zer-cuDoFVEx5S92UpS3lcm68y4GBOEd27YX0Gi6KdSQqYlsVE8ThRTW160AjscOxZLkL2MgcFBBid4NqZC3DVvpjmQNSm4OJI7g5',
  grains:
    'https://lh3.googleusercontent.com/aida/ALJJyrCDltdD5cx9w-BKF4fslQkUF8z-NMU9uEUJ-Ney6ACoymjiIcFJLC8c0sG54hJ6PujGxt5pazYV_mVSOhfC28lkfps5MrvLj4igkRUEZ_ZCOhQraZacNXOAOV-6r5XLQKi4MtBuA6gupmM_-NIoJhj5bCSdryQLCBz5XwBqJP-Y6zkW_aD8Ai1YhiHJZEYAIZK_dUDBYMztLQDrP91AZE6EJH9n1LnOb3g7uMMptIe44ZphVy7B',
};

interface ListingEditorProps {
  currentUser: UserAccount | null;
  farmerProfile: FarmerProfile | null;
  editListingId?: string;
  onNavigate: (screen: AppScreen) => void;
  onOpenAuth: (tab?: 'switch' | 'login' | 'register-customer' | 'register-farmer') => void;
}

export function ListingEditor({
  currentUser,
  farmerProfile,
  editListingId,
  onNavigate,
  onOpenAuth,
}: ListingEditorProps) {
  const [name, setName] = useState('Fresh Methi Bunches');
  const [category, setCategory] = useState<ProduceCategory>('leafy');
  const [status, setStatus] = useState<ListingAvailabilityStatus>('Available');
  const [price, setPrice] = useState(25);
  const [unit, setUnit] = useState<ProductListing['unit']>('bunch');
  const [qty, setQty] = useState(18);
  const [fulfilNote, setFulfilNote] = useState('Farm pickup or local drop');
  const [description, setDescription] = useState('');
  const [previewImage, setPreviewImage] = useState(CATEGORY_TO_IMAGE.leafy);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editListingId || currentUser?.role !== 'farmer') return;
    fetchFarmerDashboard()
      .then((res) => {
        const found = res.listings.find((l) => l.id === editListingId);
        if (found) {
          setName(found.title);
          setCategory(found.category);
          setStatus(found.status);
          setPrice(found.priceInr);
          setUnit(found.unit);
          setQty(found.availableQty);
          setFulfilNote(found.fulfilmentNote);
          setDescription(found.description);
          setPreviewImage(found.imageUrl);
        }
      })
      .catch(() => {
        // Ignore if cannot load
      });
  }, [editListingId, currentUser?.id]);

  async function saveListing(targetStatus: ListingAvailabilityStatus) {
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const payload = {
        title: name,
        category,
        status: targetStatus,
        priceInr: price,
        unit,
        availableQty: qty,
        fulfilmentNote: fulfilNote,
        description: description || undefined,
      };
      if (editListingId) {
        await updateFarmerListing(editListingId, payload);
      } else {
        await createFarmerListing(payload);
      }
      setFeedback(
        targetStatus === 'Draft'
          ? 'Draft saved. Publish when ready for Nashik buyers.'
          : 'Listing published to Nashik marketplace.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save listing.');
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    saveListing(status === 'Draft' ? 'Available' : status);
  }

  const canPublish =
    currentUser?.role === 'farmer' && farmerProfile?.approvalStatus === 'approved';
  const sellerDisplay = farmerProfile
    ? `${farmerProfile.farmName.replace(' Farm', '')} • ${farmerProfile.locality}`
    : 'Deshmukh Krishi • Panchavati';

  const activePreviewImg =
    editListingId && previewImage ? previewImage : CATEGORY_TO_IMAGE[category];
  const unitPlural = unit === 'bunch' && qty !== 1 ? 'bunches' : unit;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Farmer App Shell Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-3 flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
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
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-body text-label-md hover:bg-light-surface-variant whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          </div>

          <nav aria-label="Farmer navigation" className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('farmer-dashboard')}
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1 whitespace-nowrap"
            >
              Dashboard
            </button>
            <button
              type="button"
              aria-current="page"
              onClick={() => onNavigate('listing-editor')}
              className="font-body text-label-lg text-light-primary border-b-2 border-light-primary py-1 whitespace-nowrap"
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
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="border-b border-light-outline-variant pb-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {editListingId ? 'Edit Produce Listing' : 'Create or Edit Produce Listing'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Set INR price, unit basis, and live harvest quantity. Published listings appear immediately to Nashik buyers.
          </p>
        </div>

        {!canPublish && (
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in as an approved Nashik farmer to publish listings to the live marketplace.
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('switch')}
              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-body text-label-md"
            >
              Sign in as Approved Farmer
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Form Column */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs sm:col-span-2">
                <label htmlFor="prod-name" className="font-body text-label-md text-light-on-surface">
                  Product Name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-cat" className="font-body text-label-md text-light-on-surface">
                  Category
                </label>
                <select
                  id="prod-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProduceCategory)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="leafy">Leafy Greens</option>
                  <option value="vegetables">Vegetables</option>
                  <option value="fruits">Fruits</option>
                  <option value="grains">Grains</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-status" className="font-body text-label-md text-light-on-surface">
                  Availability Status
                </label>
                <select
                  id="prod-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ListingAvailabilityStatus)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="Available">Available</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Paused">Paused</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-price" className="font-body text-label-md text-light-on-surface">
                  Price (INR ₹)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(Math.max(1, parseInt(e.target.value, 10) || 0))}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-unit" className="font-body text-label-md text-light-on-surface">
                  Unit Basis
                </label>
                <select
                  id="prod-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductListing['unit'])}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="bunch">per bunch</option>
                  <option value="kg">per kg</option>
                  <option value="dozen">per dozen</option>
                  <option value="crate">per crate</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-qty" className="font-body text-label-md text-light-on-surface">
                  Available Quantity
                </label>
                <input
                  id="prod-qty"
                  type="number"
                  min={0}
                  required
                  value={qty}
                  onChange={(e) => setQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="prod-fulfil" className="font-body text-label-md text-light-on-surface">
                  Fulfilment Note
                </label>
                <input
                  id="prod-fulfil"
                  type="text"
                  value={fulfilNote}
                  onChange={(e) => setFulfilNote(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs sm:col-span-2">
                <label htmlFor="prod-desc" className="font-body text-label-md text-light-on-surface">
                  Harvest Description (Optional)
                </label>
                <textarea
                  id="prod-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Harvest time, grading details, or pickup shed instructions..."
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
            </div>

            {error && (
              <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveListing('Draft')}
                className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low disabled:opacity-60"
              >
                Save Draft
              </button>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => onNavigate('farmer-dashboard')}
                  className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                >
                  {saving ? 'Publishing...' : editListingId ? 'Update Listing' : 'Publish Listing'}
                </button>
              </div>
            </div>

            {feedback && (
              <div className="rounded border border-light-primary bg-light-surface-variant p-gutter-md flex flex-wrap items-center justify-between gap-2 font-body text-body-md text-light-primary font-semibold">
                <span>{feedback}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('farmer-dashboard')}
                  className="underline font-body text-label-md"
                >
                  View in Dashboard
                </button>
              </div>
            )}
          </form>

          {/* Live Preview Column */}
          <aside className="lg:col-span-5 flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Customer Card Preview
            </h2>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col justify-between max-w-sm">
              <div>
                <div className="aspect-[4/3] w-full bg-light-surface-container-low border-b border-light-outline-variant overflow-hidden">
                  <ProduceImage src={activePreviewImg} alt={name || 'Produce preview'} />
                </div>
                <div className="p-gutter-md flex flex-col gap-gutter-sm">
                  <header className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {sellerDisplay}
                      </p>
                      <ListingStatusBadge status={status} />
                    </div>
                    <h3 className="font-body text-title-md text-light-on-surface">
                      {name || 'Produce Name'}
                    </h3>
                  </header>
                  <div className="flex items-baseline justify-between pt-1.5 border-t border-light-surface-container">
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      ₹{price || 0} / {unit}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {qty || 0} {unitPlural} left
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Updated Just Now • {fulfilNote || 'Pickup'}
                  </p>
                </div>
              </div>
              <footer className="px-gutter-md pb-gutter-md">
                <div className="w-full text-center px-3 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg">
                  Request Produce
                </div>
              </footer>
            </article>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container-low mt-auto">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            FreshFram Farmer Portal • Listing Editor
          </p>
          <button
            type="button"
            onClick={() => onNavigate('farmer-dashboard')}
            className="font-body text-label-md text-light-primary hover:underline"
          >
            Return to Farmer Dashboard
          </button>
        </div>
      </footer>
    </div>
  );
}
