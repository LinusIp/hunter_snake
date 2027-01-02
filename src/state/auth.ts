/**
 * Accounts, the way Atlas does them (same Firebase project, same Google flow, same server check):
 * - everyone starts as a guest (anonymous sign-in) and can play and earn coins;
 * - "Continue with Google" links the guest to the Google account, so the same user id (and progress) carries on;
 *   if that Google account already has a save, it signs in to it instead;
 * - buying and keeping skins needs the Google account: those live on the server (D1).
 * Google opens in a popup. There is no redirect fallback: Google's answer would come back through another site
 * (firebaseapp.com), and browsers that block third-party storage lose it. A blocked popup gets a clear message instead.
 * The Firebase SDK loads in the background after the game is on screen. Without it the game still plays offline.
 */
import { api, setTokenSource } from './api.ts';
import { adoptServerProgress, getState, localProgressForMigration, resetLocalProgress, setAccount, setSignInError, toast } from './store.ts';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBliFfBxydbDb3HfFmfdormcGS4AkUVgFM',
  authDomain: 'atlas-6680b.firebaseapp.com',
  projectId: 'atlas-6680b',
  appId: '1:322999308580:web:c2d72912cdee21728063b1',
};

export interface AuthUser {
  uid: string;
  isAnonymous: boolean;
  email: string | null;
  provider?: string;
  getIdToken(): Promise<string>;
}

/** What the game needs from a sign-in service. Firebase in production; a fake in browser tests. */
export interface AuthBackend {
  ready(): Promise<void>;
  current(): AuthUser | null;
  onChange(cb: (u: AuthUser | null) => void): void;
  guest(): Promise<void>;
  google(): Promise<'done'>;
  email(email: string, password: string, create: boolean): Promise<void>;
  reset(email: string): Promise<void>;
  signOut(): Promise<void>;
}

function explain(e: unknown): string {
  const code = (e as { code?: string }).code ?? '';
  const messages: Record<string, string> = {
    'auth/unauthorized-domain': 'Sign-in is not enabled for this website yet.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled yet.',
    'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site, then tap the button again.',
    'auth/operation-not-supported-in-this-environment': "This app can't open the Google window. Open hunter-snake.pages.dev in your browser and sign in there.",
    'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
    'auth/cancelled-popup-request': 'The Google window was closed before signing in.',
    'auth/invalid-credential': 'That email and password do not match an account.',
    'auth/wrong-password': 'That email and password do not match an account.',
    'auth/user-not-found': 'That email and password do not match an account.',
    'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
    'auth/weak-password': 'Use a password of at least 6 characters.',
    'auth/invalid-email': 'That does not look like an email address.',
    'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
    'auth/network-request-failed': 'No connection. Playing offline.',
    'auth/account-exists-with-different-credential': 'This email already has an account with a password. Sign in with the email and password.',
  };
  return messages[code] ?? (e instanceof Error ? e.message : 'Sign-in failed.');
}

// ------------------------------------------------------------------ Firebase

function firebaseBackend(): AuthBackend {
  type M = typeof import('firebase/auth');
  let loading: Promise<{ auth: import('firebase/auth').Auth; m: M }> | null = null;
  let cb: ((u: AuthUser | null) => void) | null = null;
  let user: AuthUser | null = null;
  const wrap = (u: import('firebase/auth').User | null): AuthUser | null =>
    u ? { uid: u.uid, isAnonymous: u.isAnonymous, email: u.email, provider: u.providerData[0]?.providerId, getIdToken: () => u.getIdToken() } : null;
  const fb = () => {
    loading ??= (async () => {
      const [{ initializeApp }, m] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
      const app = initializeApp(FIREBASE_CONFIG);
      const auth = m.getAuth(app);
      auth.useDeviceLanguage();
      m.onAuthStateChanged(auth, (u) => {
        user = wrap(u);
        cb?.(user);
      });
      await auth.authStateReady();
      // coming back from a Google redirect: finish it (errors show as a message)
      await m.getRedirectResult(auth).catch((e: unknown) => {
        const code = (e as { code?: string }).code ?? '';
        if (code.includes('credential-already-in-use')) {
          const cred = m.GoogleAuthProvider.credentialFromError(e as never);
          if (cred) return m.signInWithCredential(auth, cred);
        }
        toast(explain(e), '⚠️', 'bad');
        return null;
      });
      return { auth, m };
    })().catch((e: unknown) => {
      loading = null;
      throw e;
    });
    return loading;
  };
  return {
    ready: async () => void (await fb()),
    current: () => user,
    onChange: (f) => (cb = f),
    guest: async () => {
      const { auth, m } = await fb();
      if (!auth.currentUser) await m.signInAnonymously(auth);
    },
    google: async () => {
      const { auth, m } = await fb();
      const provider = new m.GoogleAuthProvider();
      const current = auth.currentUser;
      try {
        if (current?.isAnonymous) {
          try {
            await m.linkWithPopup(current, provider);
            await current.getIdToken(true);
            user = wrap(auth.currentUser);
            cb?.(user);
            return 'done';
          } catch (e) {
            const code = (e as { code?: string }).code ?? '';
            if (!code.includes('credential-already-in-use') && !code.includes('email-already-in-use')) throw e;
            // that Google account already has a save: switch to it
            const cred = m.GoogleAuthProvider.credentialFromError(e as never);
            if (!cred) throw e;
            await m.signInWithCredential(auth, cred);
            return 'done';
          }
        }
        await m.signInWithPopup(auth, provider);
        return 'done';
      } catch (e) {
        throw e;
      }
    },
    email: async (email, password, create) => {
      const { auth, m } = await fb();
      if (create) {
        if (auth.currentUser?.isAnonymous) {
          await m.linkWithCredential(auth.currentUser, m.EmailAuthProvider.credential(email, password));
          user = wrap(auth.currentUser);
          cb?.(user);
        } else await m.createUserWithEmailAndPassword(auth, email, password);
      } else await m.signInWithEmailAndPassword(auth, email, password);
    },
    reset: async (email) => {
      const { auth, m } = await fb();
      await m.sendPasswordResetEmail(auth, email);
    },
    signOut: async () => {
      const { auth, m } = await fb();
      await m.signOut(auth);
    },
  };
}

