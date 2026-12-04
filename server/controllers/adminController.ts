import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth.ts';
import { adminService } from '../services/adminService.ts';
import {
  validateFarmerDecision,
  validateModerateListing,
  validateResolveSupport,
} from '../validators/adminValidator.ts';

export const adminController = {
  overview(_req: AuthenticatedRequest, res: Response): void {
    res.json(adminService.getOverview());
  },

  decideFarmer(req: AuthenticatedRequest, res: Response): void {
    const input = validateFarmerDecision(req.body);
    res.json(adminService.decideFarmerApplication(req.currentUser!, String(req.params.id), input));
  },

  moderateListing(req: AuthenticatedRequest, res: Response): void {
    const input = validateModerateListing(req.body);
    res.json(adminService.moderateListing(req.currentUser!, String(req.params.id), input));
  },

  resolveSupport(req: AuthenticatedRequest, res: Response): void {
    const input = validateResolveSupport(req.body);
    res.json(adminService.resolveSupportCase(req.currentUser!, String(req.params.id), input));
  },
};
