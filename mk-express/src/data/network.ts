import type { LatLng } from '../types/geo';
import type {
  BreakfastVenue,
  CourierStatus,
  CourierUnit,
  CourierVehicle,
  DeliveryCoverageResult,
  HubLocation,
  Voivodeship,
} from '../types/maps';
import { haversineDistanceMeters } from '../utils/geo';

export const POLAND_CENTER: LatLng = {
  lat: 52.0693,
  lng: 19.4803,
};

export const POLAND_ZOOM = 6;

export const VOIVODESHIPS: Voivodeship[] = [
  { id: 'maz', code: 'MAZ', name: 'Mazowieckie', capital: 'Warszawa', center: { lat: 52.23, lng: 21.01 }, zoom: 9 },
  { id: 'mal', code: 'MAŁ', name: 'Małopolskie', capital: 'Kraków', center: { lat: 49.95, lng: 20.15 }, zoom: 9 },
  { id: 'dsl', code: 'DŚL', name: 'Dolnośląskie', capital: 'Wrocław', center: { lat: 51.08, lng: 16.55 }, zoom: 9 },
  { id: 'slk', code: 'ŚLK', name: 'Śląskie', capital: 'Katowice', center: { lat: 50.32, lng: 19.02 }, zoom: 9 },
  { id: 'wlp', code: 'WLP', name: 'Wielkopolskie', capital: 'Poznań', center: { lat: 52.26, lng: 17.52 }, zoom: 9 },
  { id: 'pom', code: 'POM', name: 'Pomorskie', capital: 'Gdańsk', center: { lat: 54.38, lng: 18.08 }, zoom: 9 },
  { id: 'ldz', code: 'ŁDZ', name: 'Łódzkie', capital: 'Łódź', center: { lat: 51.72, lng: 19.55 }, zoom: 9 },
  { id: 'zpm', code: 'ZPM', name: 'Zachodniopomorskie', capital: 'Szczecin', center: { lat: 53.78, lng: 15.25 }, zoom: 9 },
  { id: 'kpm', code: 'KPM', name: 'Kujawsko-Pomorskie', capital: 'Bydgoszcz', center: { lat: 53.02, lng: 18.48 }, zoom: 9 },
  { id: 'lub', code: 'LUB', name: 'Lubelskie', capital: 'Lublin', center: { lat: 51.25, lng: 22.92 }, zoom: 9 },
  { id: 'pdk', code: 'PDK', name: 'Podkarpackie', capital: 'Rzeszów', center: { lat: 49.95, lng: 22.15 }, zoom: 9 },
  { id: 'pdl', code: 'PDL', name: 'Podlaskie', capital: 'Białystok', center: { lat: 53.48, lng: 22.88 }, zoom: 9 },
  { id: 'wma', code: 'WMA', name: 'Warmińsko-Mazurskie', capital: 'Olsztyn', center: { lat: 53.85, lng: 20.85 }, zoom: 9 },
  { id: 'swk', code: 'ŚWK', name: 'Świętokrzyskie', capital: 'Kielce', center: { lat: 50.85, lng: 21.15 }, zoom: 9 },
  { id: 'opo', code: 'OPO', name: 'Opolskie', capital: 'Opole', center: { lat: 50.56, lng: 17.85 }, zoom: 10 },
  { id: 'lbs', code: 'LBS', name: 'Lubuskie', capital: 'Zielona Góra', center: { lat: 52.16, lng: 15.32 }, zoom: 9 },
];

interface RawHubSeed {
  voivodeshipId: string;
  city: string;
  zoneLabel: string;
  lat: number;
  lng: number;
  tier?: 'central' | 'regional';
  districts: [string, string, string];
}

/**
 * 16 województw × 3 huby regionalne = 48 hubów + 2 centralne huby krajowe (Warszawa Hub Krajowy, Stryków/Łódź Hub Krajowy)
 * Łącznie dokładnie: 50 hubów logistycznych oraz 50 × 3 = 150 lokali śniadaniowych w całej Polsce.
 */
