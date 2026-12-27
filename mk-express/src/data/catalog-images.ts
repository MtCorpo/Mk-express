// Grafiki menu serwowane z repozytorium przez raw.githubusercontent.com.
// Powód: GitHub Pages serwuje dist/ z repo, a push tekstowy nie przyjmuje
// binariów JPG z nowego builda (haszowane pliki w dist/assets/). Pliki
// źródłowe są już w repo (mk-express/src/assets/images/), więc URL-e raw
// działają od razu na żywej stronie i po przyszłym buildzie workflow.
// Zweryfikowano HTTP 200 dla URL-a grafiki kawy 2026-12-27.
const RAW_BASE =
  'https://raw.githubusercontent.com/MtCorpo/Mk-express/main/mk-express/src/assets/images/';

export const CATEGORY_IMAGES = {
  kawa: RAW_BASE + 'menu_specialty_coffee_1796656527814.jpg',
  herbata: RAW_BASE + 'menu_artisan_tea_1796656528591.jpg',
  bulki: RAW_BASE + 'menu_nutrition_buns_1796656530936.jpg',
  pakiety: RAW_BASE + 'menu_breakfast_box_1796656530995.jpg',
  partnerskie: RAW_BASE + 'menu_partner_products_1796656531789.jpg',
  woda: RAW_BASE + 'menu_water_subscription_1796656531750.jpg',
} as const;
