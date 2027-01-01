/**
 * Accounts with Firebase Authentication: everyone starts as a guest (anonymous sign-in), and can keep
 * their progress across devices by linking Google or an email and password. The Firebase SDK loads in
 * the background after the game has started. If sign-in is unavailable, the game keeps working offline.
 */
import type { Auth, User } from 'firebase/auth';
import { api, setTokenSource } from './api.ts';
import { adoptServerProgress, getState, localProgressForMigration, resetLocalProgress, setAccount, toast } from './store.ts';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBliFfBxydbDb3HfFmfdormcGS4AkUVgFM',
  authDomain: 'atlas-6680b.firebaseapp.com',
  projectId: 'atlas-6680b',
  appId: '1:322999308580:web:c2d72912cdee21728063b1',
};

type AuthModule = typeof import('firebase/auth');
let loading: Promise<{ auth: Auth; m: AuthModule }> | null = null;
let current: User | null = null;
let lastUid: string | null = null;

function firebase(): Promise<{ auth: Auth; m: AuthModule }> {
  loading ??= (async () => {
    const [{ initializeApp }, m] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
    const app = initializeApp(FIREBASE_CONFIG);
    const auth = m.getAuth(app);
    auth.useDeviceLanguage();
    m.onAuthStateChanged(auth, (u) => void changed(u));
    await auth.authStateReady();
    return { auth, m };
  })().catch((e: unknown) => {
    loading = null;
    throw e;
  });
  return loading;
}

setTokenSource(async () => (current ? current.getIdToken() : null));

async function changed(u: User | null): Promise<void> {
  current = u;
  if (!u) {
    lastUid = null;
    setAccount({ status: 'offline' });
    return;
  }
  if (u.uid === lastUid && getState().account.status !== 'connecting') return;
  lastUid = u.uid;
  setAccount({ status: 'connecting' });
  try {
    let me = await api.me();
    if (!me.profile.migrated) me = await api.migrate(localProgressForMigration());
    adoptServerProgress(me);
    const provider = u.providerData[0]?.providerId;
    setAccount({
      status: u.isAnonymous ? 'guest' : 'signed-in',
      uid: u.uid,
      name: me.profile.name,
      email: u.email ?? undefined,
      provider,
    });
  } catch (e) {
    setAccount({ status: 'error', message: e instanceof Error ? e.message : 'Cloud save unavailable' });
  }
}

/** Start in the background: restore the session, or sign in as a guest. */
export async function startAuth(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.webdriver && !location.search.includes('auth=1')) return; // keep tests offline
  try {
    const { auth, m } = await firebase();
    if (!auth.currentUser) await m.signInAnonymously(auth);
  } catch (e) {
    setAccount({ status: 'error', message: explain(e) });
  }
}

function explain(e: unknown): string {
  const code = (e as { code?: string }).code ?? '';
  if (code.includes('unauthorized-domain')) return 'This domain is not yet allowed for sign-in.';
  if (code.includes('operation-not-allowed')) return 'This sign-in method is not enabled yet.';
  if (code.includes('popup-closed')) return 'Sign-in was cancelled.';
  if (code.includes('wrong-password') || code.includes('invalid-credential')) return 'Wrong email or password.';
  if (code.includes('email-already-in-use')) return 'That email already has an account. Sign in instead.';
  if (code.includes('weak-password')) return 'Use a password of at least 6 characters.';
  if (code.includes('invalid-email')) return 'That email address looks wrong.';
  if (code.includes('network')) return 'No connection. Playing offline.';
  return e instanceof Error ? e.message : 'Sign-in failed.';
}

export async function signInGoogle(): Promise<void> {
  try {
    const { auth, m } = await firebase();
    const provider = new m.GoogleAuthProvider();
    if (auth.currentUser?.isAnonymous) {
      try {
        await m.linkWithPopup(auth.currentUser, provider);
        lastUid = null;
        await changed(auth.currentUser);
        toast('Google account linked. Your progress is safe!', '✅', 'good');
        return;
      } catch (e) {
        if (!String((e as { code?: string }).code).includes('credential-already-in-use')) throw e;
        // that Google account already has a save: switch to it
        const cred = m.GoogleAuthProvider.credentialFromError(e as never);
        if (cred) {
          await m.signInWithCredential(auth, cred);
          toast('Signed in. Loaded your saved progress.', '✅', 'good');
          return;
        }
      }
    }
    await m.signInWithPopup(auth, provider);
  } catch (e) {
    toast(explain(e), '⚠️', 'bad');
  }
}

export async function signInEmail(email: string, password: string, create: boolean): Promise<boolean> {
  try {
    const { auth, m } = await firebase();
    if (create) {
      const cred = m.EmailAuthProvider.credential(email, password);
      if (auth.currentUser?.isAnonymous) {
        await m.linkWithCredential(auth.currentUser, cred);
        lastUid = null;
        await changed(auth.currentUser);
      } else await m.createUserWithEmailAndPassword(auth, email, password);
      toast('Account created. Your progress is saved.', '✅', 'good');
    } else {
      await m.signInWithEmailAndPassword(auth, email, password);
      toast('Signed in.', '✅', 'good');
    }
    return true;
  } catch (e) {
    toast(explain(e), '⚠️', 'bad');
    return false;
  }
}

export async function resetPassword(email: string): Promise<void> {
  try {
    const { auth, m } = await firebase();
    await m.sendPasswordResetEmail(auth, email);
    toast('Password reset email sent.', '📧', 'good');
  } catch (e) {
    toast(explain(e), '⚠️', 'bad');
  }
}

export async function signOut(): Promise<void> {
  const { auth, m } = await firebase();
  await m.signOut(auth);
  resetLocalProgress();
  // continue as a fresh guest
  await m.signInAnonymously(auth).catch(() => undefined);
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
