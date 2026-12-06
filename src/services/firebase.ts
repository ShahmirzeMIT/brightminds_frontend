import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

// Client SDK = authentication only. No Firestore client, no Admin SDK in the browser.
const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
});
export const firebaseAuth = getAuth(app);
// Emulator auth shows a fake Google screen; real Google sign-in needs VITE_USE_EMULATORS=false.
if (import.meta.env.VITE_USE_EMULATORS === 'true') connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true });

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' }); // always show Google's account chooser

/** Google sign-in in a popup. Returns false when the user simply closed the popup. */
export async function signInWithGoogle(): Promise<boolean> {
  // Called directly from the click handler with no await before it, so popup blockers allow it.
  try { await signInWithPopup(firebaseAuth, googleProvider); return true; }
  catch (e: any) {
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return false;
    throw e;
  }
}
