import type {
  DeliveryWindow,
  MenuCategoryId,
  MenuItem,
  WaterCadence,
  WaterKind,
  WaterPackaging,
} from '../types/maps';

import { CATEGORY_IMAGES } from './catalog-images';

export { CATEGORY_IMAGES };

/**
 * Komunikaty statusów kafelków (projekt MK Express w budowie).
 * Ceny i treści istniejących produktów bez zmian; nowe kategorie
 * pokazują komunikat do czasu startu sprzedaży.
 */
export const PRODUCT_STATUS_LABELS = {
  w_budowie: 'Projekt w budowie',
  wkrotce: 'Wkrótce do zamówienia',
  dostepny: 'Dostępny',
} as const;

export const PROJECT_IN_DEVELOPMENT_MESSAGE =
  'Projekt w budowie — ten produkt będzie można zamówić niebawem. Zamówienia w aplikacji mają obecnie charakter testowy: nic nie zostanie pobrane ani dostarczone.';

export const PARTNER_CATEGORY_MESSAGE =
  'W przyszłości w tej kategorii pojawią się także rzeczywiste produkty partnerskie. Na razie pokazujemy wyłącznie produkty własne MK.';

export const AGE_18_MESSAGE =
  'Tylko dla osób pełnoletnich (18+). Przy odbiorze może być wymagany dokument potwierdzający wiek.';

export const MENU_CATEGORIES: Array<{
  id: MenuCategoryId;
  label: string;
  status?: 'w_budowie' | 'wkrotce';
  requiresAgeVerification?: boolean;
}> = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'pakiety', label: 'Pakiety' },
  { id: 'bulki', label: 'Świeże Bułki' },
  { id: 'kawa', label: 'Kawa' },
  { id: 'herbata', label: 'Herbata i Napoje' },
  { id: 'woda', label: 'Woda Mineralna MK', status: 'w_budowie' },
  { id: 'izotoniczne', label: 'Napoje Izotoniczne', status: 'wkrotce' },
  { id: 'energetyki', label: 'Energetyki 18+', status: 'wkrotce', requiresAgeVerification: true },
  { id: 'batony', label: 'Batony', status: 'w_budowie' },
  { id: 'przekaski', label: 'Przekąski', status: 'w_budowie' },
  { id: 'chipsy', label: 'Chipsy', status: 'wkrotce' },
  { id: 'partnerskie', label: 'Partnerskie', status: 'w_budowie' },
];

/** Exact MK Express core lineup from user specification + extended breakfast items. */
export const EXPRESS_PRODUCTS: MenuItem[] = [
  {
    id: 'pakiet1',
    category: 'pakiety',
    name: 'Pakiet Śniadaniowy Pro',
    description: '2× świeża bułka, jajko, warzywa, kawa',
    pricePln: 26.9,
    portionLabel: 'Zestaw 520 g + 300 ml',
    kcal: 640,
    proteinG: 34,
    prepMinutes: 6,
    image: CATEGORY_IMAGES.pakiety,
    tagsText: 'Bestseller · 640 kcal · 34g białka',
    rating: '4.9',
    tag: 'Bestseller',
    diet: true,
    isAvailableInHub: true,
  },
  {
    id: 'trening',
    category: 'pakiety',
    name: 'Zestaw Treningowy Plener',
    description: 'Białko + węgle złożone + izotonik MK Hydro',
    pricePln: 29.9,
    portionLabel: 'Box 560 g + 500 ml',
    kcal: 650,
    proteinG: 42,
    prepMinutes: 7,
    image: CATEGORY_IMAGES.pakiety,
    tagsText: 'MK Sport · 650 kcal · 42g białka',
    rating: '5.0',
    tag: 'MK Sport',
    diet: true,
    isAvailableInHub: true,
  },
  {
    id: 'kanapka1',
    category: 'bulki',
    name: 'Kanapka Rzemieślnicza',
    description: 'Chrupiąca bułka, kurczak, rukola, sos jogurtowy',
    pricePln: 14.5,
    portionLabel: '240 g',
    kcal: 410,
    proteinG: 26,
    prepMinutes: 5,
    image: CATEGORY_IMAGES.bulki,
    tagsText: 'Świeże · 410 kcal',
    rating: '4.8',
    tag: 'Świeże',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'bulki',
    category: 'bulki',
    name: 'Zestaw Świeżych Bułek (4 szt.)',
    description: 'Z lokalnej piekarni + masło i warzywa',
    pricePln: 12.0,
    portionLabel: '4 szt. · 380 g',
    kcal: 540,
    proteinG: 16,
    prepMinutes: 4,
    image: CATEGORY_IMAGES.bulki,
    tagsText: 'Lokalne · Wypiek poranny',
    rating: '4.9',
    tag: 'Lokalne',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'kawa',
    category: 'kawa',
    name: 'Kawa Świeżo Mielona 300ml',
    description: '100% Arabica, termiczny kubek na wynos',
    pricePln: 9.9,
    portionLabel: '300 ml',
    kcal: 15,
    prepMinutes: 3,
    image: CATEGORY_IMAGES.kawa,
    tagsText: 'Gorące · 100% Arabica',
    rating: '4.9',
    tag: 'Gorące',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'herbata',
    category: 'herbata',
    name: 'Herbata Zimowa / Klasyczna',
    description: 'Z cytryną, świeżym imbirem i miodem lipowym',
    pricePln: 8.5,
    portionLabel: '350 ml',
    kcal: 45,
    prepMinutes: 3,
    image: CATEGORY_IMAGES.herbata,
    tagsText: 'Gorące · Naturalny miód',
    rating: '4.8',
    tag: 'Gorące',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'izotonik',
    category: 'herbata',
    name: 'Izotonik MK Hydro 500ml',
    description: 'Elektrolity + witaminy B6/B12 bez barwników',
    pricePln: 7.5,
    portionLabel: '500 ml',
    kcal: 95,
    prepMinutes: 2,
    image: CATEGORY_IMAGES.woda,
    status: 'wkrotce',
    tagsText: 'Sport · Elektrolity',
    rating: '4.9',
    tag: 'Sport',
    diet: true,
    isAvailableInHub: true,
  },
  {
    id: 'energetyk',
    category: 'herbata',
    name: 'Napój Energetyczny Natural',
    description: 'Kofeina z guarany i yerba mate, bez cukru',
    pricePln: 7.9,
    portionLabel: '330 ml',
    kcal: 12,
    prepMinutes: 2,
    image: CATEGORY_IMAGES.herbata,
    status: 'wkrotce',
    requiresAgeVerification: true,
    tagsText: 'Energia · Bez cukru',
    rating: '4.7',
    tag: 'Energia',
    diet: false,
    isAvailableInHub: true,
  },
];

