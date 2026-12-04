import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { asyncHandler } from '../utils/errors.ts';

export function createAuthRouter(): Router {
  const router = Router();
  const authLimiter = createRateLimiter('auth');

  router.get('/me', asyncHandler(authController.me));
  router.post('/switch-demo', authLimiter, asyncHandler(authController.switchDemo));
  router.post('/login', authLimiter, asyncHandler(authController.login));
  router.post('/register-customer', authLimiter, asyncHandler(authController.registerCustomer));
  router.post('/register-farmer', authLimiter, asyncHandler(authController.registerFarmer));
  router.post('/logout', asyncHandler(authController.logout));

  return router;
}
