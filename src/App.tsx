import { useEffect, useState } from 'react';
import { fetchCustomerRequests, fetchMe } from './api';
import { AuthModal } from './components/AuthModal';
import { AdminConsole } from './pages/AdminConsole';
import { CustomerBrowse } from './pages/CustomerBrowse';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { ListingEditor } from './pages/ListingEditor';
import { MyRequests } from './pages/MyRequests';
import { ProductDetail } from './pages/ProductDetail';
import type { AppScreen, DemoAccountSummary, FarmerProfile, UserAccount } from './types';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('browse');
  const [selectedListingId, setSelectedListingId] = useState<string>('FF-L108');
  const [editListingId, setEditListingId] = useState<string | undefined>(undefined);
  const [farmerFilter, setFarmerFilter] = useState<string>('');

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountSummary[]>([]);
  const [activeRequestCount, setActiveRequestCount] = useState<number>(2);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<
    'switch' | 'login' | 'register-customer' | 'register-farmer'
  >('switch');

  async function refreshSessionAndCount() {
    try {
      const me = await fetchMe();
      setCurrentUser(me.user);
      setFarmerProfile(me.farmerProfile);
      setDemoAccounts(me.demoAccounts);
      if (me.user) {
        const reqs = await fetchCustomerRequests().catch(() => ({ requests: [] }));
        const count = reqs.requests.filter(
          (r) => r.status === 'pending' || r.status === 'accepted'
        ).length;
        setActiveRequestCount(count);
      } else {
        setActiveRequestCount(0);
      }
    } catch {
      // Initial session check failed silently
    }
  }

  useEffect(() => {
    refreshSessionAndCount();
  }, []);

  function handleNavigate(
    nextScreen: AppScreen,
    opts?: { listingId?: string; farmerFilter?: string; editListingId?: string }
  ) {
    if (opts?.listingId) {
      setSelectedListingId(opts.listingId);
    }
    if (opts?.farmerFilter !== undefined) {
      setFarmerFilter(opts.farmerFilter);
    } else if (nextScreen !== 'browse') {
      setFarmerFilter('');
    }
    if (nextScreen === 'listing-editor') {
      setEditListingId(opts?.editListingId);
    } else {
      setEditListingId(undefined);
    }
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenAuth(
    tab: 'switch' | 'login' | 'register-customer' | 'register-farmer' = 'switch'
  ) {
    setAuthInitialTab(tab);
    setAuthModalOpen(true);
  }

  function handleAuthenticated(user: UserAccount | null, farmer: FarmerProfile | null) {
    setCurrentUser(user);
    setFarmerProfile(farmer);
    if (user) {
      fetchCustomerRequests()
        .then((res) => {
          const count = res.requests.filter(
            (r) => r.status === 'pending' || r.status === 'accepted'
          ).length;
          setActiveRequestCount(count);
        })
        .catch(() => setActiveRequestCount(0));
    } else {
      setActiveRequestCount(0);
    }
  }

  return (
    <>
      {screen === 'browse' && (
        <CustomerBrowse
          currentUser={currentUser}
          activeRequestCount={activeRequestCount}
          initialFarmerFilter={farmerFilter}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
          onRequestCreated={refreshSessionAndCount}
        />
      )}

      {screen === 'detail' && (
        <ProductDetail
          listingId={selectedListingId}
          currentUser={currentUser}
          activeRequestCount={activeRequestCount}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
          onRequestCreated={refreshSessionAndCount}
        />
      )}

      {screen === 'requests' && (
        <MyRequests
          currentUser={currentUser}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
          onRequestsChanged={setActiveRequestCount}
        />
      )}

      {screen === 'farmer-dashboard' && (
        <FarmerDashboard
          currentUser={currentUser}
          farmerProfile={farmerProfile}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {screen === 'listing-editor' && (
        <ListingEditor
          currentUser={currentUser}
          farmerProfile={farmerProfile}
          editListingId={editListingId}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {screen === 'admin' && (
        <AdminConsole
          currentUser={currentUser}
          onNavigate={handleNavigate}
          onOpenAuth={handleOpenAuth}
          onAuthenticated={handleAuthenticated}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialTab={authInitialTab}
        currentUser={currentUser}
        demoAccounts={demoAccounts}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </>
  );
}
