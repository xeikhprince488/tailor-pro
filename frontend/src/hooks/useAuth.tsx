import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authService } from '@/services/authService';
import type { UserResponse, UserRole } from '@/types';

interface AuthContextValue {
  user: UserResponse | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  loading: boolean;
  needsFirstRunSetup: boolean;
  checkSetupStatus: () => Promise<boolean>;
  createInitialAdmin: (data: { name: string; username: string; password: string }) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('auth_token'));
  const [loading, setLoading] = useState<boolean>(true);
  const [needsFirstRunSetup, setNeedsFirstRunSetup] = useState<boolean>(false);

  const checkSetupStatus = useCallback(async (): Promise<boolean> => {
    try {
      const res = await authService.getSetupStatus();
      setNeedsFirstRunSetup(!res.hasUsers);
      return !res.hasUsers;
    } catch {
      return false;
    }
  }, []);

  const initializeAuth = useCallback(async () => {
    setLoading(true);
    try {
      const isSetupNeeded = await checkSetupStatus();
      if (isSetupNeeded) {
        setUser(null);
        setToken(null);
        localStorage.removeItem('auth_token');
        setLoading(false);
        return;
      }

      const storedToken = localStorage.getItem('auth_token');
      if (storedToken) {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
        setToken(storedToken);
      } else {
        setUser(null);
        setToken(null);
      }
    } catch {
      // Token invalid or expired
      localStorage.removeItem('auth_token');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, [checkSetupStatus]);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  const createInitialAdmin = useCallback(async (data: { name: string; username: string; password: string }) => {
    setLoading(true);
    try {
      const session = await authService.createInitialAdmin(data);
      localStorage.setItem('auth_token', session.token);
      setToken(session.token);
      setUser(session.user);
      setNeedsFirstRunSetup(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setLoading(true);
    try {
      const session = await authService.login(username, password);
      localStorage.setItem('auth_token', session.token);
      setToken(session.token);
      setUser(session.user);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem('auth_token');
      setToken(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  const isAuthenticated = !!user && !!token;
  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        isStaff,
        loading,
        needsFirstRunSetup,
        checkSetupStatus,
        createInitialAdmin,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
