import type { Request, Response } from 'express';
import { clearSession, createSession } from '../auth.ts';
import { getEnv } from '../config/env.ts';
import { marketplaceRepository } from '../repositories/marketplaceRepository.ts';
import type { FarmerProfile, UserAccount } from '../types.ts';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors.ts';
import { trackAnalyticsEvent } from './analyticsService.ts';

function getFarmerProfileForUser(user: UserAccount | null): FarmerProfile | null {
  if (!user?.farmerId) return null;
  return marketplaceRepository.findFarmerById(user.farmerId) || null;
}

export const authService = {
  getSessionOverview(currentUser: UserAccount | undefined, explicitLogoutHeader: boolean, res: Response) {
    const env = getEnv();
    const db = marketplaceRepository.getSnapshot();
    let user: UserAccount | null =
      currentUser && currentUser.status === 'active' ? currentUser : null;

    if (!user && !explicitLogoutHeader && env.enableDemoAuth) {
      const defaultCustomer = db.users.find((u) => u.id === 'CUST_ANJALI' && u.status === 'active');
      if (defaultCustomer) {
        createSession(res, defaultCustomer.id);
        user = defaultCustomer;
      }
    }

    const farmerProfile = getFarmerProfileForUser(user);
    const demoAccounts = env.enableDemoAuth
      ? db.users.map((u) => {
          const farmer = u.farmerId ? marketplaceRepository.findFarmerById(u.farmerId) : undefined;
          return {
            id: u.id,
            name: u.name,
            role: u.role,
            email: u.email,
            farmerName: farmer?.farmName,
            farmerStatus: farmer?.approvalStatus,
          };
        })
      : [];

    return { user, farmerProfile, demoAccounts };
  },

  switchDemoAccount(userId: string, res: Response) {
    const env = getEnv();
    if (!env.enableDemoAuth) {
      throw new ForbiddenError('Demo account switching is disabled in this environment.');
    }
    const target = marketplaceRepository.findUserById(userId);
    if (!target) {
      throw new NotFoundError('Account not found.');
    }
    if (target.status === 'suspended') {
      throw new ForbiddenError('This account is suspended by FreshFram Operations.');
    }
    const token = createSession(res, target.id);
    return {
      user: target,
      farmerProfile: getFarmerProfileForUser(target),
      token,
    };
  },

  loginWithOtp(identifier: string, otp: string, res: Response) {
    const env = getEnv();
    const db = marketplaceRepository.getSnapshot();
    const user = marketplaceRepository.findUserByIdentifier(identifier);

    if (!user) {
      marketplaceRepository.recordAudit(
        db,
        identifier.toLowerCase(),
        'Failed login attempt',
        'auth',
        identifier.toLowerCase(),
        'Unknown identifier'
      );
      marketplaceRepository.save(db);
      throw new UnauthorizedError('No registered account found for that phone or email.');
    }

    if (user.status === 'suspended') {
      throw new ForbiddenError('Account suspended. Contact FreshFram Operations.');
    }

    if (!env.enableDemoAuth) {
      throw new AppError(
        503,
        'SERVICE_UNAVAILABLE',
        'OTP verification service is not configured.'
      );
    }

    if (otp !== env.demoOtpCode) {
      marketplaceRepository.recordAudit(
        db,
        user.email,
        'Failed login attempt',
        'auth',
        user.id,
        'Invalid OTP verification attempt'
      );
      marketplaceRepository.save(db);
      throw new UnauthorizedError('Invalid or expired verification code.');
    }

    const token = createSession(res, user.id);
    marketplaceRepository.recordAudit(
      db,
      user.email,
      `Signed in (${user.role})`,
      'auth',
      user.id,
      'OTP verification succeeded'
    );
    marketplaceRepository.save(db);

    return {
      user,
      farmerProfile: getFarmerProfileForUser(user),
      token,
    };
  },

  registerCustomer(
    input: { name: string; phone: string; email?: string; serviceArea?: string },
    res: Response
  ) {
    const db = marketplaceRepository.getSnapshot();
    const cleanEmail = (
      input.email || `${input.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'}@nashik.in`
    ).trim();

    if (marketplaceRepository.findUserByPhoneOrEmail(input.phone, cleanEmail)) {
      throw new ConflictError(
        'An account with this phone or email already exists. Please sign in instead.'
      );
    }

    const newUser: UserAccount = {
      id: `CUST_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: input.name,
      phone: input.phone,
      email: cleanEmail,
      role: 'customer',
      serviceArea: input.serviceArea || 'Gangapur Road, Nashik',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    marketplaceRepository.save(db);
    const token = createSession(res, newUser.id);

    trackAnalyticsEvent('account_registered', {
      role: 'customer',
      channel: 'web',
      service_area: newUser.serviceArea,
    });

    return { user: newUser, farmerProfile: null, token };
  },

  registerFarmer(
    input: {
      farmName: string;
      ownerName: string;
      phone: string;
      email?: string;
      locality: string;
      primaryProduce: string;
      description?: string;
    },
    res: Response
  ) {
    const db = marketplaceRepository.getSnapshot();
    const cleanEmail = (
      input.email ||
      `${input.farmName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'farm'}@freshfram.in`
    ).trim();

    if (marketplaceRepository.findUserByPhoneOrEmail(input.phone, cleanEmail)) {
      throw new ConflictError('A seller or user account with this phone/email is already registered.');
    }

    const suffix = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const farmerId = `FARMER_${suffix}`;
    const userId = `USER_${suffix}`;

    const newUser: UserAccount = {
      id: userId,
      name: input.ownerName,
      phone: input.phone,
      email: cleanEmail,
      role: 'farmer',
      serviceArea: `${input.locality}, Nashik`,
      farmerId,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const newFarmer: FarmerProfile = {
      id: farmerId,
      userId,
      farmName: input.farmName,
      ownerName: input.ownerName,
      locality: input.locality,
      distanceKm: 4.5,
      primaryProduce: input.primaryProduce,
      description:
        input.description ||
        `Local Nashik grower in ${input.locality} supplying ${input.primaryProduce}.`,
      responseTimeText: 'Pending verification',
      approvalStatus: 'pending',
    };

    db.users.push(newUser);
    db.farmers.push(newFarmer);
    marketplaceRepository.recordAudit(
      db,
      cleanEmail,
      `Farmer Application Submitted: ${newFarmer.farmName}`,
      'farmer',
      farmerId,
      `Locality: ${newFarmer.locality}`
    );
    marketplaceRepository.save(db);
    const token = createSession(res, newUser.id);

    trackAnalyticsEvent('farmer_application_submitted', {
      application_id: farmerId,
      service_area: newUser.serviceArea,
    });

    return { user: newUser, farmerProfile: newFarmer, token };
  },

  logout(req: Request, res: Response) {
    clearSession(req, res);
    return { ok: true };
  },
};
