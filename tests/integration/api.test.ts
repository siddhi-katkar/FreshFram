import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { resetRevokedTokens } from '../../server/auth.ts';
import { resetRateLimiters } from '../../server/middlewares/rateLimit.ts';
import { resetDbCache } from '../../server/store.ts';

let server: Server;
let baseUrl = '';
let tempDir = '';

async function apiJson(
  route: string,
  options: RequestInit & { token?: string; logoutHeader?: boolean } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.token) headers['x-freshfram-token'] = options.token;
  if (options.logoutHeader) headers['x-explicit-logout'] = '1';

  const res = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers,
  });
  const body = await res.json();
  return { status: res.status, headers: res.headers, body };
}

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.ENABLE_DEMO_AUTH = 'true';
  process.env.DEMO_OTP_CODE = '1234';
  process.env.RATE_LIMIT_MAX = '100';

  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'freshfram-test-'));
  process.env.FRESHFRAM_DATA_DIR = tempDir;
  resetDbCache();
  resetRevokedTokens();
  resetRateLimiters();

  const app = createApiApp();
  server = app.listen(0);
  const addr = server.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('FreshFram API integration', () => {
  it('returns health status, security headers, and JSON 404 for unknown API routes', async () => {
    const health = await apiJson('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');

    const missing = await apiJson('/api/nonexistent-endpoint');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);
    assert.equal(missing.body.code, 'NOT_FOUND');
    assert.ok(missing.body.error);
  });

  it('enforces OTP validation and logout token revocation', async () => {
    const badOtp = await apiJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'anjali.kulkarni@nashik.in', otp: '9999' }),
    });
    assert.equal(badOtp.status, 401);

    const goodLogin = await apiJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: 'anjali.kulkarni@nashik.in', otp: '1234' }),
    });
    assert.equal(goodLogin.status, 200);
    const token = goodLogin.body.token as string;
    assert.ok(token);

    const logout = await apiJson('/api/auth/logout', { method: 'POST', token });
    assert.equal(logout.status, 200);

    // Revoked token can no longer access protected endpoints
    const afterLogout = await apiJson('/api/requests/customer', { token });
    assert.equal(afterLogout.status, 401);
  });

  it('registers customer, blocks duplicate identity, and isolates customer requests', async () => {
    const reg = await apiJson('/api/auth/register-customer', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Sneha Patil',
        phone: '+91 98230 99881',
        email: 'sneha.patil@nashik.in',
        serviceArea: 'Gangapur Road, Nashik',
      }),
    });
    assert.equal(reg.status, 201);
    const snehaToken = reg.body.token as string;

    const dup = await apiJson('/api/auth/register-customer', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Sneha Duplicate',
        phone: '+91 98230 99881',
        serviceArea: 'Gangapur Road, Nashik',
      }),
    });
    assert.equal(dup.status, 409);

    // Sneha cannot cancel Anjali's request FF-2050
    const forbiddenCancel = await apiJson('/api/requests/FF-2050/cancel', {
      method: 'POST',
      token: snehaToken,
      body: JSON.stringify({ reason: 'Not mine' }),
    });
    assert.equal(forbiddenCancel.status, 403);
  });

  it('enforces farmer onboarding pending gate, admin approval, seller isolation, and atomic stock deduction', async () => {
    // 1. Register new farmer -> enters pending state
    const farmerReg = await apiJson('/api/auth/register-farmer', {
      method: 'POST',
      body: JSON.stringify({
        farmName: 'Gaikwad Green Acres',
        ownerName: 'Mahesh Gaikwad',
        phone: '+91 94222 99111',
        locality: 'Adgaon',
        primaryProduce: 'Spinach & Tomatoes',
      }),
    });
    assert.equal(farmerReg.status, 201);
    assert.equal(farmerReg.body.farmerProfile.approvalStatus, 'pending');
    const newFarmerId = farmerReg.body.farmerProfile.id as string;
    const newFarmerToken = farmerReg.body.token as string;

    // 2. Pending farmer cannot create a listing
    const blockedCreate = await apiJson('/api/farmer/listings', {
      method: 'POST',
      token: newFarmerToken,
      body: JSON.stringify({
        title: 'Fresh Spinach',
        category: 'leafy',
        priceInr: 30,
        unit: 'bunch',
        availableQty: 10,
      }),
    });
    assert.equal(blockedCreate.status, 403);

    // 3. Non-admin cannot access admin endpoints
    const nonAdmin = await apiJson('/api/admin/overview', { token: newFarmerToken });
    assert.equal(nonAdmin.status, 403);

    // 4. Sign in as Admin and approve new farmer
    const adminLogin = await apiJson('/api/auth/switch-demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'ADMIN_PRIYA' }),
    });
    const adminToken = adminLogin.body.token as string;

    const approve = await apiJson(`/api/admin/farmers/${newFarmerId}/decide`, {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({ decision: 'approved', reason: 'Verified farm docs' }),
    });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.farmer.approvalStatus, 'approved');

    // 5. Approved farmer creates a listing with qty 5
    const createdListing = await apiJson('/api/farmer/listings', {
      method: 'POST',
      token: newFarmerToken,
      body: JSON.stringify({
        title: 'Fresh Adgaon Spinach',
        category: 'leafy',
        priceInr: 30,
        unit: 'bunch',
        availableQty: 5,
      }),
    });
    assert.equal(createdListing.status, 201);
    const listingId = createdListing.body.listing.id as string;
    assert.equal(createdListing.body.listing.status, 'Low Stock');

    // 6. Seller isolation: Deshmukh cannot edit Gaikwad's listing
    const deshmukhLogin = await apiJson('/api/auth/switch-demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'USER_DESHMUKH' }),
    });
    const crossEdit = await apiJson(`/api/farmer/listings/${listingId}`, {
      method: 'PUT',
      token: deshmukhLogin.body.token,
      body: JSON.stringify({ priceInr: 99 }),
    });
    assert.equal(crossEdit.status, 404);

    // 7. Customer submits two requests (each qty 4) and tests idempotency
    const custLogin = await apiJson('/api/auth/switch-demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'CUST_ANJALI' }),
    });
    const custToken = custLogin.body.token as string;

    const req1 = await apiJson('/api/requests', {
      method: 'POST',
      token: custToken,
      body: JSON.stringify({
        listingId,
        quantity: 4,
        idempotencyKey: 'idem-spinach-1',
      }),
    });
    assert.equal(req1.status, 201);

    const req1Dup = await apiJson('/api/requests', {
      method: 'POST',
      token: custToken,
      body: JSON.stringify({
        listingId,
        quantity: 4,
        idempotencyKey: 'idem-spinach-1',
      }),
    });
    assert.equal(req1Dup.status, 200);
    assert.equal(req1Dup.body.deduplicated, true);
    assert.equal(req1Dup.body.request.id, req1.body.request.id);

    const req2 = await apiJson('/api/requests', {
      method: 'POST',
      token: custToken,
      body: JSON.stringify({
        listingId,
        quantity: 4,
        idempotencyKey: 'idem-spinach-2',
      }),
    });
    assert.equal(req2.status, 201);

    // 8. Farmer accepts req1 -> stock drops 5 -> 1; accepting req2 (qty 4) fails with 409
    const accept1 = await apiJson(`/api/farmer/requests/${req1.body.request.id}/decide`, {
      method: 'POST',
      token: newFarmerToken,
      body: JSON.stringify({ decision: 'accept' }),
    });
    assert.equal(accept1.status, 200);
    assert.equal(accept1.body.request.status, 'accepted');

    // Cannot cancel an accepted request
    const cancelAccepted = await apiJson(`/api/requests/${req1.body.request.id}/cancel`, {
      method: 'POST',
      token: custToken,
    });
    assert.equal(cancelAccepted.status, 409);

    const accept2 = await apiJson(`/api/farmer/requests/${req2.body.request.id}/decide`, {
      method: 'POST',
      token: newFarmerToken,
      body: JSON.stringify({ decision: 'accept' }),
    });
    assert.equal(accept2.status, 409);

    // 9. Farmer marks req1 fulfilled
    const fulfil = await apiJson(`/api/farmer/requests/${req1.body.request.id}/fulfil`, {
      method: 'POST',
      token: newFarmerToken,
    });
    assert.equal(fulfil.status, 200);
    assert.equal(fulfil.body.request.status, 'fulfilled');

    // 10. Admin suspends farmer -> suspended farmer blocked with 403
    const suspend = await apiJson(`/api/admin/farmers/${newFarmerId}/decide`, {
      method: 'POST',
      token: adminToken,
      body: JSON.stringify({ decision: 'suspended', reason: 'Audit test suspension' }),
    });
    assert.equal(suspend.status, 200);

    const suspendedAccess = await apiJson('/api/farmer/dashboard', { token: newFarmerToken });
    assert.equal(suspendedAccess.status, 403);
  });

  it('enforces minOrderQty on requests and excludes moderated listings from public discovery', async () => {
    const custLogin = await apiJson('/api/auth/switch-demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'CUST_ANJALI' }),
    });
    const custToken = custLogin.body.token as string;

    // FF-L109 (Shalu White Jowar) has minOrderQty: 5
    const belowMin = await apiJson('/api/requests', {
      method: 'POST',
      token: custToken,
      body: JSON.stringify({ listingId: 'FF-L109', quantity: 2 }),
    });
    assert.equal(belowMin.status, 409);

    // Admin hides FF-L101 -> excluded from /api/marketplace and /api/listings/FF-L101
    const adminLogin = await apiJson('/api/auth/switch-demo', {
      method: 'POST',
      body: JSON.stringify({ userId: 'ADMIN_PRIYA' }),
    });
    const hide = await apiJson('/api/admin/listings/FF-L101/moderate', {
      method: 'POST',
      token: adminLogin.body.token,
      body: JSON.stringify({ hidden: true, reason: 'Quality check' }),
    });
    assert.equal(hide.status, 200);

    const detail = await apiJson('/api/listings/FF-L101');
    assert.equal(detail.status, 404);

    const market = await apiJson('/api/marketplace');
    assert.equal(
      market.body.listings.some((l: { id: string }) => l.id === 'FF-L101'),
      false
    );
  });

  it('enforces rate limiting on auth endpoints', async () => {
    resetRateLimiters();
    process.env.RATE_LIMIT_MAX = '3';
    try {
      for (let i = 0; i < 3; i++) {
        const res = await apiJson('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: 'unknown@nashik.in', otp: '1234' }),
        });
        assert.equal(res.status, 401);
      }
      const throttled = await apiJson('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: 'unknown@nashik.in', otp: '1234' }),
      });
      assert.equal(throttled.status, 429);
      assert.equal(throttled.body.code, 'RATE_LIMITED');
    } finally {
      process.env.RATE_LIMIT_MAX = '100';
      resetRateLimiters();
    }
  });

  it('disables demo auth shortcuts when ENABLE_DEMO_AUTH=false and enforces CORS allowlist', async () => {
    process.env.ENABLE_DEMO_AUTH = 'false';
    process.env.ALLOWED_ORIGINS = 'https://fresh-fram.vercel.app';
    try {
      const me = await apiJson('/api/auth/me');
      assert.equal(me.status, 200);
      assert.equal(me.body.user, null);
      assert.deepEqual(me.body.demoAccounts, []);

      const sw = await apiJson('/api/auth/switch-demo', {
        method: 'POST',
        body: JSON.stringify({ userId: 'CUST_ANJALI' }),
      });
      assert.equal(sw.status, 403);

      const login = await apiJson('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: 'anjali.kulkarni@nashik.in', otp: '1234' }),
      });
      assert.equal(login.status, 503);

      const allowedCors = await fetch(`${baseUrl}/api/health`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://fresh-fram.vercel.app' },
      });
      assert.equal(allowedCors.status, 204);
      assert.equal(
        allowedCors.headers.get('access-control-allow-origin'),
        'https://fresh-fram.vercel.app'
      );

      const blockedCors = await fetch(`${baseUrl}/api/health`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example' },
      });
      assert.equal(blockedCors.status, 204);
      assert.equal(blockedCors.headers.get('access-control-allow-origin'), null);
    } finally {
      process.env.ENABLE_DEMO_AUTH = 'true';
      delete process.env.ALLOWED_ORIGINS;
    }
  });
});
