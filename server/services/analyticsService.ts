import { logger } from '../config/logger.ts';

export type AnalyticsEventName =
  | 'account_registered'
  | 'farmer_application_submitted'
  | 'farmer_application_decided'
  | 'listing_created'
  | 'listing_availability_updated'
  | 'search_performed'
  | 'product_detail_viewed'
  | 'purchase_request_submitted'
  | 'purchase_request_decided'
  | 'order_fulfilment_recorded'
  | 'support_case_created'
  | 'account_suspended';

const recentAnalyticsEvents: Array<{
  eventName: AnalyticsEventName;
  timestampIso: string;
  properties: Record<string, string | number | boolean>;
}> = [];

/** Records non-PII product funnel telemetry separately from audit logs (PRD §17). */
export function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  properties: Record<string, string | number | boolean>
): void {
  try {
    const entry = {
      eventName,
      timestampIso: new Date().toISOString(),
      properties,
    };
    recentAnalyticsEvents.unshift(entry);
    if (recentAnalyticsEvents.length > 200) {
      recentAnalyticsEvents.length = 200;
    }
    logger.info(`analytics:${eventName}`, properties);
  } catch {
    // Core marketplace flows must never fail due to analytics instrumentation (PRD §16)
  }
}

export function getRecentAnalyticsEvents() {
  return recentAnalyticsEvents;
}
