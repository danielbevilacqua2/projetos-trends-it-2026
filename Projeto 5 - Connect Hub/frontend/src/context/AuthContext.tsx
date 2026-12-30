import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler } from '../services/api';
import type { User } from '../types';

const TOKEN_STORAGE_KEY = 'connect_hub_token';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isInitializing: boolean;
  sessionNotice: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: (notice?: string) => void;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(Boolean(token));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const logout = useCallback((notice?: string) => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignora indisponibilidade de storage
    }
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('Sua sessão expirou ou é inválida. Faça login novamente para continuar.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      if (!token) {
        setIsInitializing(false);
        return;
      }

      if (user) {
        setIsInitializing(false);
        return;
      }

      setIsInitializing(true);
      try {
        const { user: fetchedUser } = await api.getMe(token);
        if (active) {
          setUser(fetchedUser);
        }
      } catch {
        if (active) {
          logout('Sua sessão expirou ou é inválida. Faça login novamente para continuar.');
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, [token, user, logout]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login({ email, password });
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    } catch {
      // fallback em memória
    }
    setSessionNotice(null);
    setToken(response.token);
    setUser(response.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const response = await api.register({ name, email, password });
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    } catch {
      // fallback em memória
    }
    setSessionNotice(null);
    setToken(response.token);
    setUser(response.user);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isInitializing,
        sessionNotice,
        login,
        register,
        logout,
        clearSessionNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