const HUB_SEEDS: RawHubSeed[] = [
  // 1. Mazowieckie (3 regionalne + 1 centralny krajowy = 4)
  { voivodeshipId: 'maz', city: 'Warszawa', zoneLabel: 'Śródmieście / Wola', lat: 52.2319, lng: 21.0067, tier: 'central', districts: ['Śródmieście Północ', 'Rondo Daszyńskiego', 'Powiśle'] },
  { voivodeshipId: 'maz', city: 'Warszawa', zoneLabel: 'Mokotów / Wilanów', lat: 52.1825, lng: 21.0258, districts: ['Służewiec Biurowy', 'Stary Mokotów', 'Miasteczko Wilanów'] },
  { voivodeshipId: 'maz', city: 'Radom', zoneLabel: 'Centrum / Południe', lat: 51.4027, lng: 21.1471, districts: ['Śródmieście Radom', 'Ustronie', 'Gołębiów'] },
  { voivodeshipId: 'maz', city: 'Płock', zoneLabel: 'Stare Miasto / Podolszyce', lat: 52.5463, lng: 19.7065, districts: ['Tumska', 'Podolszyce Północ', 'Skarpa'] },

  // 2. Małopolskie (3)
  { voivodeshipId: 'mal', city: 'Kraków', zoneLabel: 'Stare Miasto / Zabłocie', lat: 50.0619, lng: 19.9368, districts: ['Kazimierz', 'Zabłocie', 'Rondo Mogilskie'] },
  { voivodeshipId: 'mal', city: 'Tarnów', zoneLabel: 'Śródmieście / Mościce', lat: 50.0121, lng: 20.9858, districts: ['Rynek Tarnów', 'Mościce', 'Falklandy'] },
  { voivodeshipId: 'mal', city: 'Nowy Sącz', zoneLabel: 'Centrum / Millenium', lat: 49.625, lng: 20.6914, districts: ['Rynek Sądecki', 'Millenium', 'Biegonice'] },

  // 3. Dolnośląskie (3)
  { voivodeshipId: 'dsl', city: 'Wrocław', zoneLabel: 'Centrum / Krzyki', lat: 51.1079, lng: 17.0385, districts: ['Stare Miasto', 'Nadodrze', 'Krzyki Południe'] },
  { voivodeshipId: 'dsl', city: 'Legnica', zoneLabel: 'Centrum / Piekary', lat: 51.207, lng: 16.1553, districts: ['Rynek Legnica', 'Tarninów', 'Piekary'] },
  { voivodeshipId: 'dsl', city: 'Wałbrzych', zoneLabel: 'Śródmieście / Szczawno', lat: 50.7714, lng: 16.2843, districts: ['Śródmieście', 'Piaskowa Góra', 'Podzamcze'] },

  // 4. Śląskie (3)
  { voivodeshipId: 'slk', city: 'Katowice', zoneLabel: 'Śródmieście / Strefa Kultury', lat: 50.2649, lng: 19.0238, districts: ['Strefa Kultury', 'Brynów', 'Ligota'] },
  { voivodeshipId: 'slk', city: 'Częstochowa', zoneLabel: 'Aleje / Tysiąclecie', lat: 50.8118, lng: 19.1203, districts: ['Aleja NMP', 'Tysiąclecie', 'Północ'] },
  { voivodeshipId: 'slk', city: 'Bielsko-Biała', zoneLabel: 'Centrum / Cygański Las', lat: 49.8224, lng: 19.0448, districts: ['Stare Bielsko', 'Złote Łany', 'Mikuszowice'] },

  // 5. Wielkopolskie (3)
  { voivodeshipId: 'wlp', city: 'Poznań', zoneLabel: 'Jeżyce / Grunwald', lat: 52.4064, lng: 16.9252, districts: ['Jeżyce', 'Stary Rynek', 'Wilda'] },
  { voivodeshipId: 'wlp', city: 'Kalisz', zoneLabel: 'Śródmieście / Dobrzec', lat: 51.7611, lng: 18.091, districts: ['Główny Rynek', 'Dobrzec', 'Asnyka'] },
  { voivodeshipId: 'wlp', city: 'Konin', zoneLabel: 'Nowy Konin / Starówka', lat: 52.223, lng: 18.2512, districts: ['Zatorze', 'Starówka', 'Chorzeń'] },

  // 6. Pomorskie (3)
  { voivodeshipId: 'pom', city: 'Gdańsk', zoneLabel: 'Wrzeszcz / Oliwa', lat: 54.3721, lng: 18.6124, districts: ['Oliwa Biznes', 'Wrzeszcz Górny', 'Śródmieście'] },
  { voivodeshipId: 'pom', city: 'Gdynia', zoneLabel: 'Śródmieście / Orłowo', lat: 54.5189, lng: 18.5305, districts: ['Skwer Kościuszki', 'Orłowo', 'Redłowo'] },
  { voivodeshipId: 'pom', city: 'Słupsk', zoneLabel: 'Centrum / Zatorze', lat: 54.4641, lng: 17.0285, districts: ['Stary Rynek', 'Zatorze', 'Niepodległości'] },

  // 7. Łódzkie (3 regionalne + 1 centralny krajowy Stryków = 4)
  { voivodeshipId: 'ldz', city: 'Łódź', zoneLabel: 'Piotrkowska / Nowe Centrum', lat: 51.7592, lng: 19.456, districts: ['Nowe Centrum', 'Manufaktura', 'Widzew'] },
  { voivodeshipId: 'ldz', city: 'Stryków', zoneLabel: 'Hub Centralny Polska (A1/A2)', lat: 51.8997, lng: 19.6054, tier: 'central', districts: ['Strefa Północ', 'Stryków Rynek', 'Brzeziny Trasa'] },
  { voivodeshipId: 'ldz', city: 'Piotrków Tryb.', zoneLabel: 'Centrum / Słowackiego', lat: 51.4052, lng: 19.703, districts: ['Stare Miasto', 'Wierzeje', 'Centrum Zachód'] },
  { voivodeshipId: 'ldz', city: 'Skierniewice', zoneLabel: 'Centrum / Widok', lat: 51.9548, lng: 20.1584, districts: ['Rynek', 'Osiedle Widok', 'Rawka'] },

  // 8. Zachodniopomorskie (3)
  { voivodeshipId: 'zpm', city: 'Szczecin', zoneLabel: 'Śródmieście / Pogodno', lat: 53.4285, lng: 14.5528, districts: ['Wały Chrobrego', 'Pogodno', 'Niebuszewo'] },
  { voivodeshipId: 'zpm', city: 'Koszalin', zoneLabel: 'Centrum / Rokosowo', lat: 54.1943, lng: 16.1715, districts: ['Śródmieście', 'Rokosowo', 'Północ'] },
  { voivodeshipId: 'zpm', city: 'Świnoujście', zoneLabel: 'Promenada / Port', lat: 53.9105, lng: 14.2471, districts: ['Dzielnica Nadmorska', 'Centrum', 'Posejdon'] },

  // 9. Kujawsko-Pomorskie (3)
  { voivodeshipId: 'kpm', city: 'Bydgoszcz', zoneLabel: 'Śródmieście / Fordon', lat: 53.1235, lng: 18.0084, districts: ['Wyspa Młyńska', 'Bartodzieje', 'Fordon'] },
  { voivodeshipId: 'kpm', city: 'Toruń', zoneLabel: 'Starówka / Bydgoskie', lat: 53.0138, lng: 18.5984, districts: ['Stare Miasto', 'Bydgoskie Przedmieście', 'Rubinkowo'] },
  { voivodeshipId: 'kpm', city: 'Włocławek', zoneLabel: 'Centrum / Południe', lat: 52.6483, lng: 19.0677, districts: ['Śródmieście', 'Południe', 'Zazamcze'] },

  // 10. Lubelskie (3)
  { voivodeshipId: 'lub', city: 'Lublin', zoneLabel: 'Śródmieście / Czechów', lat: 51.2465, lng: 22.5684, districts: ['Krakowskie Przedmieście', 'Czechów', 'Czuby'] },
  { voivodeshipId: 'lub', city: 'Zamość', zoneLabel: 'Stare Miasto / Planty', lat: 50.7231, lng: 23.252, districts: ['Rynek Wielki', 'Planty', 'Nowe Miasto'] },
  { voivodeshipId: 'lub', city: 'Biała Podlaska', zoneLabel: 'Centrum / Kopernika', lat: 52.0324, lng: 23.1165, districts: ['Plac Wolności', 'Osiedle Młodych', 'Za Torami'] },

  // 11. Podkarpackie (3)
  { voivodeshipId: 'pdk', city: 'Rzeszów', zoneLabel: 'Śródmieście / Nowe Miasto', lat: 50.0412, lng: 21.9991, districts: ['Rynek Rzeszów', 'Nowe Miasto', 'Drabinianka'] },
  { voivodeshipId: 'pdk', city: 'Przemyśl', zoneLabel: 'Stare Miasto / Zasanie', lat: 49.7839, lng: 22.7678, districts: ['Rynek', 'Zasanie', 'Kmiecie'] },
  { voivodeshipId: 'pdk', city: 'Krosno', zoneLabel: 'Centrum / Guzikówka', lat: 49.6887, lng: 21.7706, districts: ['Stare Miasto', 'Guzikówka', 'Turaszówka'] },

  // 12. Podlaskie (3)
  { voivodeshipId: 'pdl', city: 'Białystok', zoneLabel: 'Centrum / Bojary', lat: 53.1325, lng: 23.1688, districts: ['Rynek Kościuszki', 'Bojary', 'Nowe Miasto'] },
  { voivodeshipId: 'pdl', city: 'Suwałki', zoneLabel: 'Centrum / Północ', lat: 54.1115, lng: 22.9308, districts: ['Chłodna', 'Osiedle Północ', 'Hańcza'] },
  { voivodeshipId: 'pdl', city: 'Łomża', zoneLabel: 'Stare Miasto / Południe', lat: 53.1781, lng: 22.059, districts: ['Stary Rynek', 'Południe', 'Łomżyca'] },

  // 13. Warmińsko-Mazurskie (3)
  { voivodeshipId: 'wma', city: 'Olsztyn', zoneLabel: 'Śródmieście / Jaroty', lat: 53.7784, lng: 20.4801, districts: ['Stare Miasto', 'Kortowo', 'Jaroty'] },
  { voivodeshipId: 'wma', city: 'Elbląg', zoneLabel: 'Starówka / Zawada', lat: 54.1561, lng: 19.4045, districts: ['Stare Miasto', 'Zawada', 'Zatorze'] },
  { voivodeshipId: 'wma', city: 'Ełk', zoneLabel: 'Centrum / Jeziorna', lat: 53.8281, lng: 22.3647, districts: ['Promenada', 'Jeziorna', 'Północ II'] },

  // 14. Świętokrzyskie (3)
  { voivodeshipId: 'swk', city: 'Kielce', zoneLabel: 'Sienkiewicza / KSM', lat: 50.8661, lng: 20.6286, districts: ['Sienkiewicza', 'KSM', 'Ślichowice'] },
  { voivodeshipId: 'swk', city: 'Ostrowiec Św.', zoneLabel: 'Centrum / Ogrody', lat: 50.9294, lng: 21.3853, districts: ['Rynek', 'Ogrody', 'Słoneczne'] },
  { voivodeshipId: 'swk', city: 'Sandomierz', zoneLabel: 'Starówka / Opatowska', lat: 50.6822, lng: 21.749, districts: ['Stare Miasto', 'Opatowska', 'Nadbrzezie'] },

  // 15. Opolskie (3)
  { voivodeshipId: 'opo', city: 'Opole', zoneLabel: 'Śródmieście / Zaodrze', lat: 50.6751, lng: 17.9213, districts: ['Rynek Opole', 'Zaodrze', 'Malinka'] },
  { voivodeshipId: 'opo', city: 'Kędzierzyn-Koźle', zoneLabel: 'Śródmieście / Koźle', lat: 50.3498, lng: 18.2261, districts: ['Śródmieście', 'Koźle Rynek', 'Pogorzelec'] },
  { voivodeshipId: 'opo', city: 'Nysa', zoneLabel: 'Centrum / Podzamcze', lat: 50.4738, lng: 17.3344, districts: ['Rynek Nysa', 'Podzamcze', 'Radoszyn'] },

  // 16. Lubuskie (3)
  { voivodeshipId: 'lbs', city: 'Zielona Góra', zoneLabel: 'Deptak / Zacisze', lat: 51.9356, lng: 15.5062, districts: ['Deptak Centrum', 'Zacisze', 'Pomorskie'] },
  { voivodeshipId: 'lbs', city: 'Gorzów Wlkp.', zoneLabel: 'Śródmieście / Górczyn', lat: 52.7325, lng: 15.2369, districts: ['Bulwar', 'Górczyn', 'Staszica'] },
  { voivodeshipId: 'lbs', city: 'Żary', zoneLabel: 'Centrum / Zatorze', lat: 51.642, lng: 15.1373, districts: ['Rynek Żary', 'Zatorze', 'Kunice'] },
];

