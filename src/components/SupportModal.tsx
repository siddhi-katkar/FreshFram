import { useState, type FormEvent } from 'react';
import { submitSupportCase } from '../api';

interface SupportModalProps {
  open: boolean;
  referenceId: string;
  mode?: 'listing-issue' | 'support';
  onClose: () => void;
}

export function SupportModal({
  open,
  referenceId,
  mode = 'support',
  onClose,
}: SupportModalProps) {
  const [category, setCategory] = useState(
    mode === 'listing-issue'
      ? 'Stale availability or wrong quantity'
      : 'Pickup / Fulfilment coordination'
  );
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdId, setCreatedId] = useState('');

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await submitSupportCase({
        referenceId,
        category,
        description,
      });
      setCreatedId(res.supportCase.id);
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setCreatedId('');
    setError('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
          <div>
            <h2 id="support-modal-title" className="font-headline text-headline-md text-light-on-surface">
              {mode === 'listing-issue' ? 'Report Listing Issue' : 'Contact FreshFram Support'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Reference: {referenceId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {createdId ? (
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-md text-light-primary font-semibold">
              {mode === 'listing-issue'
                ? `Case #${createdId} logged for FreshFram Operations.`
                : `Support case #${createdId} created. Operations will follow up shortly.`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {error && (
              <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
                {error}
              </div>
            )}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="support-cat" className="font-body text-label-md text-light-on-surface">
                {mode === 'listing-issue' ? 'Issue Category' : 'Category'}
              </label>
              <select
                id="support-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {mode === 'listing-issue' ? (
                  <>
                    <option value="Stale availability or wrong quantity">Stale availability or wrong quantity</option>
                    <option value="Unclear price or unit basis">Unclear price or unit basis</option>
                    <option value="Unsubstantiated product claim">Unsubstantiated product claim</option>
                  </>
                ) : (
                  <>
                    <option value="Pickup / Fulfilment coordination">Pickup / Fulfilment coordination</option>
                    <option value="Produce quality or quantity mismatch">Produce quality or quantity mismatch</option>
                    <option value="Farmer not responding">Farmer not responding</option>
                  </>
                )}
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="support-desc" className="font-body text-label-md text-light-on-surface">
                {mode === 'listing-issue' ? 'Details' : 'Description'}
              </label>
              <textarea
                id="support-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  mode === 'listing-issue'
                    ? 'Describe what needs review...'
                    : 'Share details so Nashik Ops can help...'
                }
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : mode === 'listing-issue' ? 'Submit Report' : 'Submit Case'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
