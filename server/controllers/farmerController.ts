import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth.ts';
import { farmerService } from '../services/farmerService.ts';
import { requestService } from '../services/requestService.ts';
import {
  validateCreateListing,
  validateUpdateListing,
} from '../validators/listingValidator.ts';
import { validateDecideRequest } from '../validators/requestValidator.ts';

export const farmerController = {
  dashboard(req: AuthenticatedRequest, res: Response): void {
    res.json(farmerService.getDashboard(req.currentUser!));
  },

  createListing(req: AuthenticatedRequest, res: Response): void {
    const input = validateCreateListing(req.body);
    res.status(201).json(farmerService.createListing(req.currentUser!, input));
  },

  updateListing(req: AuthenticatedRequest, res: Response): void {
    const input = validateUpdateListing(req.body);
    res.json(farmerService.updateListing(req.currentUser!, String(req.params.id), input));
  },

  confirmFresh(req: AuthenticatedRequest, res: Response): void {
    res.json(farmerService.confirmFresh(req.currentUser!, String(req.params.id)));
  },

  togglePause(req: AuthenticatedRequest, res: Response): void {
    res.json(farmerService.togglePause(req.currentUser!, String(req.params.id)));
  },

  decideRequest(req: AuthenticatedRequest, res: Response): void {
    const input = validateDecideRequest(req.body);
    res.json(requestService.decidePurchaseRequest(req.currentUser!, String(req.params.id), input));
  },

  fulfilRequest(req: AuthenticatedRequest, res: Response): void {
    res.json(requestService.fulfilPurchaseRequest(req.currentUser!, String(req.params.id)));
  },
};
