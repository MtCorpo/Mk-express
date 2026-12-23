import type { CartItem, ExpressOrder, WaterSubscription } from '../types/maps';

export const THEME_STORAGE_KEY = 'karto_theme_v1';
export const CART_STORAGE_KEY = 'karto_cart_v1';
export const SUBS_STORAGE_KEY = 'karto_water_subs_v1';
export const ORDERS_STORAGE_KEY = 'karto_orders_v1';

/** Haversine distance between two coordinates in meters. */
export function haversineDistanceMeters(
  a: google.maps.LatLngLiteral,
  b: google.maps.LatLngLiteral
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  if (meters < 10000) return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
  return `${Math.round(meters / 1000)} km`;
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} godz.`;
  return `${hours} godz. ${minutes} min`;
}

export function formatEta(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '—';
  const arrival = new Date(Date.now() + durationMs);
  return arrival.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPln(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} zł`;
}

export function formatCoords(pos: google.maps.LatLngLiteral, precision = 4): string {
  const latDir = pos.lat >= 0 ? 'N' : 'S';
  const lngDir = pos.lng >= 0 ? 'E' : 'W';
  return `${Math.abs(pos.lat).toFixed(precision)}° ${latDir}, ${Math.abs(pos.lng).toFixed(precision)}° ${lngDir}`;
}

export function toLatLngLiteral(
  pt: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): google.maps.LatLngLiteral | null {
  if (!pt) return null;
  const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
  const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

export function toBoundsLiteral(
  bounds: google.maps.LatLngBounds | google.maps.LatLngBoundsLiteral | null | undefined
): google.maps.LatLngBoundsLiteral | undefined {
  if (!bounds) return undefined;
  if ('toJSON' in bounds && typeof bounds.toJSON === 'function') {
    return bounds.toJSON();
  }
  if ('north' in bounds && 'south' in bounds && 'east' in bounds && 'west' in bounds) {
    return bounds;
  }
  return undefined;
}

/**
 * Tier 2 Google Maps Platform quota check.
 * Dispatches 'gmp-quota-exceeded' strictly for genuine quota/rate-limit errors, never empty results.
 */
export function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object'
        ? JSON.stringify(err)
        : String(err);

  const upper = text.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('QUOTA') ||
    /\b429\b/.test(upper)
  );
}

export function notifyIfQuotaError(err: unknown): boolean {
  if (isQuotaError(err)) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCart(): CartItem[] {
  const data = loadJson<CartItem[]>(CART_STORAGE_KEY, []);
  return Array.isArray(data) ? data : [];
}

export function loadSubscriptions(): WaterSubscription[] {
  const data = loadJson<WaterSubscription[]>(SUBS_STORAGE_KEY, []);
  return Array.isArray(data) ? data : [];
}

export function loadOrders(): ExpressOrder[] {
  const data = loadJson<ExpressOrder[]>(ORDERS_STORAGE_KEY, []);
  return Array.isArray(data) ? data : [];
}
