import { useState } from 'react';
import { AlertBanner } from './components/AlertBanner';
import { AuthModal } from './components/AuthModal';
import { Navbar, type ActiveTab } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ExplorePage } from './pages/ExplorePage';
import { HostPanelPage } from './pages/HostPanelPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

function SpaceHubAppShell() {
  const { user, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('explore');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [globalNotice, setGlobalNotice] = useState<string | null>(null);

  if (initializing) {
    return <div className="loading-box">Carregando SpaceHub...</div>;
  }

  return (
    <>
      <Navbar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setGlobalNotice(null);
          setActiveTab(tab);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {globalNotice && (
        <div className="container" style={{ marginTop: '1rem' }}>
          <AlertBanner type="success" message={globalNotice} onClose={() => setGlobalNotice(null)} />
        </div>
      )}

      {activeTab === 'explore' && (
        <ExplorePage
          onRequireAuth={() => setAuthModalOpen(true)}
          onBookingSuccess={() => {
            setGlobalNotice('Reserva confirmada com sucesso!');
            setActiveTab('bookings');
          }}
        />
      )}

      {activeTab === 'bookings' && user && <MyBookingsPage />}

      {activeTab === 'host' && user?.role === 'HOST' && <HostPanelPage />}

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => setAuthModalOpen(false)}
        />
      )}
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <SpaceHubAppShell />
    </AuthProvider>
  );
}

export default App;
