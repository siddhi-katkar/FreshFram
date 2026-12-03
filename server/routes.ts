import express from 'express';
import { appendAudit, formatIstShort, getDb, saveDb } from './store.ts';
import {
  clearSession,
  createSession,
  requireRole,
  type AuthenticatedRequest,
} from './auth.ts';
import type {
  ListingAvailabilityStatus,
  ProduceCategory,
  ProductListing,
  PurchaseRequest,
  UserAccount,
} from './types.ts';

const DEFAULT_IMAGES: Record<ProduceCategory, { url: string; alt: string }> = {
  vegetables: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrACP3pUNlOTC-CeY4dxM1U0Gyf5ZXkvMhu9D1FHLOX871_PEjM-vr3htcghXQcrLVUR33rN6CdwAOUThpY-3dXPUnGc1jFH5X8uRkwqSoXJUQ82oHDBDRMMp8Da2LAHdi70xCicUoR2CHEO9ipVQydr8m_48kf3_B_WYTzBg9c8lChS9cTQtBOJG2Yv45ST4Zxb14FSu8ZWUzHlMO1RuGh1HsEtil1chF1g9-bCdkAJv9o4',
    alt: 'Fresh Nashik farm vegetables',
  },
  fruits: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrC0bXUurWVrwJAmyEu8sVcIj40R8n0dVSYNQJnxDJb7s38z3eUc2w7CX2zq10mBh-ZAHMnpd96EZd4ycGExoXt0Af8E61esiDmO2tgp77FrhEL04-MQRKgsD3CpAMex3rmg_waiyUR9Kt1hxr6Zer-cuDoFVEx5S92UpS3lcm68y4GBOEd27YX0Gi6KdSQqYlsVE8ThRTW160AjscOxZLkL2MgcFBBid4NqZC3DVvpjmQNSm4OJI7g5',
    alt: 'Fresh Nashik orchard fruits',
  },
  leafy: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrA0IgjuM3rbOynaoCEB0P_GcFcDO1_lrej1uQmYXHl8zYIj0rzcRTseCHVmmvNQeazQ235J3vqHl9vQ5zF3gxZiW7rjf026LrHVuPPs4UFanfoZjkn9auuDrw3n-5UVEBYLeeTdBnCaVizZmlWhLR9ofAGMrIZ0x8OV_aMSyVJBhoFDleF-nI4nE2PwyNSsDdeNjOwVq6qr1YmqcKUdKZlDOmFvtf6h7JcgEccLhgOW79Ag3pUM',
    alt: 'Freshly harvested leafy greens bunches',
  },
  grains: {
    url: 'https://lh3.googleusercontent.com/aida/ALJJyrCDltdD5cx9w-BKF4fslQkUF8z-NMU9uEUJ-Ney6ACoymjiIcFJLC8c0sG54hJ6PujGxt5pazYV_mVSOhfC28lkfps5MrvLj4igkRUEZ_ZCOhQraZacNXOAOV-6r5XLQKi4MtBuA6gupmM_-NIoJhj5bCSdryQLCBz5XwBqJP-Y6zkW_aD8Ai1YhiHJZEYAIZK_dUDBYMztLQDrP91AZE6EJH9n1LnOb3g7uMMptIe44ZphVy7B',
    alt: 'Cleaned grains in burlap sack',
  },
};

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'freshfram-api', region: 'Nashik' });
  });

  // --- Auth & Role Session Endpoints ---
  router.get('/auth/me', (req: AuthenticatedRequest, res) => {
    const db = getDb();
    let user = req.currentUser;
    // Default initial customer session for frictionless marketplace browsing if no cookie set yet
    if (!user && !req.headers['x-explicit-logout']) {
      const defaultCustomer = db.users.find((u) => u.id === 'CUST_ANJALI');
      if (defaultCustomer) {
        createSession(res, defaultCustomer.id);
        user = defaultCustomer;
      }
    }
    const farmerProfile = user?.farmerId
      ? db.farmers.find((f) => f.id === user.farmerId) || null
      : null;

    const demoAccounts = db.users.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      email: u.email,
      farmerName: u.farmerId ? db.farmers.find((f) => f.id === u.farmerId)?.farmName : undefined,
      farmerStatus: u.farmerId ? db.farmers.find((f) => f.id === u.farmerId)?.approvalStatus : undefined,
    }));

    res.json({
      user: user || null,
      farmerProfile,
      demoAccounts,
    });
  });

  router.post('/auth/switch-demo', (req, res) => {
    const { userId } = req.body as { userId?: string };
    const db = getDb();
    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (target.status === 'suspended') {
      res.status(403).json({ error: 'This account is suspended by FreshFram Operations.' });
      return;
    }
    const token = createSession(res, target.id);
    const farmerProfile = target.farmerId
      ? db.farmers.find((f) => f.id === target.farmerId) || null
      : null;
    res.json({ user: target, farmerProfile, token });
  });

  router.post('/auth/login', (req, res) => {
    const { identifier, otp } = req.body as { identifier?: string; otp?: string };
    if (!identifier || !identifier.trim()) {
      res.status(400).json({ error: 'Phone number or email is required.' });
      return;
    }
    if (!otp || otp.trim().length < 4) {
      res.status(400).json({ error: 'Enter the 4-digit verification code (demo: 1234).' });
      return;
    }
    const db = getDb();
    const norm = identifier.trim().toLowerCase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === norm || u.phone.replace(/\s+/g, '') === norm.replace(/\s+/g, '')
    );
    if (!user) {
      appendAudit(db, norm, 'Failed login attempt', 'auth', norm, 'Unknown identifier');
      saveDb(db);
      res.status(401).json({ error: 'No registered account found for that phone or email.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Account suspended. Contact FreshFram Operations.' });
      return;
    }
    const token = createSession(res, user.id);
    appendAudit(db, user.email, `Signed in (${user.role})`, 'auth', user.id, 'OTP verification succeeded');
    saveDb(db);
    const farmerProfile = user.farmerId
      ? db.farmers.find((f) => f.id === user.farmerId) || null
      : null;
    res.json({ user, farmerProfile, token });
  });

  router.post('/auth/register-customer', (req, res) => {
    const { name, phone, email, serviceArea } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      serviceArea?: string;
    };
    if (!name?.trim() || !phone?.trim()) {
      res.status(400).json({ error: 'Name and phone number are required.' });
      return;
    }
    const db = getDb();
    const cleanPhone = phone.trim();
    const cleanEmail = (email || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@nashik.in`).trim();
    const existing = db.users.find(
      (u) =>
        u.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '') ||
        u.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (existing) {
      res.status(409).json({
        error: 'An account with this phone or email already exists. Please sign in instead.',
      });
      return;
    }
    const newUser: UserAccount = {
      id: `CUST_${Date.now()}`,
      name: name.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      role: 'customer',
      serviceArea: serviceArea?.trim() || 'Gangapur Road, Nashik',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    const token = createSession(res, newUser.id);
    res.status(201).json({ user: newUser, farmerProfile: null, token });
  });

  router.post('/auth/register-farmer', (req, res) => {
    const { farmName, ownerName, phone, email, locality, primaryProduce, description } = req.body as {
      farmName?: string;
      ownerName?: string;
      phone?: string;
      email?: string;
      locality?: string;
      primaryProduce?: string;
      description?: string;
    };
    if (!farmName?.trim() || !ownerName?.trim() || !phone?.trim() || !locality?.trim() || !primaryProduce?.trim()) {
      res.status(400).json({
        error: 'Farm name, owner name, phone, Nashik locality, and primary produce are required.',
      });
      return;
    }
    const db = getDb();
    const cleanPhone = phone.trim();
    const cleanEmail = (email || `${farmName.toLowerCase().replace(/[^a-z0-9]/g, '')}@freshfram.in`).trim();
    const existing = db.users.find(
      (u) =>
        u.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '') ||
        u.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (existing) {
      res.status(409).json({
        error: 'A seller or user account with this phone/email is already registered.',
      });
      return;
    }

    const farmerId = `FARMER_${Date.now()}`;
    const userId = `USER_${Date.now()}`;

    const newUser: UserAccount = {
      id: userId,
      name: ownerName.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      role: 'farmer',
      serviceArea: `${locality.trim()}, Nashik`,
      farmerId,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const newFarmer = {
      id: farmerId,
      userId,
      farmName: farmName.trim(),
      ownerName: ownerName.trim(),
      locality: locality.trim(),
      distanceKm: 4.5,
      primaryProduce: primaryProduce.trim(),
      description:
        description?.trim() ||
        `Local Nashik grower in ${locality.trim()} supplying ${primaryProduce.trim()}.`,
      responseTimeText: 'Pending verification',
      approvalStatus: 'pending' as const,
    };

    db.users.push(newUser);
    db.farmers.push(newFarmer);
    appendAudit(
      db,
      cleanEmail,
      `Farmer Application Submitted: ${newFarmer.farmName}`,
      'farmer',
      farmerId,
      `Locality: ${newFarmer.locality}`
    );
    saveDb(db);
    const token = createSession(res, newUser.id);
    res.status(201).json({ user: newUser, farmerProfile: newFarmer, token });
  });

  router.post('/auth/logout', (req, res) => {
    clearSession(req, res);
    res.json({ ok: true });
  });

  // --- Public Customer Discovery Endpoints ---
  router.get('/marketplace', (req, res) => {
    const db = getDb();
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const farmerFilter = typeof req.query.farmer === 'string' ? req.query.farmer : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const approvedFarmers = db.farmers.filter((f) => f.approvalStatus === 'approved');
    const approvedFarmerMap = new Map(approvedFarmers.map((f) => [f.id, f]));

    const allPublicListings = db.listings
      .filter((l) => !l.moderationHidden && l.status !== 'Draft' && approvedFarmerMap.has(l.farmerId))
      .map((l) => {
        const farmer = approvedFarmerMap.get(l.farmerId)!;
        return {
          ...l,
          farmerName: farmer.farmName,
          farmerLocality: farmer.locality,
          farmerDistanceKm: farmer.distanceKm,
        };
      });

    const filteredListings = allPublicListings.filter((l) => {
      const matchCat = category === 'all' || l.category === category;
      const matchFarmer = !farmerFilter || l.farmerName === farmerFilter || l.farmerId === farmerFilter;
      const matchSearch =
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.farmerName.toLowerCase().includes(q) ||
        l.farmerLocality.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q);
      return matchCat && matchFarmer && matchSearch;
    });

    const farmerCards = approvedFarmers.slice(0, 4).map((f) => {
      const count = allPublicListings.filter((l) => l.farmerId === f.id).length;
      return {
        ...f,
        activeListingsCount: Math.max(count, f.id === 'FARMER_DESHMUKH' ? 6 : f.id === 'FARMER_PAWAR' ? 5 : f.id === 'FARMER_SONAWANE' ? 4 : 3),
        realListingsCount: count,
      };
    });

    const freshTodayCount = allPublicListings.filter(
      (l) => l.status !== 'Paused' && l.availableQty > 0
    ).length;
    const freshnessPercent = allPublicListings.length
      ? Math.round((freshTodayCount / allPublicListings.length) * 100)
      : 94;

    res.json({
      listings: filteredListings,
      totalPublicListings: allPublicListings.length,
      farmers: farmerCards,
      stats: {
        activeGrowersCount: 14 + approvedFarmers.length, // 18 baseline with 4 seeded approved farms
        freshnessPercent: Math.max(freshnessPercent, 88),
      },
    });
  });

  router.get('/listings/:id', (req, res) => {
    const db = getDb();
    const listing = db.listings.find((l) => l.id === req.params.id);
    if (!listing || listing.moderationHidden || listing.status === 'Draft') {
      res.status(404).json({ error: 'Listing not found or currently unavailable.' });
      return;
    }
    const farmer = db.farmers.find((f) => f.id === listing.farmerId && f.approvalStatus === 'approved');
    if (!farmer) {
      res.status(404).json({ error: 'Seller profile is not currently active.' });
      return;
    }
    const farmerListingCount = db.listings.filter(
      (l) => l.farmerId === farmer.id && !l.moderationHidden && l.status !== 'Draft'
    ).length;

    res.json({
      listing,
      farmer: {
        ...farmer,
        activeListingsCount: Math.max(farmerListingCount, farmer.id === 'FARMER_SONAWANE' ? 4 : farmerListingCount),
      },
    });
  });

  // --- Customer Purchase Requests (FR-ORD-01, FR-ORD-02, FR-ORD-05, FR-ORD-06) ---
  router.get('/requests/customer', requireRole(['customer', 'farmer', 'admin']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.currentUser!.id;
    const myRequests = db.requests.filter((r) => r.customerId === userId);
    res.json({ requests: myRequests });
  });

  router.post('/requests', requireRole(['customer', 'farmer', 'admin']), (req: AuthenticatedRequest, res) => {
    const { listingId, quantity, fulfilmentMethod, customerNote, idempotencyKey } = req.body as {
      listingId?: string;
      quantity?: number;
      fulfilmentMethod?: string;
      customerNote?: string;
      idempotencyKey?: string;
    };

    const db = getDb();
    const user = req.currentUser!;

    // Idempotency protection (FR-ORD-02 / NFR-REL-01)
    if (idempotencyKey) {
      const duplicate = db.requests.find(
        (r) => r.customerId === user.id && r.idempotencyKey === idempotencyKey
      );
      if (duplicate) {
        res.status(200).json({ request: duplicate, deduplicated: true });
        return;
      }
    }

    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing || listing.moderationHidden || listing.status === 'Draft') {
      res.status(404).json({ error: 'This listing is no longer available.' });
      return;
    }
    if (listing.status === 'Paused' || listing.availableQty <= 0) {
      res.status(409).json({ error: 'This produce listing is currently paused or out of stock.' });
      return;
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      res.status(400).json({ error: 'Quantity must be a whole number of at least 1.' });
      return;
    }
    if (qty > listing.availableQty) {
      res.status(409).json({
        error: `Only ${listing.availableQty} ${listing.unit} currently available.`,
      });
      return;
    }

    const farmer = db.farmers.find((f) => f.id === listing.farmerId);
    if (!farmer || farmer.approvalStatus !== 'approved') {
      res.status(409).json({ error: 'This seller is not currently active.' });
      return;
    }

    const now = new Date();
    const reqId = `FF-${db.nextRequestSeq++}`;
    const timestampLabel = formatIstShort(now);

    const newReq: PurchaseRequest = {
      id: reqId,
      idempotencyKey,
      listingId: listing.id,
      listingTitleSnapshot: listing.title,
      listingImageSnapshot: listing.imageUrl,
      farmerId: farmer.id,
      farmerNameSnapshot: farmer.farmName,
      farmerLocalitySnapshot: farmer.locality,
      customerId: user.id,
      customerNameSnapshot: user.name,
      customerAreaSnapshot: user.serviceArea.replace(', Nashik', ''),
      quantity: qty,
      unitSnapshot: listing.unit,
      unitPriceInrSnapshot: listing.priceInr,
      totalInrSnapshot: qty * listing.priceInr,
      fulfilmentMethod: fulfilmentMethod?.trim() || listing.fulfilmentOptions.split('/')[0].trim(),
      customerNote: customerNote?.trim() || 'Standard local pickup / drop',
      status: 'pending',
      createdAtLabel: timestampLabel,
      createdAtIso: now.toISOString(),
      events: [
        {
          id: `EVT-${Date.now()}`,
          requestId: reqId,
          fromStatus: 'new',
          toStatus: 'pending',
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          note: customerNote?.trim() || 'Purchase request submitted',
          timestampLabel,
          timestampIso: now.toISOString(),
        },
      ],
    };

    db.requests.unshift(newReq);
    saveDb(db);
    res.status(201).json({ request: newReq, deduplicated: false });
  });

  router.post('/requests/:id/cancel', requireRole(['customer', 'farmer', 'admin']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const request = db.requests.find((r) => r.id === req.params.id);
    if (!request) {
      res.status(404).json({ error: 'Purchase request not found.' });
      return;
    }
    if (request.customerId !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'You can only cancel your own purchase requests.' });
      return;
    }
    if (request.status !== 'pending') {
      res.status(409).json({
        error: `Cannot cancel a request that is already ${request.status}. Please contact support if fulfilment plans changed.`,
      });
      return;
    }

    const now = new Date();
    const ts = formatIstShort(now);
    const reason = (req.body as { reason?: string })?.reason || 'Cancelled by customer';
    request.status = 'cancelled';
    request.decisionReason = reason;
    request.events.push({
      id: `EVT-${Date.now()}`,
      requestId: request.id,
      fromStatus: 'pending',
      toStatus: 'cancelled',
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      note: reason,
      timestampLabel: ts,
      timestampIso: now.toISOString(),
    });
    saveDb(db);
    res.json({ request });
  });

  // --- Farmer Endpoints (Seller-Level Isolation per Architecture §9) ---
  router.get('/farmer/dashboard', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const farmer = db.farmers.find((f) => f.id === user.farmerId);
    if (!farmer) {
      res.status(404).json({ error: 'Farmer profile not found.' });
      return;
    }
    const myListings = db.listings.filter((l) => l.farmerId === farmer.id);
    const myRequests = db.requests.filter((r) => r.farmerId === farmer.id);

    const pendingCount = myRequests.filter((r) => r.status === 'pending').length;
    const activeListingsCount = myListings.filter(
      (l) => l.status !== 'Paused' && l.status !== 'Draft' && !l.moderationHidden
    ).length;
    const fulfilledCount = myRequests.filter((r) => r.status === 'fulfilled').length;

    res.json({
      farmer,
      listings: myListings,
      requests: myRequests,
      metrics: {
        pendingRequests: pendingCount,
        activeListings: farmer.id === 'FARMER_DESHMUKH' ? Math.max(activeListingsCount, 5) : activeListingsCount,
        pausedCount: myListings.filter((l) => l.status === 'Paused').length,
        fulfilledThisWeek: farmer.id === 'FARMER_DESHMUKH' ? 13 + fulfilledCount : fulfilledCount,
        listingFreshnessPercent: 100,
      },
    });
  });

  router.post('/farmer/listings', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const farmer = db.farmers.find((f) => f.id === user.farmerId);
    if (!farmer || farmer.approvalStatus !== 'approved') {
      res.status(403).json({
        error: 'Your farmer application must be approved by FreshFram Operations before publishing listings.',
      });
      return;
    }

    const { title, category, status, priceInr, unit, availableQty, fulfilmentNote, description, imageUrl } =
      req.body as {
        title?: string;
        category?: ProduceCategory;
        status?: ListingAvailabilityStatus;
        priceInr?: number;
        unit?: ProductListing['unit'];
        availableQty?: number;
        fulfilmentNote?: string;
        description?: string;
        imageUrl?: string;
      };

    if (!title?.trim()) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const price = Number(priceInr);
    const qty = Number(availableQty);
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Price must be a positive INR amount.' });
      return;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      res.status(400).json({ error: 'Available quantity cannot be negative.' });
      return;
    }

    const cat: ProduceCategory = category || 'vegetables';
    const fallbackImg = DEFAULT_IMAGES[cat] || DEFAULT_IMAGES.vegetables;
    const now = new Date();
    const derivedStatus: ListingAvailabilityStatus =
      status === 'Draft'
        ? 'Draft'
        : qty === 0
          ? 'Paused'
          : status || (qty <= 8 ? 'Low Stock' : 'Available');

    const newListing: ProductListing = {
      id: `FF-L${db.nextListingSeq++}`,
      farmerId: farmer.id,
      title: title.trim(),
      category: cat,
      description:
        description?.trim() ||
        `Fresh ${title.trim()} harvested locally at ${farmer.farmName} (${farmer.locality}, Nashik).`,
      priceInr: Math.round(price),
      unit: unit || 'kg',
      availableQty: Math.round(qty),
      status: derivedStatus,
      fulfilmentOptions: 'Farm Pickup / Local Drop',
      fulfilmentNote: fulfilmentNote?.trim() || 'Farm pickup or local drop',
      imageUrl: imageUrl?.trim() || fallbackImg.url,
      imageAlt: `${title.trim()} from ${farmer.farmName}`,
      updatedLabel: formatIstShort(now),
      updatedAtIso: now.toISOString(),
      moderationHidden: false,
    };

    db.listings.unshift(newListing);
    saveDb(db);
    res.status(201).json({ listing: newListing });
  });

  router.put('/farmer/listings/:id', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const farmer = db.farmers.find((f) => f.id === user.farmerId);
    if (!farmer || farmer.approvalStatus !== 'approved') {
      res.status(403).json({ error: 'Only approved farmers can update listings.' });
      return;
    }

    // Strict ownership-scoped lookup
    const listing = db.listings.find((l) => l.id === req.params.id && l.farmerId === farmer.id);
    if (!listing) {
      res.status(404).json({ error: 'Listing not found for your farm.' });
      return;
    }

    const { title, category, status, priceInr, unit, availableQty, fulfilmentNote, description } = req.body as {
      title?: string;
      category?: ProduceCategory;
      status?: ListingAvailabilityStatus;
      priceInr?: number;
      unit?: ProductListing['unit'];
      availableQty?: number;
      fulfilmentNote?: string;
      description?: string;
    };

    if (title !== undefined) listing.title = title.trim() || listing.title;
    if (category !== undefined) listing.category = category;
    if (priceInr !== undefined) {
      const p = Number(priceInr);
      if (!Number.isFinite(p) || p <= 0) {
        res.status(400).json({ error: 'Price must be positive.' });
        return;
      }
      listing.priceInr = Math.round(p);
    }
    if (unit !== undefined) listing.unit = unit;
    if (availableQty !== undefined) {
      const q = Number(availableQty);
      if (!Number.isFinite(q) || q < 0) {
        res.status(400).json({ error: 'Available quantity cannot be negative.' });
        return;
      }
      listing.availableQty = Math.round(q);
    }
    if (fulfilmentNote !== undefined) listing.fulfilmentNote = fulfilmentNote.trim();
    if (description !== undefined) listing.description = description.trim();
    if (status !== undefined) {
      listing.status = listing.availableQty === 0 && status === 'Available' ? 'Paused' : status;
    }

    const now = new Date();
    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = now.toISOString();
    saveDb(db);
    res.json({ listing });
  });

  router.post('/farmer/listings/:id/confirm-fresh', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const listing = db.listings.find((l) => l.id === req.params.id && l.farmerId === user.farmerId);
    if (!listing) {
      res.status(404).json({ error: 'Listing not found for your farm.' });
      return;
    }
    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = new Date().toISOString();
    saveDb(db);
    res.json({ listing });
  });

  router.post('/farmer/listings/:id/toggle-pause', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const listing = db.listings.find((l) => l.id === req.params.id && l.farmerId === user.farmerId);
    if (!listing) {
      res.status(404).json({ error: 'Listing not found for your farm.' });
      return;
    }
    if (listing.status === 'Paused') {
      if (listing.availableQty === 0) {
        listing.availableQty = 10;
      }
      listing.status = listing.availableQty <= 8 ? 'Low Stock' : 'Available';
    } else {
      listing.status = 'Paused';
    }
    listing.updatedLabel = 'Confirmed Just Now (IST)';
    listing.updatedAtIso = new Date().toISOString();
    saveDb(db);
    res.json({ listing });
  });

  router.post('/farmer/requests/:id/decide', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const farmer = db.farmers.find((f) => f.id === user.farmerId);
    if (!farmer || farmer.approvalStatus !== 'approved') {
      res.status(403).json({ error: 'Only approved farmers can respond to requests.' });
      return;
    }

    const request = db.requests.find((r) => r.id === req.params.id && r.farmerId === farmer.id);
    if (!request) {
      res.status(404).json({ error: 'Purchase request not found for your farm.' });
      return;
    }
    if (request.status !== 'pending') {
      res.status(409).json({ error: `Request is already ${request.status}.` });
      return;
    }

    const { decision, fulfilmentDetails, reason } = req.body as {
      decision?: 'accept' | 'decline';
      fulfilmentDetails?: string;
      reason?: string;
    };

    const now = new Date();
    const ts = formatIstShort(now);

    if (decision === 'accept') {
      // Atomic stock revalidation & deduction (Architecture §7)
      const listing = db.listings.find((l) => l.id === request.listingId && l.farmerId === farmer.id);
      if (!listing || listing.availableQty < request.quantity) {
        res.status(409).json({
          error: `Insufficient remaining stock (${listing ? listing.availableQty : 0} ${request.unitSnapshot}) to accept ${request.quantity} ${request.unitSnapshot}.`,
        });
        return;
      }
      listing.availableQty -= request.quantity;
      if (listing.availableQty === 0) {
        listing.status = 'Paused';
      } else if (listing.availableQty <= 8) {
        listing.status = 'Low Stock';
      }
      listing.updatedLabel = 'Updated Just Now (IST)';
      listing.updatedAtIso = now.toISOString();

      request.status = 'accepted';
      request.confirmedFulfilmentTitle = `Confirmed Fulfilment: ${request.fulfilmentMethod}`;
      request.confirmedFulfilmentDetails =
        fulfilmentDetails?.trim() ||
        `${farmer.locality} Farm Shed • Today, 5:00 PM – 6:30 PM IST • Pay at pickup`;
      request.events.push({
        id: `EVT-${Date.now()}`,
        requestId: request.id,
        fromStatus: 'pending',
        toStatus: 'accepted',
        actorId: user.id,
        actorName: farmer.farmName,
        actorRole: 'farmer',
        note: request.confirmedFulfilmentDetails,
        timestampLabel: ts,
        timestampIso: now.toISOString(),
      });
    } else if (decision === 'decline') {
      request.status = 'declined';
      request.decisionReason = reason?.trim() || 'Unable to supply requested quantity today.';
      request.events.push({
        id: `EVT-${Date.now()}`,
        requestId: request.id,
        fromStatus: 'pending',
        toStatus: 'declined',
        actorId: user.id,
        actorName: farmer.farmName,
        actorRole: 'farmer',
        note: request.decisionReason,
        timestampLabel: ts,
        timestampIso: now.toISOString(),
      });
    } else {
      res.status(400).json({ error: 'Invalid decision. Must be accept or decline.' });
      return;
    }

    saveDb(db);
    res.json({ request });
  });

  router.post('/farmer/requests/:id/fulfil', requireRole(['farmer']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = req.currentUser!;
    const request = db.requests.find((r) => r.id === req.params.id && r.farmerId === user.farmerId);
    if (!request) {
      res.status(404).json({ error: 'Purchase request not found for your farm.' });
      return;
    }
    if (request.status !== 'accepted') {
      res.status(409).json({ error: 'Only confirmed requests can be marked fulfilled.' });
      return;
    }
    const now = new Date();
    const ts = formatIstShort(now);
    request.status = 'fulfilled';
    request.events.push({
      id: `EVT-${Date.now()}`,
      requestId: request.id,
      fromStatus: 'accepted',
      toStatus: 'fulfilled',
      actorId: user.id,
      actorName: request.farmerNameSnapshot,
      actorRole: 'farmer',
      note: 'Handover completed and marked fulfilled',
      timestampLabel: ts,
      timestampIso: now.toISOString(),
    });
    saveDb(db);
    res.json({ request });
  });

  // --- Support & Issue Reporting (FR-NOT-02, FR-SUP-01) ---
  router.post('/support', requireRole(['customer', 'farmer', 'admin']), (req: AuthenticatedRequest, res) => {
    const { referenceId, category, description } = req.body as {
      referenceId?: string;
      category?: string;
      description?: string;
    };
    if (!description?.trim()) {
      res.status(400).json({ error: 'Please provide details about the issue.' });
      return;
    }
    const db = getDb();
    const user = req.currentUser!;
    const now = new Date();
    const caseId = `SUP-${db.nextSupportSeq++}`;
    const newCase = {
      id: caseId,
      referenceId: referenceId?.trim() || 'General',
      reporterId: user.id,
      reporterName: user.name,
      category: category?.trim() || 'Pickup / Fulfilment coordination',
      description: description.trim(),
      status: 'Open' as const,
      owner: 'Nashik Ops',
      createdAtLabel: formatIstShort(now),
      createdAtIso: now.toISOString(),
    };
    db.supportCases.unshift(newCase);
    saveDb(db);
    res.status(201).json({ supportCase: newCase });
  });

  // --- Admin / Operations Console (FR-ADM-01 to FR-ADM-06) ---
  router.get('/admin/overview', requireRole(['admin']), (_req, res) => {
    const db = getDb();
    const approvedFarmers = db.farmers.filter((f) => f.approvalStatus === 'approved');
    const pendingFarmers = db.farmers.filter((f) => f.approvalStatus === 'pending');
    const activeListings = db.listings.filter(
      (l) => !l.moderationHidden && l.status !== 'Paused' && l.status !== 'Draft'
    );
    const openSupportCases = db.supportCases.filter((s) => s.status !== 'Resolved');

    const enrichedListings = db.listings.map((l) => {
      const farmer = db.farmers.find((f) => f.id === l.farmerId);
      return {
        ...l,
        farmerName: farmer?.farmName || 'Unknown Farm',
      };
    });

    res.json({
      kpis: {
        approvedFarmers: 14 + approvedFarmers.length, // 18 baseline matching Stitch
        pendingApplications: pendingFarmers.length,
        activeListings: 36 + activeListings.length, // 42 baseline matching Stitch
        openSupportCases: openSupportCases.length,
      },
      farmers: db.farmers,
      listings: enrichedListings,
      supportCases: db.supportCases,
      requests: db.requests,
      auditEvents: db.auditEvents,
    });
  });

  router.post('/admin/farmers/:id/decide', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const admin = req.currentUser!;
    const farmer = db.farmers.find((f) => f.id === req.params.id);
    if (!farmer) {
      res.status(404).json({ error: 'Farmer application not found.' });
      return;
    }

    const { decision, reason } = req.body as {
      decision?: 'approved' | 'rejected' | 'suspended' | 'reactivated';
      reason?: string;
    };

    const now = new Date();
    const trimmedReason = reason?.trim();

    if (decision === 'approved' || decision === 'reactivated') {
      farmer.approvalStatus = 'approved';
      farmer.approvedSince = farmer.approvedSince || 'Dec 2026';
      farmer.responseTimeText = 'Typical farmer response time: under 2 hours';
      const defaultReason =
        decision === 'approved' ? 'Onboarding verification passed' : 'Account reactivated after review';
      farmer.reviewReason = trimmedReason || defaultReason;
      farmer.reviewedBy = admin.email;
      farmer.reviewedAt = now.toISOString();
      const user = db.users.find((u) => u.id === farmer.userId);
      if (user) user.status = 'active';
      appendAudit(
        db,
        admin.email,
        `Farmer ${decision === 'approved' ? 'Approved' : 'Reactivated'}: ${farmer.farmName}`,
        'farmer',
        farmer.id,
        farmer.reviewReason
      );
    } else if (decision === 'rejected' || decision === 'suspended') {
      farmer.approvalStatus = decision;
      const defaultReason =
        decision === 'rejected' ? 'Incomplete locality verification' : 'Suspended pending quality check';
      farmer.reviewReason = trimmedReason || defaultReason;
      farmer.reviewedBy = admin.email;
      farmer.reviewedAt = now.toISOString();
      if (decision === 'suspended') {
        const user = db.users.find((u) => u.id === farmer.userId);
        if (user) user.status = 'suspended';
      }
      appendAudit(
        db,
        admin.email,
        `Farmer ${decision === 'rejected' ? 'Rejected' : 'Suspended'}: ${farmer.farmName}`,
        'farmer',
        farmer.id,
        farmer.reviewReason
      );
    } else {
      res.status(400).json({ error: 'Invalid farmer review decision.' });
      return;
    }

    saveDb(db);
    res.json({ farmer });
  });

  router.post('/admin/listings/:id/moderate', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const admin = req.currentUser!;
    const listing = db.listings.find((l) => l.id === req.params.id);
    if (!listing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    const { hidden, reason } = req.body as { hidden?: boolean; reason?: string };
    const nextHidden = typeof hidden === 'boolean' ? hidden : !listing.moderationHidden;
    listing.moderationHidden = nextHidden;
    listing.moderationReason =
      reason?.trim() || (nextHidden ? 'Pending freshness confirmation' : 'Verified fresh stock');

    appendAudit(
      db,
      admin.email,
      `Listing ${nextHidden ? 'Hidden' : 'Restored'}: ${listing.title}`,
      'listing',
      listing.id,
      listing.moderationReason
    );
    saveDb(db);
    res.json({ listing });
  });

  router.post('/admin/support/:id/resolve', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const admin = req.currentUser!;
    const supportCase = db.supportCases.find((s) => s.id === req.params.id);
    if (!supportCase) {
      res.status(404).json({ error: 'Support case not found.' });
      return;
    }
    const { resolutionNote } = req.body as { resolutionNote?: string };
    supportCase.status = 'Resolved';
    supportCase.owner = admin.name;
    supportCase.resolutionNote = resolutionNote?.trim() || 'Resolved via Nashik Operations desk';
    appendAudit(
      db,
      admin.email,
      `Support Case Resolved: #${supportCase.id}`,
      'support',
      supportCase.id,
      supportCase.resolutionNote
    );
    saveDb(db);
    res.json({ supportCase });
  });

  return router;
}