const VENUE_OFFSETS: Array<{ dLat: number; dLng: number }> = [
  { dLat: 0.017, dLng: -0.024 },
  { dLat: -0.015, dLng: 0.027 },
  { dLat: 0.022, dLng: 0.019 },
];

const VENUE_SPECIALTIES = [
  'Kawa specialty i bułki białkowe',
  'Pakiety biurowe i matcha',
  'Wypiek rzemieślniczy i soki cold-press',
  'Śniadania fit i napary ziołowe',
  'Espresso bar i punkt odbioru wody',
  'Bułki na zakwasie i produkty lokalne',
];

const COURIER_FIRST_NAMES = [
  'Marek', 'Anna', 'Kamil', 'Zuzanna', 'Piotr', 'Karolina', 'Tomasz', 'Julia',
  'Michał', 'Natalia', 'Jakub', 'Marta', 'Paweł', 'Aleksandra', 'Łukasz', 'Wiktoria',
  'Mateusz', 'Paulina', 'Dawid', 'Katarzyna', 'Adam', 'Dominika', 'Bartosz', 'Weronika',
  'Krzysztof', 'Magdalena', 'Patryk', 'Agnieszka', 'Rafał', 'Monika', 'Szymon', 'Ewa',
];

const COURIER_VEHICLES: CourierVehicle[] = [
  'Rower elektryczny',
  'Skuter',
  'Auto chłodnia',
  'Cargo e-bike',
];

