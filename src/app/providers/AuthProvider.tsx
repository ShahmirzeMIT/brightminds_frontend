import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { UserProfile } from '@brightminds/shared';
import { authApi } from '@/modules/auth/services/auth.service';
import { AppError } from '@/services/api/error-handler';
import { firebaseAuth } from '@/services/firebase';
import { useAuthStore } from '@/stores/auth.store';
import { useTrainingStore } from '@/stores/training.store';
import { queryClient } from './QueryProvider';

interface AuthContextType {
  /** Firebase user (identity only). */
  user: User | null;
  /** Trusted profile from the API: role and status come from the server, never from the client. */
  profile: UserProfile | null;
  /** True until the first auth check has finished. */
  loading: boolean;
  /** Current ID token, in memory only (never localStorage: any injected script could read it there). */
  token: string | null;
  logout: () => Promise<void>;
  logoutLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

/** Drops every piece of per-user client state (logout / account switch). */
function clearUserState() {
  queryClient.clear();
  useTrainingStore.getState().selectStudent(null);
  sessionStorage.removeItem('redirectAfterLogin');
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const { ready, profile, setSession, setAuthError } = useAuthStore();
  const uidRef = useRef<string | null>(null); // whose profile is loaded; token refreshes don't reload it

  useEffect(() => {
    // onIdTokenChanged = onAuthStateChanged + every token refresh. The Firebase SDK refreshes the
    // ID token by itself before it expires (~1h), so no manual timer or expiry parsing is needed.
    return onIdTokenChanged(firebaseAuth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        uidRef.current = null; setToken(null); clearUserState();
        return setSession({ signedIn: false, profile: null });
      }
      try {
        setToken(await fbUser.getIdToken());
        if (uidRef.current === fbUser.uid) return; // only the token was refreshed
        if (uidRef.current) clearUserState();        // a different account signed in
        uidRef.current = fbUser.uid;
        setSession({ signedIn: true, profile: await authApi.me() });
      } catch (e) {
        if (e instanceof AppError && e.code === 'PROFILE_REQUIRED') return setSession({ signedIn: true, profile: null });
        // Signed in with Firebase but the API refused: say why instead of silently showing the login form again.
        console.error('[auth] /auth/me failed', e);
        uidRef.current = null;
        setAuthError(e instanceof AppError ? `${e.code}: ${e.message}` : (e as Error).message);
      }
    });
  }, [setSession, setAuthError]);

  const logout = useCallback(async () => {
    setLogoutLoading(true);
    try {
      // Backend first, while the token is still valid: it revokes this account's refresh tokens server-side.
      // The server takes the uid from the verified token, so nobody can log out someone else.
      await authApi.logout().catch((e) => console.error('[auth] backend logout failed', e));
    } finally {
      await signOut(firebaseAuth).catch((e) => console.error('[auth] Firebase signOut failed', e));
      // onIdTokenChanged(null) clears the session; done here too so the UI never waits on it
      uidRef.current = null; setUser(null); setToken(null); clearUserState();
      setSession({ signedIn: false, profile: null });
      setLogoutLoading(false);
    }
  }, [setSession]);

  return (
    <AuthContext.Provider value={{ user, profile, loading: !ready, token, logout, logoutLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