// ------------------------------------------------------------------ wiring

declare global {
  interface Window {
    /** Browser tests install a fake sign-in service here (see tests/e2e). */
    __hsFakeAuth?: AuthBackend;
  }
}

let backend: AuthBackend | null = null;
function getBackend(): AuthBackend {
  if (!backend) {
    backend = (typeof window !== 'undefined' && window.__hsFakeAuth) || firebaseBackend();
    backend.onChange((u) => void changed(u));
  }
  return backend;
}

let lastUid: string | null = null;
setTokenSource(async () => getBackend().current()?.getIdToken() ?? null);

async function changed(u: AuthUser | null, force = false): Promise<void> {
  if (!u) {
    lastUid = null;
    setAccount({ status: 'offline' });
    return;
  }
  const status = u.isAnonymous ? 'guest' : 'signed-in';
  if (u.uid === lastUid && !force && getState().account.status === status) return;
  lastUid = u.uid;
  setAccount({ status: 'connecting' });
  try {
    let me = await api.me();
    if (!me.profile.migrated) me = await api.migrate(localProgressForMigration());
    adoptServerProgress(me);
    setAccount({ status, uid: u.uid, name: me.profile.name, email: u.email ?? undefined, provider: u.provider });
  } catch (e) {
    setAccount({ status: 'error', message: e instanceof Error ? e.message : 'Cloud save unavailable' });
  }
}

/** Start in the background: restore the session, or sign in as a guest. */
export async function startAuth(): Promise<void> {
  const fake = typeof window !== 'undefined' && !!window.__hsFakeAuth;
  if (!fake && typeof navigator !== 'undefined' && navigator.webdriver && !location.search.includes('auth=1')) return; // keep tests offline
  try {
    const b = getBackend();
    await b.ready();
    if (!b.current()) await b.guest();
  } catch (e) {
    setAccount({ status: 'error', message: explain(e) });
  }
}

/** Continue with Google. Returns true once signed in with Google. */
export async function signInGoogle(): Promise<boolean> {
  try {
    const b = getBackend();
    setSignInError(null);
    await b.google();
    const u = b.current();
    if (u) await changed(u, true);
    if (getState().account.status === 'signed-in') {
      toast('Signed in with Google. Your skins and progress are saved to your account.', '✅', 'good');
      return true;
    }
    setSignInError(getState().account.message ?? 'Signed in, but your save could not be loaded. Try again in a moment.');
    return false;
  } catch (e) {
    setSignInError(explain(e));
    return false;
  }
}

export async function signInEmail(email: string, password: string, create: boolean): Promise<boolean> {
  try {
    const b = getBackend();
    setSignInError(null);
    await b.email(email, password, create);
    const u = b.current();
    if (u) await changed(u, true);
    toast(create ? 'Account created. Your progress is saved.' : 'Signed in.', '✅', 'good');
    return true;
  } catch (e) {
    setSignInError(explain(e));
    return false;
  }
}

export async function resetPassword(email: string): Promise<void> {
  try {
    await getBackend().reset(email);
    toast('Password reset email sent.', '📧', 'good');
  } catch (e) {
    toast(explain(e), '⚠️', 'bad');
  }
}

export async function signOut(): Promise<void> {
  const b = getBackend();
  await b.signOut();
  resetLocalProgress();
  // carry on as a fresh guest
  await b.guest().catch(() => undefined);
}

export async function rename(name: string): Promise<boolean> {
  try {
    const me = await api.rename(name);
    setAccount({ ...getState().account, name: me.profile.name });
    toast('Name saved', '✅', 'good');
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : 'Could not save name', '⚠️', 'bad');
    return false;
  }
}