const COURIER_STATUSES: CourierStatus[] = [
  'Dostępny',
  'Dostępny',
  'W dostawie',
  'Odbiór w hubie',
];

const POLISH_STREETS = [
  'ul. Marszałkowska',
  'ul. Piłsudskiego',
  'ul. Kościuszki',
  'ul. Mickiewicza',
  'al. Niepodległości',
  'ul. Królewska',
  'ul. Świętokrzyska',
  'ul. Jagiellońska',
  'ul. Grunwaldzka',
  'ul. Słowackiego',
  'ul. Kopernika',
  'ul. Słoneczna',
  'ul. Parkowa',
  'ul. Lipowa',
  'al. Jana Pawła II',
  'ul. Szkolna',
  'ul. Spółdzielcza',
  'ul. Przemysłowa',
  'ul. Warszawska',
  'ul. Ogrodowa',
  'ul. Kolejowa',
  'ul. Kwiatowa',
  'ul. Brzozowa',
  'ul. Zamkowa',
];

const VOIV_POSTAL_PREFIX: Record<string, string> = {
  maz: '00',
  mal: '30',
  dsl: '50',
  slk: '40',
  wlp: '60',
  pom: '80',
  ldz: '90',
  zpm: '70',
  kpm: '85',
  lub: '20',
  pdk: '35',
  pdl: '15',
  wma: '10',
  swk: '25',
  opo: '45',
  lbs: '65',
};

