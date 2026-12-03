import type {
  FarmerApprovalStatus,
  ListingAvailabilityStatus,
  RequestStatus,
} from '../types';

export function ListingStatusBadge({ status }: { status: ListingAvailabilityStatus }) {
  if (status === 'Available') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          check_circle
        </span>
        <span>Available</span>
      </span>
    );
  }
  if (status === 'Low Stock') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          schedule
        </span>
        <span>Low Stock</span>
      </span>
    );
  }
  if (status === 'Draft') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface-variant font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          edit_note
        </span>
        <span>Draft</span>
      </span>
    );
  }
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm shrink-0 whitespace-nowrap"
    >
      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
        pause_circle
      </span>
      <span>Paused</span>
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  if (status === 'accepted') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          check_circle
        </span>
        <span>Confirmed by Farmer</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          schedule
        </span>
        <span>Pending Farmer</span>
      </span>
    );
  }
  if (status === 'fulfilled') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface font-body text-label-sm shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
          task_alt
        </span>
        <span>Fulfilled</span>
      </span>
    );
  }
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm shrink-0 whitespace-nowrap"
    >
      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
        cancel
      </span>
      <span>{status === 'declined' ? 'Declined' : 'Cancelled'}</span>
    </span>
  );
}

export function FarmerApprovalBadge({ status }: { status: FarmerApprovalStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-surface-variant text-light-primary font-body text-label-sm whitespace-nowrap">
        Approved
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm whitespace-nowrap">
        Pending Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm whitespace-nowrap">
      {status === 'rejected' ? 'Rejected' : 'Suspended'}
    </span>
  );
}
