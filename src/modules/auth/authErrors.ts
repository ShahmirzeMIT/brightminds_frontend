/** Firebase Auth error codes → readable, translated messages (never show "auth/…" to users). */
const MAP: Record<string, string> = {
  'auth/invalid-credential': 'auth.errors.badCredentials',
  'auth/invalid-login-credentials': 'auth.errors.badCredentials',
  'auth/wrong-password': 'auth.errors.badCredentials',
  'auth/user-not-found': 'auth.errors.badCredentials',
  'auth/invalid-email': 'auth.invalidEmail',
  'auth/too-many-requests': 'auth.tooManyRequests',
  'auth/user-disabled': 'auth.errors.disabled',
  'auth/network-request-failed': 'auth.errors.network',
  'auth/email-already-in-use': 'auth.errors.emailInUse',
  'auth/weak-password': 'auth.weakPassword',
  'auth/popup-blocked': 'auth.errors.popupBlocked',
  'auth/operation-not-allowed': 'auth.errors.notAllowed',
};
export const authErrorText = (t: (k: string) => string, code?: string | null) => (code && MAP[code] ? t(MAP[code]) : code ?? t('auth.errors.generic'));
