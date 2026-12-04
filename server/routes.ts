import express from 'express';
import { createAdminRouter } from './routes/adminRoutes.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createFarmerRouter } from './routes/farmerRoutes.ts';
import { createMarketplaceRouter } from './routes/marketplaceRoutes.ts';
import { createRequestRouter } from './routes/requestRoutes.ts';
import { createSupportRouter } from './routes/supportRoutes.ts';
import { notFoundHandler } from './utils/errors.ts';

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'freshfram-api',
      region: 'Nashik',
      timestamp: new Date().toISOString(),
    });
  });

  router.use('/auth', createAuthRouter());
  router.use('/', createMarketplaceRouter());
  router.use('/requests', createRequestRouter());
  router.use('/farmer', createFarmerRouter());
  router.use('/support', createSupportRouter());
  router.use('/admin', createAdminRouter());

  router.use(notFoundHandler);

  return router;
}