const voivodeshipById: Record<string, Voivodeship> = {};
VOIVODESHIPS.forEach((v) => {
  voivodeshipById[v.id] = v;
});

const voivHubCounter: Record<string, number> = {};

export const HUBS: HubLocation[] = HUB_SEEDS.map((seed, index) => {
  const voiv = voivodeshipById[seed.voivodeshipId];
  const localIdx = (voivHubCounter[seed.voivodeshipId] ?? 0) + 1;
  voivHubCounter[seed.voivodeshipId] = localIdx;
  const isCentral = seed.tier === 'central';
  const code = `HUB-${voiv.code}-${String(localIdx).padStart(2, '0')}`;
  const street = POLISH_STREETS[(index * 3 + 5) % POLISH_STREETS.length];
  const buildingNum = 12 + ((index * 17) % 110);
  const prefix = VOIV_POSTAL_PREFIX[seed.voivodeshipId] ?? '00';
  const postalSuffix = String(100 + ((index * 37) % 850)).padStart(3, '0');

  return {
    id: `hub-${String(index + 1).padStart(2, '0')}`,
    code,
    name: isCentral
      ? `Hub Krajowy — ${seed.city}`
      : `Hub ${seed.city} ${localIdx > 1 && seed.city === 'Warszawa' ? 'Południe' : ''}`.trim(),
    voivodeshipId: seed.voivodeshipId,
    voivodeshipName: voiv.name,
    city: seed.city,
    zoneLabel: seed.zoneLabel,
    address: `${street} ${buildingNum}`,
    postalCode: `${prefix}-${postalSuffix}`,
    tier: isCentral ? 'central' : 'regional',
    location: { lat: seed.lat, lng: seed.lng },
    deliveryRadiusMeters: isCentral ? 11000 : 7500,
    waterStockCrates: isCentral ? 420 : 120 + ((index * 19) % 140),
    dailyCapacity: isCentral ? 1600 : 480 + ((index * 37) % 360),
    hours: isCentral ? '05:00–22:00' : '05:30–20:00',
    weekendHours: isCentral ? '06:00–21:00' : '07:00–18:00',
    coldChain: true,
    expressEtaRange: isCentral ? '15–25 min' : '18–30 min',
    venueCount: 3,
    activeCouriers: 0, // populated right after generating couriers
  };
});

