import { Router } from 'express';
import { requireRole } from '../auth.ts';
import { requestController } from '../controllers/requestController.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createRequestRouter(): Router {
  const router = Router();
  const submitLimiter = createRateLimiter('requests');

  router.get(
    '/customer',
    requireRole(['customer', 'farmer', 'admin']),
    asyncHandler(requestController.listCustomerRequests)
  );
  router.post(
    '/',
    requireRole(['customer', 'farmer', 'admin']),
    submitLimiter,
    asyncHandler(requestController.create)
  );
  router.post(
    '/:id/cancel',
    requireRole(['customer', 'farmer', 'admin']),
    asyncHandler(requestController.cancel)
  );

  return router;
}