export const PARTNER_PRODUCTS: MenuItem[] = [
  {
    id: 'chipsy',
    category: 'partnerskie',
    name: 'Chipsy Ziemniaczane Pieczone',
    description: 'Produkt partnerski · Sól morska',
    pricePln: 6.9,
    portionLabel: '90 g',
    kcal: 380,
    prepMinutes: 1,
    partnerBrand: 'Manufaktura Polska',
    image: CATEGORY_IMAGES.partnerskie,
    tagsText: 'Partner · Pieczone',
    rating: '4.7',
    tag: 'Partner',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'baton',
    category: 'partnerskie',
    name: 'Baton Proteinowy 35% Białka',
    description: 'Produkt partnerski · Bez dodatku cukru',
    pricePln: 8.9,
    portionLabel: '60 g',
    kcal: 215,
    proteinG: 21,
    prepMinutes: 1,
    partnerBrand: 'MK Nutrition',
    image: CATEGORY_IMAGES.partnerskie,
    tagsText: 'Partner · 21g białka',
    rating: '4.9',
    tag: 'Partner',
    diet: true,
    isAvailableInHub: true,
  },
];

const EXTENDED_ITEMS: MenuItem[] = [
  {
    id: 'kawa-flat-white',
    category: 'kawa',
    name: 'Flat White Owsiany',
    description: 'Podwójne espresso z palarni rzemieślniczej na napoju owsianym barista.',
    pricePln: 15.5,
    portionLabel: '240 ml',
    kcal: 110,
    prepMinutes: 3,
    image: CATEGORY_IMAGES.kawa,
    tagsText: 'Roślinne · Specialty',
    rating: '4.9',
    tag: 'Barista',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'bulka-proteinowa',
    category: 'bulki',
    name: 'Bułka Odżywcza z Łososiem',
    description: 'Wypiek żytni z pestkami dyni, łosoś wędzony, awokado i serek ziołowy.',
    pricePln: 17.9,
    portionLabel: '230 g',
    kcal: 440,
    proteinG: 28,
    prepMinutes: 5,
    image: CATEGORY_IMAGES.bulki,
    tagsText: 'Omega-3 · 28g białka',
    rating: '4.9',
    tag: 'Fit',
    diet: true,
    isAvailableInHub: true,
  },
  {
    id: 'pakiet-biuro-4',
    category: 'pakiety',
    name: 'Pakiet Biurowy Team (4 os.)',
    description: '4× kanapka rzemieślnicza, 4× kawa/herbata, zestaw świeżych owoców.',
    pricePln: 96.0,
    portionLabel: 'Box dla 4 osób',
    kcal: 2240,
    proteinG: 112,
    prepMinutes: 12,
    image: CATEGORY_IMAGES.pakiety,
    tagsText: 'Dla biura · Oszczędzasz 15%',
    rating: '5.0',
    tag: 'Biuro',
    diet: false,
    isAvailableInHub: true,
  },
  {
    id: 'herbata-matcha',
    category: 'herbata',
    name: 'Matcha Latte Ceremonialna',
    description: 'Japońska matcha z regionu Uji na mleku owsianym lub klasycznym.',
    pricePln: 16.0,
    portionLabel: '280 ml',
    kcal: 105,
    prepMinutes: 4,
    image: CATEGORY_IMAGES.herbata,
    tagsText: 'Antyoksydanty · Energia',
    rating: '4.8',
    tag: 'Matcha',
    diet: true,
    isAvailableInHub: true,
  },
  {
    id: 'partner-granola',
    category: 'partnerskie',
    name: 'Granola Orzechowa z Miodem',
    description: 'Chrupiąca granola pieczona w małych partiach, orzech laskowy i kakako.',
    pricePln: 14.9,
    portionLabel: '250 g',
    kcal: 430,
    proteinG: 12,
    prepMinutes: 1,
    partnerBrand: 'Słoneczna Spiżarnia',
    image: CATEGORY_IMAGES.partnerskie,
    tagsText: 'Partner · Bez oleju palmowego',
    rating: '4.8',
    tag: 'Partner',
    diet: true,
    isAvailableInHub: true,
  },
];

