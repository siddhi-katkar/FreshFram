import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { encodeSessionToken, resetRevokedTokens, verifySessionToken } from '../../server/auth.ts';
import { ValidationError } from '../../server/utils/errors.ts';
import { validateLogin, validateRegisterFarmer } from '../../server/validators/authValidator.ts';
import { validateCreateListing } from '../../server/validators/listingValidator.ts';
import { validateCreateRequest } from '../../server/validators/requestValidator.ts';

describe('Auth token signing & verification', () => {
  it('verifies valid tokens and rejects tampered or expired tokens', () => {
    resetRevokedTokens();
    const token = encodeSessionToken('CUST_ANJALI', 60_000);
    assert.equal(verifySessionToken(token), 'CUST_ANJALI');

    const [payload, sig] = token.split('.');
    const tampered = `${payload}.${sig.slice(0, -1)}X`;
    assert.equal(verifySessionToken(tampered), null);

    const expired = encodeSessionToken('CUST_ANJALI', -1000);
    assert.equal(verifySessionToken(expired), null);
  });
});

describe('Input validators', () => {
  it('validates login and rejects short OTP', () => {
    assert.deepEqual(validateLogin({ identifier: ' anjali@nashik.in ', otp: ' 1234 ' }), {
      identifier: 'anjali@nashik.in',
      otp: '1234',
    });
    assert.throws(() => validateLogin({ identifier: 'anjali@nashik.in', otp: '12' }), ValidationError);
  });

  it('validates farmer registration phone & required fields', () => {
    assert.throws(
      () =>
        validateRegisterFarmer({
          farmName: 'Test Farm',
          ownerName: 'Owner',
          phone: '123',
          locality: 'Panchavati',
          primaryProduce: 'Tomatoes',
        }),
      ValidationError
    );
  });

  it('rejects negative price/qty and unsafe imageUrl XSS schemes', () => {
    assert.throws(
      () =>
        validateCreateListing({
          title: 'Onions',
          category: 'vegetables',
          priceInr: -10,
          unit: 'kg',
          availableQty: 5,
        }),
      ValidationError
    );

    assert.throws(
      () =>
        validateCreateListing({
          title: 'Onions',
          category: 'vegetables',
          priceInr: 40,
          unit: 'kg',
          availableQty: 5,
          imageUrl: 'javascript:alert(1)',
        }),
      ValidationError
    );
  });

  it('requires integer quantity >= 1 on purchase requests', () => {
    assert.throws(
      () => validateCreateRequest({ listingId: 'FF-L101', quantity: 1.5 }),
      ValidationError
    );
    assert.throws(
      () => validateCreateRequest({ listingId: 'FF-L101', quantity: 0 }),
      ValidationError
    );
  });
});
