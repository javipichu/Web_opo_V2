'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, api, getStoredToken, setOnUnauthorized, setStoredToken } from './api';
import type { User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Al montar, intenta restaurar sesión si hay token
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setState({ user: null, loading: false, error: null });
      return;
    }
    api
      .me()
      .then(({ user }) => setState({ user, loading: false, error: null }))
      .catch(() => {
        setStoredToken(null);
        setState({ user: null, loading: false, error: null });
      });
  }, []);

  const handleAuth = useCallback(
    async (op: () => Promise<{ token: string; user: User }>) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const { token, user } = await op();
        setStoredToken(token);
        setState({ user, loading: false, error: null });
      } catch (err) {
        const message = err instanceof ApiError ? err.message : 'Error desconocido';
        setState((s) => ({ ...s, loading: false, error: message }));
        throw err;
      }
    },
    [],
  );

  const login = useCallback(
    (email: string, password: string) => handleAuth(() => api.login(email, password)),
    [handleAuth],
  );

  const register = useCallback(
    (email: string, password: string) => handleAuth(() => api.register(email, password)),
    [handleAuth],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setState({ user: null, loading: false, error: null });
  }, []);

  // Registra el handler global de 401: si una petición autenticada devuelve 401,
  // la sesión está rota → forzamos logout. El router redirigirá a /login en las
  // páginas que ya escuchan al cambio de `user`.
  useEffect(() => {
    setOnUnauthorized(() => logout());
    return () => setOnUnauthorized(null);
  }, [logout]);

  const refresh = useCallback(async () => {
    try {
      const { user } = await api.me();
      setState((s) => ({ ...s, user }));
    } catch {
      /* silencioso: lo gestionará la próxima petición */
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
