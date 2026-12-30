import { Building2, CalendarCheck, Compass, LogIn, LogOut, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type ActiveTab = 'explore' | 'bookings' | 'host';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenAuth: () => void;
}

export function Navbar({ activeTab, onChangeTab, onOpenAuth }: NavbarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="brand" onClick={() => onChangeTab('explore')}>
          <span className="brand-icon">
            <Building2 size={20} />
          </span>
          <span>SpaceHub</span>
        </button>

        <nav className="nav-links" aria-label="Navegação principal">
          <button
            type="button"
            className={`nav-btn ${activeTab === 'explore' ? 'active' : ''}`}
            onClick={() => onChangeTab('explore')}
          >
            <Compass size={17} />
            Explorar
          </button>

          {user && (
            <button
              type="button"
              className={`nav-btn ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => onChangeTab('bookings')}
            >
              <CalendarCheck size={17} />
              Minhas Reservas
            </button>
          )}

          {user?.role === 'HOST' && (
            <button
              type="button"
              className={`nav-btn ${activeTab === 'host' ? 'active' : ''}`}
              onClick={() => onChangeTab('host')}
            >
              <PlusCircle size={17} />
              Painel do Anfitrião
            </button>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{user.name}</div>
                <span className={`role-badge ${user.role === 'HOST' ? 'host' : 'guest'}`}>
                  {user.role === 'HOST' ? 'Anfitrião' : 'Hóspede'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  void logout().then(() => onChangeTab('explore'));
                }}
              >
                <LogOut size={15} />
                Sair
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              <LogIn size={16} />
              Entrar / Cadastrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
