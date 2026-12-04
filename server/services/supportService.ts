import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import type { SupportCase, UserAccount } from '../types.ts';
import { formatIstShort } from '../utils/time.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

export const supportService = {
  createSupportCase(
    user: UserAccount,
    input: { referenceId?: string; category?: string; description: string }
  ) {
    const db = marketplaceRepository.getSnapshot();
    const now = new Date();
    const caseId = `SUP-${db.nextSupportSeq++}`;

    const newCase: SupportCase = {
      id: caseId,
      referenceId: input.referenceId || 'General',
      reporterId: user.id,
      reporterName: user.name,
      category: input.category || 'Pickup / Fulfilment coordination',
      description: input.description,
      status: 'Open',
      owner: 'Nashik Ops',
      createdAtLabel: formatIstShort(now),
      createdAtIso: now.toISOString(),
    };

    db.supportCases.unshift(newCase);
    marketplaceRepository.save(db);

    trackAnalyticsEvent('support_case_created', {
      case_category: newCase.category,
      linked_object_type: newCase.referenceId.startsWith('#FF-L') ? 'listing' : 'order_or_general',
    });

    return { supportCase: newCase };
  },
};
