import type { Response } from 'express';
import type { AuthenticatedRequest } from '../auth.ts';
import { supportService } from '../services/supportService.ts';
import { validateCreateSupportCase } from '../validators/supportValidator.ts';

export const supportController = {
  create(req: AuthenticatedRequest, res: Response): void {
    const input = validateCreateSupportCase(req.body);
    res.status(201).json(supportService.createSupportCase(req.currentUser!, input));
  },
};
