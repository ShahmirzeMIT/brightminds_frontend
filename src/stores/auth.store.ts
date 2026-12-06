import { create } from 'zustand';
import type { UserProfile } from '@brightminds/shared';

// UI convenience only. Never persisted, never an authorization source: the backend is authoritative.
interface AuthState {
  ready: boolean;
  signedIn: boolean;          // Firebase session exists
  profile: UserProfile | null; // null + signedIn => needs registration
  authError: string | null;    // backend rejected the session (e.g. API down, wrong project config)
  setAuthError: (e: string | null) => void;
  setSession: (p: { signedIn: boolean; profile: UserProfile | null }) => void;
  reset: () => void;
}
export const useAuthStore = create<AuthState>((set) => ({
  ready: false, signedIn: false, profile: null, authError: null,
  setSession: ({ signedIn, profile }) => set({ ready: true, signedIn, profile, authError: null }),
  setAuthError: (authError) => set({ ready: true, signedIn: false, profile: null, authError }),
  reset: () => set({ ready: true, signedIn: false, profile: null, authError: null }),
}));
