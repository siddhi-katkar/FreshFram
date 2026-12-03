import { useState, type FormEvent } from 'react';
import {
  loginWithOtp,
  logoutSession,
  registerCustomer,
  registerFarmer,
  switchDemoAccount,
} from '../api';
import type { DemoAccountSummary, FarmerProfile, UserAccount } from '../types';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'switch' | 'login' | 'register-customer' | 'register-farmer';
  currentUser: UserAccount | null;
  demoAccounts: DemoAccountSummary[];
  onClose: () => void;
  onAuthenticated: (user: UserAccount | null, farmerProfile: FarmerProfile | null) => void;
}

export function AuthModal({
  open,
  initialTab = 'switch',
  currentUser,
  demoAccounts,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'switch' | 'login' | 'register-customer' | 'register-farmer'>(
    initialTab
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Login form
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('1234');

  // Customer registration
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custArea, setCustArea] = useState('Gangapur Road, Nashik');

  // Farmer registration
  const [farmName, setFarmName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [farmPhone, setFarmPhone] = useState('');
  const [farmLocality, setFarmLocality] = useState('Panchavati');
  const [primaryProduce, setPrimaryProduce] = useState('');
  const [farmDesc, setFarmDesc] = useState('');

  if (!open) return null;

  async function handleDemoSwitch(userId: string) {
    setError('');
    setBusy(true);
    try {
      const res = await switchDemoAccount(userId);
      onAuthenticated(res.user, res.farmerProfile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch account.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await loginWithOtp(identifier, otp);
      onAuthenticated(res.user, res.farmerProfile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterCustomer(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await registerCustomer({
        name: custName,
        phone: custPhone,
        email: custEmail || undefined,
        serviceArea: custArea,
      });
      onAuthenticated(res.user, null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Customer registration failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterFarmer(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await registerFarmer({
        farmName,
        ownerName,
        phone: farmPhone,
        locality: farmLocality,
        primaryProduce,
        description: farmDesc,
      });
      onAuthenticated(res.user, res.farmerProfile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Farmer application failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await logoutSession();
      onAuthenticated(null, null);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
          <div>
            <h2 id="auth-modal-title" className="font-headline text-headline-md text-light-on-surface">
              FreshFram Account &amp; Role Access
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {currentUser
                ? `Signed in as ${currentUser.name} (${currentUser.role})`
                : 'Browsing as Guest — sign in or register to submit requests or manage listings.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-gutter-xs border-b border-light-outline-variant pb-gutter-sm">
          <button
            type="button"
            onClick={() => {
              setTab('switch');
              setError('');
            }}
            className={`px-3 py-1.5 rounded font-body text-label-md transition-colors whitespace-nowrap ${
              tab === 'switch'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-variant'
            }`}
          >
            Pilot Personas
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`px-3 py-1.5 rounded font-body text-label-md transition-colors whitespace-nowrap ${
              tab === 'login'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-variant'
            }`}
          >
            OTP Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register-customer');
              setError('');
            }}
            className={`px-3 py-1.5 rounded font-body text-label-md transition-colors whitespace-nowrap ${
              tab === 'register-customer'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-variant'
            }`}
          >
            New Customer
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register-farmer');
              setError('');
            }}
            className={`px-3 py-1.5 rounded font-body text-label-md transition-colors whitespace-nowrap ${
              tab === 'register-farmer'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-variant'
            }`}
          >
            Farmer Application
          </button>
        </div>

        {error && (
          <div className="rounded border border-light-error bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container">
            {error}
          </div>
        )}

        {tab === 'switch' && (
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Select a Nashik pilot account to authenticate server-side and test role-based permissions:
            </p>
            <div className="flex flex-col gap-gutter-xs">
              {demoAccounts.map((acc) => {
                const isCurrent = currentUser?.id === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSwitch(acc.id)}
                    className={`text-left px-3 py-2.5 rounded border flex items-center justify-between gap-gutter-sm transition-colors ${
                      isCurrent
                        ? 'border-light-primary bg-light-surface-variant'
                        : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-body text-label-lg text-light-on-surface truncate">
                        {acc.farmerName ? `${acc.farmerName} (${acc.name})` : acc.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {acc.role.toUpperCase()}
                        {acc.farmerStatus ? ` · ${acc.farmerStatus}` : ''} · {acc.email}
                      </p>
                    </div>
                    <span className="font-body text-label-md text-light-primary shrink-0">
                      {isCurrent ? 'Active' : 'Switch'}
                    </span>
                  </button>
                );
              })}
            </div>
            {currentUser && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="mt-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-md hover:bg-light-error-container"
              >
                Sign Out to Guest Mode
              </button>
            )}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="login-id" className="font-body text-label-md text-light-on-surface">
                Registered Phone or Email
              </label>
              <input
                id="login-id"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g., anjali.kulkarni@nashik.in or ops.priya@freshfram"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="login-otp" className="font-body text-label-md text-light-on-surface">
                Verification OTP (Pilot test code: 1234)
              </label>
              <input
                id="login-otp"
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
            >
              {busy ? 'Verifying...' : 'Verify & Sign In'}
            </button>
          </form>
        )}

        {tab === 'register-customer' && (
          <form onSubmit={handleRegisterCustomer} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="cust-name" className="font-body text-label-md text-light-on-surface">
                Full Name
              </label>
              <input
                id="cust-name"
                type="text"
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="e.g., Sneha Patil"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="cust-phone" className="font-body text-label-md text-light-on-surface">
                  Mobile Number
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="+91 98230 00000"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="cust-area" className="font-body text-label-md text-light-on-surface">
                  Nashik Area
                </label>
                <select
                  id="cust-area"
                  value={custArea}
                  onChange={(e) => setCustArea(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                >
                  <option value="Gangapur Road, Nashik">Gangapur Road, Nashik</option>
                  <option value="Panchavati, Nashik">Panchavati, Nashik</option>
                  <option value="Nashik Road">Nashik Road</option>
                  <option value="Dindori Road, Nashik">Dindori Road, Nashik</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="cust-email" className="font-body text-label-md text-light-on-surface">
                Email (Optional)
              </label>
              <input
                id="cust-email"
                type="email"
                value={custEmail}
                onChange={(e) => setCustEmail(e.target.value)}
                placeholder="sneha@nashik.in"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
            >
              {busy ? 'Creating Account...' : 'Create Customer Account'}
            </button>
          </form>
        )}

        {tab === 'register-farmer' && (
          <form onSubmit={handleRegisterFarmer} className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Submit your Nashik farm profile for verification. Applications enter Pending Review until approved by FreshFram Operations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="farm-name" className="font-body text-label-md text-light-on-surface">
                  Farm / Seller Name
                </label>
                <input
                  id="farm-name"
                  type="text"
                  required
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="e.g., Gaikwad Green Acres"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="farm-owner" className="font-body text-label-md text-light-on-surface">
                  Grower / Contact Name
                </label>
                <input
                  id="farm-owner"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g., Mahesh Gaikwad"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="farm-phone" className="font-body text-label-md text-light-on-surface">
                  Phone Number
                </label>
                <input
                  id="farm-phone"
                  type="tel"
                  required
                  value={farmPhone}
                  onChange={(e) => setFarmPhone(e.target.value)}
                  placeholder="+91 94222 12345"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="farm-loc" className="font-body text-label-md text-light-on-surface">
                  Nashik Locality
                </label>
                <input
                  id="farm-loc"
                  type="text"
                  required
                  value={farmLocality}
                  onChange={(e) => setFarmLocality(e.target.value)}
                  placeholder="e.g., Adgaon / Makhmalabad"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                />
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="farm-produce" className="font-body text-label-md text-light-on-surface">
                Primary Produce
              </label>
              <input
                id="farm-produce"
                type="text"
                required
                value={primaryProduce}
                onChange={(e) => setPrimaryProduce(e.target.value)}
                placeholder="e.g., Tomatoes, spinach, cluster beans"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="farm-desc" className="font-body text-label-md text-light-on-surface">
                Farm &amp; Fulfilment Description
              </label>
              <textarea
                id="farm-desc"
                rows={2}
                value={farmDesc}
                onChange={(e) => setFarmDesc(e.target.value)}
                placeholder="Pickup hours, farm shed location, or local drop coverage..."
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container"
            >
              {busy ? 'Submitting Application...' : 'Submit Farmer Application'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