export const BREAKFAST_VENUES: BreakfastVenue[] = HUBS.flatMap((hub, hubIndex) => {
  const seed = HUB_SEEDS[hubIndex];
  return seed.districts.map((district, offsetIdx) => {
    const globalNum = hubIndex * 3 + offsetIdx + 1;
    const off = VENUE_OFFSETS[offsetIdx];
    // Deterministic slight angle variance so adjacent hubs look natural
    const jitterLat = (((hubIndex * 7 + offsetIdx * 13) % 9) - 4) * 0.0018;
    const jitterLng = (((hubIndex * 11 + offsetIdx * 5) % 9) - 4) * 0.0024;
    const isOpen = (globalNum % 19) !== 0; // ~95% open during service
    const street = POLISH_STREETS[(globalNum * 5 + offsetIdx) % POLISH_STREETS.length];
    const streetNum = 4 + ((globalNum * 13) % 138);
    const unitSuffix = globalNum % 5 === 0 ? ' lok. 2' : '';
    const prefix = VOIV_POSTAL_PREFIX[hub.voivodeshipId] ?? '00';
    const postalSuffix = String(110 + ((globalNum * 29) % 860)).padStart(3, '0');
    const weekdayHours =
      offsetIdx === 0 ? '06:00–20:00' : offsetIdx === 1 ? '06:30–21:00' : '07:00–19:30';
    const weekendHours =
      offsetIdx === 0 ? '07:00–19:00' : offsetIdx === 1 ? '07:30–20:00' : '08:00–18:00';

    return {
      id: `lok-${String(globalNum).padStart(3, '0')}`,
      code: `LOK-${String(globalNum).padStart(3, '0')}`,
      name: `MK Express — ${seed.city} ${district}`,
      hubId: hub.id,
      hubCode: hub.code,
      voivodeshipId: hub.voivodeshipId,
      voivodeshipName: hub.voivodeshipName,
      city: seed.city,
      district,
      address: `${street} ${streetNum}${unitSuffix}`,
      postalCode: `${prefix}-${postalSuffix}`,
      location: {
        lat: Number((hub.location.lat + off.dLat + jitterLat).toFixed(5)),
        lng: Number((hub.location.lng + off.dLng + jitterLng).toFixed(5)),
      },
      deliveryRadiusMeters: 3600 + ((globalNum % 4) * 550),
      hours: weekdayHours,
      weekendHours,
      isOpen,
      prepMinutes: 6 + (globalNum % 6),
      expressEtaMinutes: 14 + (globalNum % 11),
      pickupReady: true,
      waterHandover: true,
      specialty: VENUE_SPECIALTIES[globalNum % VENUE_SPECIALTIES.length],
    };
  });
});

