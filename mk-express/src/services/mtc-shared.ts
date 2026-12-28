// Wspólna konfiguracja MTC (ta sama we wszystkich aplikacjach grupy).
// Zasady: jeden projekt Firebase (AI Studio), profil users/{uid}, rola
// wyłącznie z weryfikacji; płatności wyłącznie Stripe w trybie demo
// (nieaktywne do czasu formy prawnej i konta płatniczego; wyjątek:
// DilloMem na Base44); Google Maps pod kluczem Google AI Studio jako
// sekret GitHub Actions VITE_GOOGLE_MAPS_API_KEY. Żadnych kluczy w repo
// ani w czacie — wartości tylko w .env lokalnie / sekretach Actions.
// Szczegóły: docs/WSPOLNE-FUNKCJE-MTC.md

export type MtcRole =
  | 'guest'
  | 'client'
  | 'worker'
  | 'courier'
  | 'partner'
  | 'admin';

export interface MtcUserProfile {
  uid: string;
  role?: string;
  verified?: boolean;
  verificationStatus?: string;
}

export const MTC_USER_PROFILE_PATH = (uid: string): string => `users/${uid}`;

/** Rola obowiązuje dopiero po weryfikacji; bez niej użytkownik = client. */
export function resolveMtcRole(
  profile: MtcUserProfile | null | undefined,
): MtcRole {
  if (!profile) return 'guest';
  const verified =
    profile.verified === true || profile.verificationStatus === 'verified';
  if (!verified) return 'client';
  const known: MtcRole[] = ['client', 'worker', 'courier', 'partner', 'admin'];
  return known.includes(profile.role as MtcRole)
    ? (profile.role as MtcRole)
    : 'client';
}

const env = (name: string): string | undefined => {
  const value = (import.meta.env[name] as string | undefined)?.trim();
  return value ? value : undefined;
};

export const mtcEnv = {
  firebase: {
    apiKey: env('VITE_FIREBASE_API_KEY'),
    authDomain: env('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: env('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: env('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: env('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: env('VITE_FIREBASE_APP_ID'),
    measurementId: env('VITE_FIREBASE_MEASUREMENT_ID'),
    firestoreDatabaseId: env('VITE_FIREBASE_FIRESTORE_DATABASE_ID'),
  },
  stripePublishableKey: env('VITE_STRIPE_PUBLISHABLE_KEY'),
  googleMapsApiKey: env('VITE_GOOGLE_MAPS_API_KEY'),
};

export const isFirebaseEnvConfigured = Boolean(
  mtcEnv.firebase.apiKey && mtcEnv.firebase.projectId && mtcEnv.firebase.appId,
);

/** Google Maps tylko gdy sekret Actions poda klucz; inaczej fallback OSM/Leaflet. */
export const mapsProvider: 'google' | 'osm' = mtcEnv.googleMapsApiKey
  ? 'google'
  : 'osm';

/**
 * Stripe: wyłącznie demo. Nawet z kluczem testowym (pk_test_) checkout
 * pozostaje nieaktywny na GitHub Pages (brak backendu/webhooków);
 * aktywacja wymaga formy prawnej, konta Stripe i backendu (Checkout/Connect).
 */
export const stripeDemo = {
  enabled: false as const,
  mode: 'demo' as const,
  hasTestKey: Boolean(mtcEnv.stripePublishableKey?.startsWith('pk_test_')),
  reason:
    'Stripe demo — płatności nieaktywne do czasu formy prawnej, konta Stripe i backendu Checkout/Connect.',
};

export function startStripeDemoCheckout(): { ok: false; reason: string } {
  return { ok: false, reason: stripeDemo.reason };
}
