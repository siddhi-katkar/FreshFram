import { Router } from 'express';
import { requireRole } from '../auth.ts';
import { supportController } from '../controllers/supportController.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createSupportRouter(): Router {
  const router = Router();
  const supportLimiter = createRateLimiter('support');

  router.post(
    '/',
    requireRole(['customer', 'farmer', 'admin']),
    supportLimiter,
    asyncHandler(supportController.create)
  );

  return router;
}