// 64 couriers across Poland (4 per voivodeship, distributed across its hubs)
export const INITIAL_COURIERS: CourierUnit[] = VOIVODESHIPS.flatMap((voiv, vIdx) => {
  const voivHubs = HUBS.filter((h) => h.voivodeshipId === voiv.id);
  return Array.from({ length: 4 }).map((_, cIdx) => {
    const globalIdx = vIdx * 4 + cIdx;
    const assignedHub = voivHubs[cIdx % voivHubs.length];
    const angleRad = ((cIdx * 90 + vIdx * 23) * Math.PI) / 180;
    const distDegLat = 0.018 + (cIdx % 2) * 0.012;
    const distDegLng = 0.026 + (cIdx % 2) * 0.016;
    const baseLocation = {
      lat: Number((assignedHub.location.lat + Math.sin(angleRad) * distDegLat).toFixed(5)),
      lng: Number((assignedHub.location.lng + Math.cos(angleRad) * distDegLng).toFixed(5)),
    };
    const vehicle = COURIER_VEHICLES[(globalIdx + cIdx) % COURIER_VEHICLES.length];
    const status = COURIER_STATUSES[(globalIdx + vIdx) % COURIER_STATUSES.length];
    const firstName = COURIER_FIRST_NAMES[globalIdx % COURIER_FIRST_NAMES.length];
    const surnameInitial = String.fromCharCode(65 + ((globalIdx * 5) % 20));

    return {
      id: `kur-${String(globalIdx + 1).padStart(2, '0')}`,
      code: `KUR-${voiv.code}-${cIdx + 1}`,
      name: `${firstName} ${surnameInitial}.`,
      hubId: assignedHub.id,
      hubCode: assignedHub.code,
      voivodeshipId: voiv.id,
      city: assignedHub.city,
      vehicle,
      status,
      baseLocation,
      location: { ...baseLocation },
      etaMinutes: status === 'Dostępny' ? 8 + (globalIdx % 9) : 16 + (globalIdx % 12),
      carriesWaterCrates: vehicle === 'Auto chłodnia' || vehicle === 'Cargo e-bike',
      completedToday: 7 + ((globalIdx * 3) % 18),
      headingDeg: (globalIdx * 47) % 360,
    };
  });
});

