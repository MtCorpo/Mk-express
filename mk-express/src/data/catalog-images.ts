// Poprawka grafik menu: import zamiast ścieżki tekstowej '/src./assets/...'.
// Vite sam kopiuje pliki do dist/assets/ z hashem i poprawną ścieżką
// względną (base './'), więc działają też pod /Mk-express/mk-express/dist/.
// W src/data/catalog.ts: usunąć definicję CATEGORY_IMAGES i zaimportować ją stąd.
import kawa from '../assets/images/menu_specialty_coffee_1796656527814.jpg';
import herbata from '../assets/images/menu_artisan_tea_1796656528591.jpg';
import bulki from '../assets/images/menu_nutrition_buns_1796656530936.jpg';
import pakiety from '../assets/images/menu_breakfast_box_1796656530995.jpg';
import partnerskie from '../assets/images/menu_partner_products_1796656531789.jpg';
import woda from '../assets/images/menu_water_subscription_1796656531750.jpg';

export const CATEGORY_IMAGES = {
  kawa,
  herbata,
  bulki,
  pakiety,
  partnerskie,
  woda,
} as const;
