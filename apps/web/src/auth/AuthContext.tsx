import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchProfile,
  login as apiLogin,
  register as apiRegister,
  type AuthUser,
  type UserProfile,
} from '../api';
import { getStoredToken, setStoredToken } from './storage';

type AuthContextValue = {
  user: AuthUser | null;
  profile: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (input: {
    email: string;
    username: string;
    password: string;
    displayName?: string;
  }) => Promise<string | null>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshProfile = useCallback(async () => {
    if (!token) {
      setUser(null);
      setProfile(null);
      return;
    }
    try {
      const data = await fetchProfile(token);
      setUser(data.user);
      setProfile(data);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
      setProfile(null);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setUser(null);
      setProfile(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchProfile(token);
        if (!cancelled) {
          setUser(data.user);
          setProfile(data);
        }
      } catch {
        if (!cancelled) {
          setStoredToken(null);
          setToken(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { token: t, user: u } = await apiLogin(email, password);
      setStoredToken(t);
      setToken(t);
      setUser(u);
      await refreshProfile();
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : 'Login failed';
    }
  }, [refreshProfile]);

  const register = useCallback(
    async (input: { email: string; username: string; password: string; displayName?: string }) => {
      try {
        const { token: t, user: u } = await apiRegister(input);
        setStoredToken(t);
        setToken(t);
        setUser(u);
        await refreshProfile();
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : 'Registration failed';
      }
    },
    [refreshProfile]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      token,
      loading,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, profile, token, loading, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