// Sync activeCouriers count back onto each hub
HUBS.forEach((hub) => {
  hub.activeCouriers = INITIAL_COURIERS.filter((c) => c.hubId === hub.id).length;
});

export const HUB_BY_ID: Record<string, HubLocation> = {};
HUBS.forEach((h) => {
  HUB_BY_ID[h.id] = h;
});

export const VENUE_BY_ID: Record<string, BreakfastVenue> = {};
BREAKFAST_VENUES.forEach((v) => {
  VENUE_BY_ID[v.id] = v;
});

export const VOIVODESHIP_BY_ID: Record<string, Voivodeship> = voivodeshipById;

/** Compute deterministic nearest hub, breakfast venue, and courier for any coordinate in Poland. */
export function findNearestCoverage(
  addressLabel: string,
  location: LatLng,
  couriers: CourierUnit[]
): DeliveryCoverageResult {
  let nearestHub = HUBS[0];
  let hubDistanceMeters = haversineDistanceMeters(location, nearestHub.location);
  for (let i = 1; i < HUBS.length; i += 1) {
    const d = haversineDistanceMeters(location, HUBS[i].location);
    if (d < hubDistanceMeters) {
      hubDistanceMeters = d;
      nearestHub = HUBS[i];
    }
  }

  let nearestVenue = BREAKFAST_VENUES[0];
  let venueDistanceMeters = haversineDistanceMeters(location, nearestVenue.location);
  for (let i = 1; i < BREAKFAST_VENUES.length; i += 1) {
    const d = haversineDistanceMeters(location, BREAKFAST_VENUES[i].location);
    if (d < venueDistanceMeters) {
      venueDistanceMeters = d;
      nearestVenue = BREAKFAST_VENUES[i];
    }
  }

  const availablePool = couriers.filter((c) => c.status === 'Dostępny');
  const pool = availablePool.length > 0 ? availablePool : couriers;
  let nearestCourier = pool[0];
  let courierDistanceMeters = haversineDistanceMeters(location, nearestCourier.location);
  for (let i = 1; i < pool.length; i += 1) {
    const d = haversineDistanceMeters(location, pool[i].location);
    if (d < courierDistanceMeters) {
      courierDistanceMeters = d;
      nearestCourier = pool[i];
    }
  }

  const inHubZone = hubDistanceMeters <= nearestHub.deliveryRadiusMeters;
  const inVenueZone = venueDistanceMeters <= nearestVenue.deliveryRadiusMeters;
  const expressAvailable = inHubZone || inVenueZone;

  const minDistKm = Math.min(hubDistanceMeters, venueDistanceMeters) / 1000;
  const estimatedEtaMinutes = expressAvailable
    ? Math.max(11, Math.min(34, Math.round(9 + minDistKm * 2.4)))
    : Math.max(35, Math.round(25 + minDistKm * 1.4));

  return {
    addressLabel,
    location,
    nearestHub,
    hubDistanceMeters,
    inHubZone,
    nearestVenue,
    venueDistanceMeters,
    inVenueZone,
    nearestCourier,
    courierDistanceMeters,
    estimatedEtaMinutes,
    expressAvailable,
  };
}

/** Smoothly advance active couriers along micro-patrol loops around their assigned hub/zone. */
export function stepCouriers(couriers: CourierUnit[], tick: number): CourierUnit[] {
  return couriers.map((c, idx) => {
    const speed = c.status === 'W dostawie' ? 0.24 : c.status === 'Odbiór w hubie' ? 0.16 : 0.08;
    const phase = tick * speed + idx * 0.9;
    const radiusLat = c.status === 'W dostawie' ? 0.0085 : 0.0038;
    const radiusLng = c.status === 'W dostawie' ? 0.012 : 0.0055;
    return {
      ...c,
      location: {
        lat: Number((c.baseLocation.lat + Math.sin(phase) * radiusLat).toFixed(5)),
        lng: Number((c.baseLocation.lng + Math.cos(phase * 0.85) * radiusLng).toFixed(5)),
      },
    };
  });
}
