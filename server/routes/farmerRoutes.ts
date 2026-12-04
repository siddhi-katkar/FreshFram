import { Router } from 'express';
import { requireRole } from '../auth.ts';
import { farmerController } from '../controllers/farmerController.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createFarmerRouter(): Router {
  const router = Router();

  router.use(requireRole(['farmer']));

  router.get('/dashboard', asyncHandler(farmerController.dashboard));
  router.post('/listings', asyncHandler(farmerController.createListing));
  router.put('/listings/:id', asyncHandler(farmerController.updateListing));
  router.post('/listings/:id/confirm-fresh', asyncHandler(farmerController.confirmFresh));
  router.post('/listings/:id/toggle-pause', asyncHandler(farmerController.togglePause));
  router.post('/requests/:id/decide', asyncHandler(farmerController.decideRequest));
  router.post('/requests/:id/fulfil', asyncHandler(farmerController.fulfilRequest));

  return router;
}
