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
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as
    | string
    | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as
    | string
    | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (!app) app = initializeApp(firebaseConfig);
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
  if (!db) db = getFirestore(firebaseApp);
  return db;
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
