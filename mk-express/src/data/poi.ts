import type { LatLng } from '../types/geo';
import { BREAKFAST_VENUES, HUBS, VOIVODESHIPS } from './network';
import type { LicenseeRecord, PoiCategoryId, PoiPoint, TrainingSpot } from '../types/maps';

export const POI_CATEGORIES: Array<{
  id: PoiCategoryId;
  label: string;
  shortLabel: string;
  accentBg: string;
  accentText: string;
  markerBg: string;
}> = [
  {
    id: 'ladowarki',
    label: 'Ładowarki MK',
    shortLabel: 'Ładowarki',
    accentBg: 'bg-emerald-600 text-white',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    markerBg: 'bg-emerald-600 text-white border-white dark:border-slate-900',
  },
  {
    id: 'muzea',
    label: 'Muzea',
    shortLabel: 'Muzea',
    accentBg: 'bg-indigo-600 text-white',
    accentText: 'text-indigo-700 dark:text-indigo-400',
    markerBg: 'bg-indigo-600 text-white border-white dark:border-slate-900',
  },
  {
    id: 'kina',
    label: 'Kina',
    shortLabel: 'Kina',
    accentBg: 'bg-purple-600 text-white',
    accentText: 'text-purple-700 dark:text-purple-400',
    markerBg: 'bg-purple-600 text-white border-white dark:border-slate-900',
  },
  {
    id: 'restauracje',
    label: 'Restauracje',
    shortLabel: 'Gastro',
    accentBg: 'bg-rose-600 text-white',
    accentText: 'text-rose-700 dark:text-rose-400',
    markerBg: 'bg-rose-600 text-white border-white dark:border-slate-900',
  },
  {
    id: 'hotele',
    label: 'Hotele',
    shortLabel: 'Hotele',
    accentBg: 'bg-sky-600 text-white',
    accentText: 'text-sky-700 dark:text-sky-400',
    markerBg: 'bg-sky-600 text-white border-white dark:border-slate-900',
  },
  {
    id: 'parkingi',
    label: 'Parkingi',
    shortLabel: 'Parkingi',
    accentBg: 'bg-slate-800 text-white',
    accentText: 'text-slate-700 dark:text-slate-300',
    markerBg: 'bg-slate-800 text-white border-white dark:border-slate-900',
  },
];

const POI_TEMPLATES: Record<
  PoiCategoryId,
  { prefix: string; subtitle: string; dLat: number; dLng: number }
> = {
  ladowarki: {
    prefix: 'Ładowarka MK 150kW',
    subtitle: 'Szybkie ładowanie DC · 4 stanowiska',
    dLat: 0.022,
    dLng: -0.028,
  },
  muzea: {
    prefix: 'Muzeum Miejskie',
    subtitle: 'Kultura i wystawy · strefa dostaw MK',
    dLat: -0.015,
    dLng: 0.024,
  },
  kina: {
    prefix: 'Kino Centrum',
    subtitle: 'Seanse i punkt odbioru Express',
    dLat: 0.014,
    dLng: 0.031,
  },
  restauracje: {
    prefix: 'Strefa Gastro',
    subtitle: 'Partnerzy śniadaniowi i lunchowi',
    dLat: -0.021,
    dLng: -0.019,
  },
  hotele: {
    prefix: 'Hotel Grand',
    subtitle: 'Dostawa śniadań do recepcji',
    dLat: 0.008,
    dLng: -0.036,
  },
  parkingi: {
    prefix: 'Parking P+R',
    subtitle: 'Strefa przesiadkowa i hub kurierów',
    dLat: -0.029,
    dLng: 0.012,
  },
};

/** 96 real-coordinate POI markers across all 16 Polish voivodeships (6 categories × 16 capitals). */
export const POI_POINTS: PoiPoint[] = VOIVODESHIPS.flatMap((voiv, vIdx) => {
  const jitter = ((vIdx % 5) - 2) * 0.0025;
  return (Object.keys(POI_TEMPLATES) as PoiCategoryId[]).map((type) => {
    const tpl = POI_TEMPLATES[type];
    return {
      id: `poi-${voiv.code.toLowerCase()}-${type}`,
      type,
      label: `${tpl.prefix} — ${voiv.capital}`,
      city: voiv.capital,
      voivodeshipId: voiv.id,
      subtitle: tpl.subtitle,
      location: {
        lat: Number((voiv.center.lat + tpl.dLat + jitter).toFixed(5)),
        lng: Number((voiv.center.lng + tpl.dLng - jitter).toFixed(5)),
      },
    };
  });
});

