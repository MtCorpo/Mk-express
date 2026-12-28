// Konfiguracja Firebase MK Express — wartości wyłącznie ze zmiennych
// środowiskowych VITE_FIREBASE_* (patrz .env.example i FIREBASE.md).
// Bez kompletu zmiennych Firebase się nie inicjalizuje, a aplikacja działa
// w trybie gościa/demo. Żadnych kluczy w repo.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  type Auth,
  type UserCredential,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import {
  MTC_USER_PROFILE_PATH,
  mtcEnv,
  resolveMtcRole,
  type MtcRole,
  type MtcUserProfile,
} from './mtc-shared';

// Jeden projekt Firebase (AI Studio) dla całej grupy MTC — ta sama
// konfiguracja co w pozostałych aplikacjach (mtc-shared.ts).
const firebaseConfig = mtcEnv.firebase;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (!app) {
    const { firestoreDatabaseId: _databaseId, ...options } = firebaseConfig;
    app = initializeApp(options);
  }
  return app;
}

export function getFirebaseAuth(): Auth | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!auth) auth = getAuth(firebaseApp);
  return auth;
}

export function getFirebaseDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!db) {
    db = firebaseConfig.firestoreDatabaseId
      ? getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId)
      : getFirestore(firebaseApp);
  }
  return db;
}

/**
 * Profil users/{uid} z tego samego projektu Firebase; rola wyłącznie
 * z weryfikacji (resolveMtcRole). Brak profilu/błąd = rola client/guest,
 * nigdy rola uprzywilejowana z samego logowania social.
 */
export async function getUserProfile(
  uid: string,
): Promise<{ profile: MtcUserProfile | null; role: MtcRole }> {
  const firestore = getFirebaseDb();
  if (!firestore) return { profile: null, role: 'guest' };
  try {
    const snap = await getDoc(doc(firestore, MTC_USER_PROFILE_PATH(uid)));
    const profile = snap.exists()
      ? ({ uid, ...(snap.data() as Omit<MtcUserProfile, 'uid'>) } satisfies MtcUserProfile)
      : null;
    return { profile, role: profile ? resolveMtcRole(profile) : 'client' };
  } catch {
    return { profile: null, role: 'client' };
  }
}

function requireAuth(): Auth {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  return firebaseAuth;
}

export function loginWithEmail(
  email: string,
  password: string,
): Promise<UserCredential> {
  return signInWithEmailAndPassword(requireAuth(), email, password);
}

export function registerWithEmail(
  email: string,
  password: string,
): Promise<UserCredential> {
  return createUserWithEmailAndPassword(requireAuth(), email, password);
}

export function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(requireAuth(), email);
}

export type SocialProviderName =
  | 'Google'
  | 'Apple'
  | 'Facebook'
  | 'WhatsApp'
  | 'X'
  | 'Instagram';

/** Dostawcy obsługiwani przez Firebase Auth; reszta oznaczona w UI jako w budowie. */
export const FIREBASE_SOCIAL_PROVIDERS: SocialProviderName[] = [
  'Google',
  'Apple',
  'Facebook',
];

export function loginWithSocial(
  provider: SocialProviderName,
): Promise<UserCredential> {
  const firebaseAuth = requireAuth();
  switch (provider) {
    case 'Google':
      return signInWithPopup(firebaseAuth, new GoogleAuthProvider());
    case 'Facebook':
      return signInWithPopup(firebaseAuth, new FacebookAuthProvider());
    case 'Apple':
      return signInWithPopup(firebaseAuth, new OAuthProvider('apple.com'));
    default:
      return Promise.reject(new Error('PROVIDER_IN_PROGRESS'));
  }
}
