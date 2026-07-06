import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type AuthUser = {
  id: string;
  username: string;
  role: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  accessToken: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const authApiBase = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:4002';

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch(`${authApiBase}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok && data.accessToken) {
        setAccessToken(data.accessToken);
        const profile = await fetch(`${authApiBase}/api/auth/me`, {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        const profileData = await profile.json();
        if (profile.ok) setUser(profileData);
      } else {
        setUser(null);
        setAccessToken(null);
      }
    } catch {
      setUser(null);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  }, [authApiBase]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (username: string, password: string) => {
    const response = await fetch(`${authApiBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Login failed');
    setAccessToken(data.accessToken);
    const profile = await fetch(`${authApiBase}/api/auth/me`, {
      headers: { Authorization: `Bearer ${data.accessToken}` },
    });
    const profileData = await profile.json();
    if (!profile.ok) throw new Error(profileData.error || 'Could not load profile');
    setUser(profileData);
  }, [authApiBase]);

  const logout = useCallback(async () => {
    await fetch(`${authApiBase}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    setAccessToken(null);
    setUser(null);
  }, [authApiBase]);

  const value = useMemo(() => ({ user, accessToken, login, logout, refreshSession, loading }), [accessToken, loading, login, logout, refreshSession, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
