import type { AddressPrediction, LatLng, LatLngBounds } from '../types/geo';
import type { RouteStepInfo, TravelModeOption } from '../types/maps';

/**
 * Darmowe zamienniki usług Google Maps (bez klucza API):
 * - Places Autocomplete / geokodowanie adresu -> Nominatim (OpenStreetMap)
 * - Routes API -> OSRM (publiczny serwer demonstracyjny)
 *
 * OGRANICZENIA (ważne przed produkcją):
 * - Nominatim: max 1 zapytanie/s (wymuszane kolejką poniżej), zakaz
 *   masowego geokodowania. Przy większym ruchu rozważyć Photon albo
 *   własną instancję Nominatim.
 * - Publiczny OSRM to serwer demonstracyjny bez gwarancji SLA;
 *   do produkcji postawić własny OSRM albo użyć płatnego dostawcy.
 * Oba wywołania robić tylko po akcji użytkownika + debounce.
 */

// --- Nominatim: serializacja zapytań, min. 1 s odstępu (polityka OSM) ---
let nominatimChain: Promise<unknown> = Promise.resolve();
let lastNominatimAt = 0;

function throttledNominatim<T>(run: () => Promise<T>): Promise<T> {
  const task = nominatimChain.then(async () => {
    const waitMs = Math.max(0, lastNominatimAt + 1000 - Date.now());
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastNominatimAt = Date.now();
    return run();
  });
  // Kolejka ma działać dalej także po błędzie pojedynczego zapytania.
  nominatimChain = task.catch(() => undefined);
  return task;
}

export type AddressSuggestion = AddressPrediction;

export async function searchAddress(
  query: string,
  options: { signal?: AbortSignal; viewbox?: LatLngBounds; limit?: number } = {}
): Promise<AddressSuggestion[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: String(options.limit ?? 5),
    countrycodes: 'pl',
    'accept-language': 'pl',
    addressdetails: '1',
    q: query,
  });
  if (options.viewbox) {
    const b = options.viewbox;
    // viewbox = left,top,right,bottom; bounded=0 => tylko preferencja, nie filtr
    params.set('viewbox', `${b.west},${b.north},${b.east},${b.south}`);
    params.set('bounded', '0');
  }
  const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;

  return throttledNominatim(async () => {
    const res = await fetch(url, {
      signal: options.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
    const data = (await res.json()) as Array<{
      place_id: number;
      osm_type?: string;
      osm_id?: number;
      display_name: string;
      name?: string;
      lat: string;
      lon: string;
    }>;
    return data.map((d) => {
      const parts = d.display_name.split(',').map((p) => p.trim());
      const mainText = d.name?.trim() || parts[0] || d.display_name;
      const secondaryText = parts
        .filter((p) => p && p !== mainText)
        .slice(0, 3)
        .join(', ');
      return {
        placeId: `osm:${d.osm_type ?? 'place'}:${d.osm_id ?? d.place_id}`,
        label: d.display_name,
        mainText,
        secondaryText,
        location: { lat: Number(d.lat), lng: Number(d.lon) },
      };
    });
  });
}

/** Geokodowanie pojedynczego adresu tekstowego (np. końca trasy bez współrzędnych). */
export async function geocodeAddress(query: string): Promise<LatLng | null> {
  const results = await searchAddress(query, { limit: 1 });
  return results[0]?.location ?? null;
}

// --- OSRM: trasy ---
export interface OsrmRoute {
  distanceMeters: number;
  durationMillis: number;
  line: LatLng[];
  steps: RouteStepInfo[];
  waypointLocations: LatLng[];
}

export type OsrmProfile = 'driving' | 'bike' | 'foot';

export function osrmProfileForTravelMode(mode: TravelModeOption): OsrmProfile {
  switch (mode) {
    case 'WALKING':
      return 'foot';
    case 'BICYCLING':
      return 'bike';
    case 'DRIVING':
    case 'TRANSIT': // OSRM nie ma transportu publicznego — przybliżenie trasą drogową
    default:
      return 'driving';
  }
}

interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
    location?: [number, number];
  };
}

