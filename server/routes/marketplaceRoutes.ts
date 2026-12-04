import { Router } from 'express';
import { marketplaceController } from '../controllers/marketplaceController.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createMarketplaceRouter(): Router {
  const router = Router();

  router.get('/marketplace', asyncHandler(marketplaceController.browse));
  router.get('/listings/:id', asyncHandler(marketplaceController.getDetail));

  return router;
}
