import { Router } from 'express';
import { requireRole } from '../auth.ts';
import { adminController } from '../controllers/adminController.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createAdminRouter(): Router {
  const router = Router();

  router.use(requireRole(['admin']));

  router.get('/overview', asyncHandler(adminController.overview));
  router.post('/farmers/:id/decide', asyncHandler(adminController.decideFarmer));
  router.post('/listings/:id/moderate', asyncHandler(adminController.moderateListing));
  router.post('/support/:id/resolve', asyncHandler(adminController.resolveSupport));

  return router;
}
