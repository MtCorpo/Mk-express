// Grafiki menu serwowane z repozytorium przez raw.githubusercontent.com.
// Powód: GitHub Pages serwuje dist/ z repo, a push tekstowy nie przyjmuje
// binariów JPG z nowego builda (haszowane pliki w dist/assets/). Pliki
// źródłowe są już w repo (mk-express/src/assets/images/), więc URL-e raw
// działają od razu na żywej stronie i po przyszłym buildzie workflow.
// Zweryfikowano HTTP 200 dla URL-a grafiki kawy 2026-12-27.
const RAW_BASE =
  'https://raw.githubusercontent.com/MtCorpo/Mk-express/main/mk-express/src/assets/images/';

// Różne kadry tej samej grafiki kategorii per produkt — oferta wygląda
// jak na zrzutach AI Studio, mimo 6 grafik źródłowych w repo.
export const PRODUCT_IMAGE_POSITIONS: Record<string, string> = {
  pakiet1: '50% 45%',
  trening: '72% 60%',
  kanapka1: '30% 40%',
  bulki: '68% 45%',
  kawa: '50% 50%',
  herbata: '62% 42%',
  izotonik: '50% 55%',
  energetyk: '78% 50%',
  chipsy: '22% 55%',
  baton: '50% 62%',
  'kawa-flat-white': '38% 45%',
  'bulka-proteinowa': '55% 38%',
  'pakiet-biuro-4': '45% 55%',
  'herbata-matcha': '30% 50%',
  'partner-granola': '18% 58%',
};

export const CATEGORY_IMAGES = {
  kawa: RAW_BASE + 'menu_specialty_coffee_1796656527814.jpg',
  herbata: RAW_BASE + 'menu_artisan_tea_1796656528591.jpg',
  bulki: RAW_BASE + 'menu_nutrition_buns_1796656530936.jpg',
  pakiety: RAW_BASE + 'menu_breakfast_box_1796656530995.jpg',
  partnerskie: RAW_BASE + 'menu_partner_products_1796656531789.jpg',
  woda: RAW_BASE + 'menu_water_subscription_1796656531750.jpg',
} as const;
