import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';

function AppRoutes() {
  const { user, token, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <Loader2 className="spin" size={28} />
        <p>Validando sessão...</p>
      </div>
    );
  }

  // RF-003: Área privada acessível apenas com sessão JWT validada
  if (!user || !token) {
    return <AuthPage />;
  }

  return <DashboardPage />;
}

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
