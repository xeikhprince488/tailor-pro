import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { type AuthState, type User } from '@/types';

interface AuthContextValue extends AuthState {
  login: (username: string, password: string, rememberMe: boolean) => boolean;
  logout: () => void;
}

const MOCK_USER: User = {
  id: 'user-001',
  username: 'admin',
  displayName: 'Ahmad Admin',
  role: 'Administrator',
};

const VALID_CREDENTIALS = { username: 'admin', password: 'admin123' };

function getStoredAuth(): AuthState {
  try {
    const ls = localStorage.getItem('tailor_auth');
    if (ls) return JSON.parse(ls) as AuthState;
    const ss = sessionStorage.getItem('tailor_auth');
    if (ss) return JSON.parse(ss) as AuthState;
  } catch {
    // ignore
  }
  return { user: null, isAuthenticated: false };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(getStoredAuth);

  const login = useCallback(
    (username: string, password: string, rememberMe: boolean): boolean => {
      if (
        username === VALID_CREDENTIALS.username &&
        password === VALID_CREDENTIALS.password
      ) {
        const newState: AuthState = { user: MOCK_USER, isAuthenticated: true };
        setAuthState(newState);
        if (rememberMe) {
          localStorage.setItem('tailor_auth', JSON.stringify(newState));
        } else {
          sessionStorage.setItem('tailor_auth', JSON.stringify(newState));
        }
        return true;
      }
      return false;
    },
    []
  );

  const logout = useCallback(() => {
    setAuthState({ user: null, isAuthenticated: false });
    localStorage.removeItem('tailor_auth');
    sessionStorage.removeItem('tailor_auth');
  }, []);

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
