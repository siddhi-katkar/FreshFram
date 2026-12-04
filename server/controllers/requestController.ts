import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth.ts';
import { requestService } from '../services/requestService.ts';
import {
  validateCancelRequest,
  validateCreateRequest,
} from '../validators/requestValidator.ts';

export const requestController = {
  listCustomerRequests(req: AuthenticatedRequest, res: Response): void {
    res.json(requestService.listForCustomer(req.currentUser!.id));
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const input = validateCreateRequest(req.body);
    const result = requestService.createPurchaseRequest(req.currentUser!, input);
    res.status(result.deduplicated ? 200 : 201).json(result);
  },

  cancel(req: AuthenticatedRequest, res: Response): void {
    const { reason } = validateCancelRequest(req.body);
    res.json(requestService.cancelPurchaseRequest(req.currentUser!, String(req.params.id), reason));
  },
};
