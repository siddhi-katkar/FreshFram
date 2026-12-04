import { LOW_STOCK_THRESHOLD } from '../constants/index.ts';
import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import type { PurchaseRequest, UserAccount } from '../types.ts';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.ts';
import { formatIstShort } from '../utils/time.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

export const requestService = {
  listForCustomer(userId: string) {
    const db = marketplaceRepository.getSnapshot();
    return {
      requests: db.requests.filter((r) => r.customerId === userId),
    };
  },

  createPurchaseRequest(
    user: UserAccount,
    input: {
      listingId: string;
      quantity: number;
      fulfilmentMethod?: string;
      customerNote?: string;
      idempotencyKey?: string;
    }
  ): { request: PurchaseRequest; deduplicated: boolean } {
    const db = marketplaceRepository.getSnapshot();

    if (input.idempotencyKey) {
      const duplicate = marketplaceRepository.findRequestByIdempotency(
        user.id,
        input.idempotencyKey
      );
      if (duplicate) {
        return { request: duplicate, deduplicated: true };
      }
    }

    const listing = marketplaceRepository.findListingById(input.listingId);
    if (!listing || listing.moderationHidden || listing.status === 'Draft') {
      throw new NotFoundError('This listing is no longer available.');
    }
    if (listing.status === 'Paused' || listing.availableQty <= 0) {
      throw new ConflictError('This produce listing is currently paused or out of stock.');
    }
    if (input.quantity > listing.availableQty) {
      throw new ConflictError(`Only ${listing.availableQty} ${listing.unit} currently available.`);
    }
    if (
      listing.minOrderQty &&
      listing.availableQty >= listing.minOrderQty &&
      input.quantity < listing.minOrderQty
    ) {
      throw new ConflictError(
        `Minimum request quantity is ${listing.minOrderQty} ${listing.unit}.`
      );
    }

    const farmer = marketplaceRepository.findFarmerById(listing.farmerId);
    if (!farmer || farmer.approvalStatus !== 'approved') {
      throw new ConflictError('This seller is not currently active.');
    }

    const now = new Date();
    const reqId = `FF-${db.nextRequestSeq++}`;
    const timestampLabel = formatIstShort(now);

    const newReq: PurchaseRequest = {
      id: reqId,
      idempotencyKey: input.idempotencyKey,
      listingId: listing.id,
      listingTitleSnapshot: listing.title,
      listingImageSnapshot: listing.imageUrl,
      farmerId: farmer.id,
      farmerNameSnapshot: farmer.farmName,
      farmerLocalitySnapshot: farmer.locality,
      customerId: user.id,
      customerNameSnapshot: user.name,
      customerAreaSnapshot: user.serviceArea.replace(', Nashik', ''),
      quantity: input.quantity,
      unitSnapshot: listing.unit,
      unitPriceInrSnapshot: listing.priceInr,
      totalInrSnapshot: input.quantity * listing.priceInr,
      fulfilmentMethod: input.fulfilmentMethod || listing.fulfilmentOptions.split('/')[0].trim(),
      customerNote: input.customerNote || 'Standard local pickup / drop',
      status: 'pending',
      createdAtLabel: timestampLabel,
      createdAtIso: now.toISOString(),
      events: [
        {
          id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          requestId: reqId,
          fromStatus: 'new',
          toStatus: 'pending',
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          note: input.customerNote || 'Purchase request submitted',
          timestampLabel,
          timestampIso: now.toISOString(),
        },
      ],
    };

    db.requests.unshift(newReq);
    marketplaceRepository.recordAudit(
      db,
      user.email,
      `Order State Change: ${reqId} (new -> pending)`,
      'request',
      reqId,
      `${input.quantity} ${listing.unit} ${listing.title}`
    );
    marketplaceRepository.save(db);

    trackAnalyticsEvent('purchase_request_submitted', {
      request_id: reqId,
      listing_id: listing.id,
      quantity: input.quantity,
    });

    return { request: newReq, deduplicated: false };
  },

  cancelPurchaseRequest(user: UserAccount, requestId: string, reason?: string) {
    const db = marketplaceRepository.getSnapshot();
    const request = marketplaceRepository.findRequestById(requestId);
    if (!request) {
      throw new NotFoundError('Purchase request not found.');
    }
    if (request.customerId !== user.id && user.role !== 'admin') {
      throw new ForbiddenError('You can only cancel your own purchase requests.');
    }
    if (request.status !== 'pending') {
      throw new ConflictError(
        `Cannot cancel a request that is already ${request.status}. Please contact support if fulfilment plans changed.`
      );
    }

    const now = new Date();
    const ts = formatIstShort(now);
    const cancelReason = reason || 'Cancelled by customer';
    request.status = 'cancelled';
    request.decisionReason = cancelReason;
    request.events.push({
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      requestId: request.id,
      fromStatus: 'pending',
      toStatus: 'cancelled',
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      note: cancelReason,
      timestampLabel: ts,
      timestampIso: now.toISOString(),
    });

    marketplaceRepository.recordAudit(
      db,
      user.email,
      `Order State Change: ${request.id} (pending -> cancelled)`,
      'request',
      request.id,
      cancelReason
    );
    marketplaceRepository.save(db);
    return { request };
  },

  decidePurchaseRequest(
    user: UserAccount,
    requestId: string,
    input: { decision: 'accept' | 'decline'; fulfilmentDetails?: string; reason?: string }
  ) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = user.farmerId ? marketplaceRepository.findFarmerById(user.farmerId) : undefined;
    if (!farmer || farmer.approvalStatus !== 'approved') {
      throw new ForbiddenError('Only approved farmers can respond to requests.');
    }

    const request = marketplaceRepository.findRequestByIdAndFarmer(requestId, farmer.id);
    if (!request) {
      throw new NotFoundError('Purchase request not found for your farm.');
    }
    if (request.status !== 'pending') {
      throw new ConflictError(`Request is already ${request.status}.`);
    }

    const now = new Date();
    const ts = formatIstShort(now);

    if (input.decision === 'accept') {
      // Atomic stock revalidation & deduction scoped to owning farmer
      const listing = marketplaceRepository.findListingByIdAndFarmer(request.listingId, farmer.id);
      if (!listing || listing.availableQty < request.quantity) {
        throw new ConflictError(
          `Insufficient remaining stock (${listing ? listing.availableQty : 0} ${request.unitSnapshot}) to accept ${request.quantity} ${request.unitSnapshot}.`
        );
      }

      listing.availableQty -= request.quantity;
      if (listing.availableQty === 0) {
        listing.status = 'Paused';
      } else if (listing.availableQty <= LOW_STOCK_THRESHOLD) {
        listing.status = 'Low Stock';
      }
      listing.updatedLabel = 'Updated Just Now (IST)';
      listing.updatedAtIso = now.toISOString();

      request.status = 'accepted';
      request.confirmedFulfilmentTitle = `Confirmed Fulfilment: ${request.fulfilmentMethod}`;
      request.confirmedFulfilmentDetails =
        input.fulfilmentDetails ||
        `${farmer.locality} Farm Shed • Today, 5:00 PM – 6:30 PM IST • Pay at pickup`;
      request.events.push({
        id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        requestId: request.id,
        fromStatus: 'pending',
        toStatus: 'accepted',
        actorId: user.id,
        actorName: farmer.farmName,
        actorRole: 'farmer',
        note: request.confirmedFulfilmentDetails,
        timestampLabel: ts,
        timestampIso: now.toISOString(),
      });

      marketplaceRepository.recordAudit(
        db,
        user.email,
        `Order State Change: ${request.id} (pending -> accepted)`,
        'request',
        request.id,
        `Stock deducted: ${request.quantity} ${request.unitSnapshot}`
      );
    } else {
      request.status = 'declined';
      request.decisionReason = input.reason || 'Unable to supply requested quantity today.';
      request.events.push({
        id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        requestId: request.id,
        fromStatus: 'pending',
        toStatus: 'declined',
        actorId: user.id,
        actorName: farmer.farmName,
        actorRole: 'farmer',
        note: request.decisionReason,
        timestampLabel: ts,
        timestampIso: now.toISOString(),
      });

      marketplaceRepository.recordAudit(
        db,
        user.email,
        `Order State Change: ${request.id} (pending -> declined)`,
        'request',
        request.id,
        request.decisionReason
      );
    }

    marketplaceRepository.save(db);

    trackAnalyticsEvent('purchase_request_decided', {
      request_id: request.id,
      decision: input.decision,
    });

    return { request };
  },

  fulfilPurchaseRequest(user: UserAccount, requestId: string) {
    const db = marketplaceRepository.getSnapshot();
    const farmer = user.farmerId ? marketplaceRepository.findFarmerById(user.farmerId) : undefined;
    if (!farmer || farmer.approvalStatus !== 'approved') {
      throw new ForbiddenError('Only approved farmers can fulfil requests.');
    }

    const request = marketplaceRepository.findRequestByIdAndFarmer(requestId, farmer.id);
    if (!request) {
      throw new NotFoundError('Purchase request not found for your farm.');
    }
    if (request.status !== 'accepted') {
      throw new ConflictError('Only confirmed requests can be marked fulfilled.');
    }

    const now = new Date();
    const ts = formatIstShort(now);
    request.status = 'fulfilled';
    request.events.push({
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      requestId: request.id,
      fromStatus: 'accepted',
      toStatus: 'fulfilled',
      actorId: user.id,
      actorName: request.farmerNameSnapshot,
      actorRole: 'farmer',
      note: 'Handover completed and marked fulfilled',
      timestampLabel: ts,
      timestampIso: now.toISOString(),
    });

    marketplaceRepository.recordAudit(
      db,
      user.email,
      `Order State Change: ${request.id} (accepted -> fulfilled)`,
      'request',
      request.id,
      'Handover completed'
    );
    marketplaceRepository.save(db);

    trackAnalyticsEvent('order_fulfilment_recorded', {
      order_id: request.id,
      fulfilment_type: request.fulfilmentMethod,
    });

    return { request };
  },
};