/** Live licensee status & development progress table mirroring the Corporate Dashboard mockup. */
export const LICENSEE_RECORDS: LicenseeRecord[] = (() => {
  const wawHub = HUBS.find((h) => h.city === 'Warszawa') ?? HUBS[0];
  const krkHub = HUBS.find((h) => h.city === 'Kraków') ?? HUBS[1];
  const gdnHub = HUBS.find((h) => h.city === 'Gdańsk') ?? HUBS[2];
  const wroHub = HUBS.find((h) => h.city === 'Wrocław') ?? HUBS[3];
  const pozHub = HUBS.find((h) => h.city === 'Poznań') ?? HUBS[4];
  const lodHub = HUBS.find((h) => h.city.includes('Łódź') || h.city.includes('Stryków')) ?? HUBS[5];
  const katHub = HUBS.find((h) => h.city === 'Katowice') ?? HUBS[6];
  const szcHub = HUBS.find((h) => h.city === 'Szczecin') ?? HUBS[7];

  const featured: Array<{
    code: string;
    name: string;
    hub: typeof wawHub;
    status: 'Aktywny' | 'W przygotowaniu';
    progress: number;
    orders: number;
    tables: number;
    trainingHub: boolean;
  }> = [
    {
      code: 'LOK-01',
      name: 'Lokal 01 (W-wa)',
      hub: wawHub,
      status: 'Aktywny',
      progress: 76,
      orders: 118,
      tables: 5,
      trainingHub: true,
    },
    {
      code: 'LOK-02',
      name: 'Lokal 02 (Gmina X)',
      hub: lodHub,
      status: 'W przygotowaniu',
      progress: 34,
      orders: 42,
      tables: 4,
      trainingHub: false,
    },
    {
      code: 'LOK-03',
      name: 'Lokal 03 (Kraków)',
      hub: krkHub,
      status: 'Aktywny',
      progress: 88,
      orders: 134,
      tables: 5,
      trainingHub: true,
    },
    {
      code: 'LOK-04',
      name: 'Lokal 04 (Gdańsk)',
      hub: gdnHub,
      status: 'Aktywny',
      progress: 81,
      orders: 96,
      tables: 5,
      trainingHub: true,
    },
    {
      code: 'LOK-05',
      name: 'Lokal 05 (Wrocław)',
      hub: wroHub,
      status: 'Aktywny',
      progress: 69,
      orders: 89,
      tables: 4,
      trainingHub: true,
    },
    {
      code: 'LOK-06',
      name: 'Lokal 06 (Poznań)',
      hub: pozHub,
      status: 'Aktywny',
      progress: 73,
      orders: 92,
      tables: 5,
      trainingHub: false,
    },
    {
      code: 'LOK-07',
      name: 'Lokal 07 (Katowice)',
      hub: katHub,
      status: 'W przygotowaniu',
      progress: 48,
      orders: 55,
      tables: 3,
      trainingHub: false,
    },
    {
      code: 'LOK-08',
      name: 'Lokal 08 (Szczecin)',
      hub: szcHub,
      status: 'Aktywny',
      progress: 64,
      orders: 78,
      tables: 4,
      trainingHub: true,
    },
  ];

  return featured.map((row, idx) => {
    const venue = BREAKFAST_VENUES.find((v) => v.hubId === row.hub.id);
    return {
      id: `lic-${idx + 1}`,
      code: row.code,
      name: row.name,
      city: row.hub.city,
      voivodeshipId: row.hub.voivodeshipId,
      status: row.status,
      progressPercent: row.progress,
      dailyOrders: row.orders,
      tablesCount: row.tables,
      trainingHub: row.trainingHub,
      venueId: venue?.id,
      hubId: row.hub.id,
      location: venue?.location ?? row.hub.location,
    };
  });
})();

export const OUTDOOR_TRAINING_FILTERS: Array<{
  id: 'all' | 'bieganie' | 'silownia' | 'stadion';
  label: string;
  query: string;
}> = [
  {
    id: 'all',
    label: 'Wszystkie',
    query: 'park do biegania trening plenerowy siłownia plenerowa',
  },
  {
    id: 'bieganie',
    label: 'Bieganie i parki',
    query: 'park trasa biegowa ścieżka do biegania bulwar',
  },
  {
    id: 'silownia',
    label: 'Siłownia plenerowa',
    query: 'siłownia plenerowa street workout kalistenika',
  },
  {
    id: 'stadion',
    label: 'Bieżnie i boiska',
    query: 'stadion lekkoatletyczny bieżnia kompleks sportowy',
  },
];

export const QUICK_DESTINATIONS: Array<{
  id: 'Trening';
  label: string;
  address: string;
  location: LatLng;
}> = [
  {
    id: 'Trening',
    label: 'Trening Plener',
    address: 'Trening Plenerowy — wyszukaj w okolicy',
    location: { lat: 52.2153, lng: 21.0352 },
  },
];

/**
 * Miejsca treningowe (Trening Plener) z danych własnych — zamiennik
 * wyszukiwania Google Places. 16 stolic województw × 3 typy miejsc,
 * współrzędne przesunięte względem centrów województw jak POI_POINTS.
 */
const TRAINING_TEMPLATES: Array<{
  id: string;
  name: string;
  categoryLabel: string;
  dLat: number;
  dLng: number;
}> = [
  { id: 'park', name: 'Park Biegowy', categoryLabel: 'Park / trasa biegowa', dLat: 0.018, dLng: 0.026 },
  { id: 'silownia', name: 'Siłownia Plenerowa', categoryLabel: 'Siłownia plenerowa', dLat: -0.012, dLng: 0.019 },
  { id: 'stadion', name: 'Stadion Lekkoatletyczny', categoryLabel: 'Stadion / bieżnia', dLat: 0.009, dLng: -0.031 },
];

export const TRAINING_SPOTS: TrainingSpot[] = VOIVODESHIPS.flatMap((voiv, vIdx) => {
  const jitter = ((vIdx % 5) - 2) * 0.002;
  return TRAINING_TEMPLATES.map((tpl) => ({
    id: `training-${voiv.code.toLowerCase()}-${tpl.id}`,
    name: `${tpl.name} — ${voiv.capital}`,
    address: `${voiv.capital}, woj. ${voiv.name.toLowerCase()}`,
    categoryLabel: tpl.categoryLabel,
    location: {
      lat: Number((voiv.center.lat + tpl.dLat + jitter).toFixed(5)),
      lng: Number((voiv.center.lng + tpl.dLng - jitter).toFixed(5)),
    },
    distanceMeters: 0,
  }));
});