export const MENU_ITEMS: MenuItem[] = [
  ...EXPRESS_PRODUCTS,
  ...PARTNER_PRODUCTS,
  ...EXTENDED_ITEMS,
];

export const WATER_KINDS: Array<{ id: WaterKind; label: string; hint: string }> = [
  { id: 'niegazowana', label: 'Niegazowana', hint: 'Źródlana niskosodowa' },
  { id: 'lekko_gazowana', label: 'Lekko gazowana', hint: 'Delikatne perlenie' },
  { id: 'gazowana', label: 'Gazowana', hint: 'Wysokozmineralizowana' },
  { id: 'miks', label: 'Miks 50/50', hint: 'Połowa niegaz., połowa gaz.' },
];

export const WATER_PACKAGINGS: Array<{
  id: WaterPackaging;
  label: string;
  unitLabel: string;
  litersPerUnit: number;
  baseUnitPrice: number;
  returnable: boolean;
  quantities: number[];
}> = [
  {
    id: 'szklo_075',
    label: 'Szkło zwrotne 0,75 L',
    unitLabel: 'but.',
    litersPerUnit: 0.75,
    baseUnitPrice: 3.9,
    returnable: true,
    quantities: [12, 24, 36, 48],
  },
  {
    id: 'rpet_05',
    label: 'Butelka rPET 0,5 L',
    unitLabel: 'but.',
    litersPerUnit: 0.5,
    baseUnitPrice: 2.1,
    returnable: false,
    quantities: [12, 24, 48, 72],
  },
  {
    id: 'galon_189',
    label: 'Galon biurowy 18,9 L',
    unitLabel: 'gal.',
    litersPerUnit: 18.9,
    baseUnitPrice: 29.0,
    returnable: true,
    quantities: [2, 4, 6, 10],
  },
];

export const WATER_CADENCES: Array<{
  id: WaterCadence;
  label: string;
  deliveriesPerMonth: number;
  discountPercent: number;
  nextLabel: string;
}> = [
  {
    id: 'codziennie',
    label: 'Codziennie (pon–pt)',
    deliveriesPerMonth: 22,
    discountPercent: 22,
    nextLabel: 'Jutro rano',
  },
  {
    id: '2x_tydzien',
    label: '2× w tygodniu',
    deliveriesPerMonth: 8,
    discountPercent: 16,
    nextLabel: 'Wtorek / Piątek',
  },
  {
    id: '1x_tydzien',
    label: '1× w tygodniu',
    deliveriesPerMonth: 4,
    discountPercent: 12,
    nextLabel: 'Najbliższy poniedziałek',
  },
  {
    id: 'co_2_tygodnie',
    label: 'Co 2 tygodnie',
    deliveriesPerMonth: 2,
    discountPercent: 8,
    nextLabel: 'Za 7 dni',
  },
];

export const DELIVERY_WINDOWS: DeliveryWindow[] = [
  '06:30–08:00',
  '08:00–10:00',
  '10:00–12:00',
  'Ekspres < 25 min',
];

export function calculateWaterPricing(
  packaging: WaterPackaging,
  unitsPerDelivery: number,
  cadence: WaterCadence,
  window?: DeliveryWindow
) {
  const pack = WATER_PACKAGINGS.find((p) => p.id === packaging) ?? WATER_PACKAGINGS[0];
  const cad = WATER_CADENCES.find((c) => c.id === cadence) ?? WATER_CADENCES[2];

  const unitFinalPricePln = Number(
    (pack.baseUnitPrice * (1 - cad.discountPercent / 100)).toFixed(2)
  );
  const basePerDelivery = pack.baseUnitPrice * unitsPerDelivery;
  const discountedPerDelivery = basePerDelivery * (1 - cad.discountPercent / 100);
  const expressSurcharge = window === 'Ekspres < 25 min' ? 4.99 : 0;
  const pricePerDeliveryPln = Number((discountedPerDelivery + expressSurcharge).toFixed(2));
  const monthlyEstimatePln = Number((pricePerDeliveryPln * cad.deliveriesPerMonth).toFixed(2));
  const totalLitersPerDelivery = Number((pack.litersPerUnit * unitsPerDelivery).toFixed(1));

  return {
    pack,
    cad,
    discountPercent: cad.discountPercent,
    unitFinalPricePln,
    pricePerDeliveryPln,
    oneTimePricePln: Number((basePerDelivery + 4.99).toFixed(2)),
    monthlyEstimatePln,
    totalLitersPerDelivery,
  };
}
