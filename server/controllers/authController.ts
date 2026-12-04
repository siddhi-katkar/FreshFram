import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../auth.ts';
import { authService } from '../services/authService.ts';
import {
  validateLogin,
  validateRegisterCustomer,
  validateRegisterFarmer,
  validateSwitchDemo,
} from '../validators/authValidator.ts';

export const authController = {
  me(req: AuthenticatedRequest, res: Response): void {
    const explicitLogout = Boolean(req.headers['x-explicit-logout']);
    res.json(authService.getSessionOverview(req.currentUser, explicitLogout, res));
  },

  switchDemo(req: Request, res: Response): void {
    const { userId } = validateSwitchDemo(req.body);
    res.json(authService.switchDemoAccount(userId, res));
  },

  login(req: Request, res: Response): void {
    const { identifier, otp } = validateLogin(req.body);
    res.json(authService.loginWithOtp(identifier, otp, res));
  },

  registerCustomer(req: Request, res: Response): void {
    const input = validateRegisterCustomer(req.body);
    res.status(201).json(authService.registerCustomer(input, res));
  },

  registerFarmer(req: Request, res: Response): void {
    const input = validateRegisterFarmer(req.body);
    res.status(201).json(authService.registerFarmer(input, res));
  },

  logout(req: Request, res: Response): void {
    res.json(authService.logout(req, res));
  },
};