const MANEUVER_PL: Record<string, string> = {
  depart: 'Wyrusz',
  arrive: 'Dotarcie do celu',
  turn: 'Skręć',
  'new name': 'Kontynuuj',
  continue: 'Kontynuuj prosto',
  merge: 'Włącz się do ruchu',
  'on ramp': 'Wjedź na zjazd',
  'off ramp': 'Zjedź',
  fork: 'Wybierz rozwidlenie',
  'end of road': 'Na końcu drogi skręć',
  roundabout: 'Na rondzie wybierz zjazd',
  rotary: 'Na rondzie wybierz zjazd',
  'roundabout turn': 'Na rondzie skręć',
  notification: 'Uwaga',
};

const MODIFIER_PL: Record<string, string> = {
  left: 'w lewo',
  right: 'w prawo',
  'slight left': 'lekko w lewo',
  'slight right': 'lekko w prawo',
  'sharp left': 'ostro w lewo',
  'sharp right': 'ostro w prawo',
  straight: 'prosto',
  uturn: 'zawróć',
};

function stepInstruction(step: OsrmStep): string {
  const type = step.maneuver?.type ?? 'continue';
  const base = MANEUVER_PL[type] ?? 'Kontynuuj';
  const modifier = step.maneuver?.modifier
    ? MODIFIER_PL[step.maneuver.modifier]
    : undefined;
  const name = step.name?.trim();
  const parts = [base];
  if (modifier && type !== 'depart' && type !== 'arrive') parts.push(modifier);
  if (name) parts.push(`— ${name}`);
  return parts.join(' ');
}

export interface ComputeRouteOptions {
  profile?: OsrmProfile;
  /** np. ['motorway', 'toll', 'ferry'] — publiczny OSRM może ich nie obsługiwać. */
  exclude?: string[];
  signal?: AbortSignal;
}

/**
 * Trasa przez 2+ punkty (start, przystanki, cel) z geometrią i krokami.
 * Gdy serwer odrzuci parametr `exclude`, ponawia bez niego.
 */
export async function computeRoutePoints(
  points: LatLng[],
  options: ComputeRouteOptions = {}
): Promise<OsrmRoute> {
  if (points.length < 2) throw new Error('OSRM: potrzeba co najmniej 2 punktów');
  const profile = options.profile ?? 'driving';
  const coords = points.map((p) => `${p.lng},${p.lat}`).join(';');

  const fetchRoute = async (exclude?: string[]) => {
    const params = new URLSearchParams({
      overview: 'full',
      geometries: 'geojson',
      steps: 'true',
    });
    if (exclude && exclude.length > 0) params.set('exclude', exclude.join(','));
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coords}?${params.toString()}`;
    const res = await fetch(url, { signal: options.signal });
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    return (await res.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: Array<[number, number]> };
        legs?: Array<{ steps?: OsrmStep[] }>;
      }>;
      waypoints?: Array<{ location: [number, number] }>;
    };
  };

  let data;
  try {
    data = await fetchRoute(options.exclude);
    if (!data.routes?.[0] && options.exclude?.length) {
      data = await fetchRoute(undefined);
    }
  } catch (err) {
    if (!options.exclude?.length) throw err;
    data = await fetchRoute(undefined);
  }

  const route = data.routes?.[0];
  if (!route) throw new Error('OSRM: brak trasy');

  const steps: RouteStepInfo[] = [];
  (route.legs ?? []).forEach((leg, legIdx) => {
    (leg.steps ?? []).forEach((step, stepIdx) => {
      const loc = step.maneuver?.location;
      steps.push({
        id: `${legIdx}-${stepIdx}`,
        instruction: stepInstruction(step),
        maneuver: (step.maneuver?.type ?? 'continue').toUpperCase().replace(/ /g, '_'),
        distanceMeters: step.distance ?? 0,
        durationMillis: (step.duration ?? 0) * 1000,
        startLocation: loc ? { lat: loc[1], lng: loc[0] } : undefined,
      });
    });
  });

  return {
    distanceMeters: route.distance,
    durationMillis: route.duration * 1000,
    line: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
    steps,
    waypointLocations: (data.waypoints ?? []).map((w) => ({
      lat: w.location[1],
      lng: w.location[0],
    })),
  };
}

export async function computeRoute(
  origin: LatLng,
  destination: LatLng,
  profile: OsrmProfile = 'driving'
): Promise<OsrmRoute> {
  return computeRoutePoints([origin, destination], { profile });
}
