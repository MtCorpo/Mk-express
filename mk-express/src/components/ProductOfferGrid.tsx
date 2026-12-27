import { useMemo, useState } from 'react';
import { Droplets, Heart, Minus, Plus, Star } from 'lucide-react';
import {
  AGE_18_MESSAGE,
  MENU_CATEGORIES,
  MENU_ITEMS,
  PARTNER_CATEGORY_MESSAGE,
  PRODUCT_STATUS_LABELS,
  PROJECT_IN_DEVELOPMENT_MESSAGE,
} from '../data/catalog';
import type { CartItem, MenuCategoryId, MenuItem } from '../types/maps';
import { formatPln } from '../utils/geo';
import { MkImage } from './MkImage';
import { PRODUCT_IMAGE_POSITIONS } from '../data/catalog-images';

interface ProductOfferGridProps {
  activeBrand: 'express' | 'sport' | 'fit';
  cart: CartItem[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onAddMenuItem: (item: MenuItem) => void;
  onUpdateCartQty: (id: string, delta: number) => void;
  onOpenWater: () => void;
  compactColumns?: boolean;
}

const SPORT_IDS = new Set([
  'trening',
  'izotonik',
  'energetyk',
  'baton',
  'pakiet1',
  'bulka-proteinowa',
  'kanapka1',
]);

const FIT_IDS = new Set([
  'bulka-proteinowa',
  'herbata-matcha',
  'partner-granola',
  'trening',
  'baton',
  'izotonik',
  'herbata',
]);

/** Nowe kategorie kafelków mapowane na istniejące produkty (bez zmiany oferty). */
const CATEGORY_ITEM_IDS: Partial<Record<MenuCategoryId, string[]>> = {
  izotoniczne: ['izotonik'],
  energetyki: ['energetyk'],
  batony: ['baton'],
  przekaski: ['partner-granola'],
  chipsy: ['chipsy'],
};

const BRAND_HEADINGS: Record<
  'express' | 'sport' | 'fit',
  { title: string; meta: string }
> = {
  express: {
    title: 'Oferta MK Express',
    meta: 'Pakiety śniadaniowe, świeże bułki, kawa, herbata i produkty partnerskie',
  },
  sport: {
    title: 'Oferta MK Sport',
    meta: 'Zestawy treningowe, białko, izotoniki i szybka energia na trening w plenerze',
  },
  fit: {
    title: 'Oferta MK Fit',
    meta: 'Lekkie, odżywcze kompozycje z prostym składem i wysoką zawartością białka',
  },
};

export function ProductOfferGrid({
  activeBrand,
  cart,
  favorites,
  onToggleFavorite,
  onAddMenuItem,
  onUpdateCartQty,
  onOpenWater,
  compactColumns = false,
}: ProductOfferGridProps) {
  const [category, setCategory] = useState<MenuCategoryId>('all');

  const qtyById = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach((c) => {
      map[c.id] = c.quantity;
    });
    return map;
  }, [cart]);

  const items = useMemo(() => {
    let list = MENU_ITEMS;
    if (activeBrand === 'sport') {
      const sportFiltered = MENU_ITEMS.filter((item) => SPORT_IDS.has(item.id));
      list = sportFiltered.length > 0 ? sportFiltered : MENU_ITEMS;
    } else if (activeBrand === 'fit') {
      const fitFiltered = MENU_ITEMS.filter((item) => FIT_IDS.has(item.id));
      list = fitFiltered.length > 0 ? fitFiltered : MENU_ITEMS;
    }
    if (activeBrand === 'express' && category !== 'all') {
      const mappedIds = CATEGORY_ITEM_IDS[category];
      list = mappedIds
        ? list.filter((item) => mappedIds.includes(item.id))
        : list.filter((item) => item.category === category);
    }
    return list;
  }, [activeBrand, category]);

  const heading = BRAND_HEADINGS[activeBrand];

  return (
    <section
      id="oferta-produktow"
      aria-label="Podgląd produktów w ofercie"
      className="space-y-4"
    >
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        <div>
          <h2 className="font-display text-lg sm:text-[22px] font-extrabold text-[#261A11] dark:text-[#F6ECDC] tracking-tight leading-tight">
            {heading.title}
          </h2>
          <p className="text-xs text-[#6E5640] dark:text-[#C5B097] mt-0.5">
            {heading.meta}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWater}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFDFA] dark:bg-[#231912] border border-[#DFD0B8] dark:border-[#4A3728] hover:border-[#C89A4B] text-xs font-semibold text-[#3B281A] dark:text-[#F2E3C9] shadow-2xs transition-colors whitespace-nowrap cursor-pointer"
        >
          <Droplets
            className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]"
            aria-hidden="true"
          />
          <span>Woda w abonamencie</span>
        </button>
      </div>

      <p className="text-[11px] sm:text-xs text-[#6E5640] dark:text-[#C5B097] bg-[#FAF6F0] dark:bg-[#231912] border border-[#E4D5BF] dark:border-[#3D2E22] rounded-xl px-3 py-2">
        <strong className="font-bold">Projekt w budowie.</strong>{' '}
        {PROJECT_IN_DEVELOPMENT_MESSAGE}
      </p>

      {/* Category tabs (full MK Express catalog) */}
      {activeBrand === 'express' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {MENU_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'mk-bronze-btn'
                    : 'bg-[#FFFDFA] dark:bg-[#231912] text-[#6A513B] dark:text-[#CBB69C] border-[#E4D5BF] dark:border-[#3D2E22] hover:border-[#C89A4B]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      {activeBrand === 'express' && category !== 'all' && (() => {
        const cat = MENU_CATEGORIES.find((c) => c.id === category);
        if (!cat?.status && category !== 'partnerskie') return null;
        return (
          <p className="text-[11px] sm:text-xs text-[#6E5640] dark:text-[#C5B097]">
            {cat?.status && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full mk-gold-btn text-[10px] font-bold mr-2">
                {PRODUCT_STATUS_LABELS[cat.status]}
              </span>
            )}
            {category === 'partnerskie'
              ? PARTNER_CATEGORY_MESSAGE
              : cat?.requiresAgeVerification
                ? AGE_18_MESSAGE
                : PROJECT_IN_DEVELOPMENT_MESSAGE}
          </p>
        );
      })()}

      {items.length === 0 && (
        <div className="mk-card rounded-[20px] px-4 py-8 text-center space-y-1.5">
          <p className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
            Projekt w budowie
          </p>
          <p className="text-xs text-[#6E5640] dark:text-[#C5B097] max-w-md mx-auto">
            {PROJECT_IN_DEVELOPMENT_MESSAGE} Zapisz się na powiadomienie o starcie —
            damy znać, gdy produkty z tej kategorii będzie można zamówić.
          </p>
        </div>
      )}

      {/* Responsive airy product cards grid: 2-col phone portrait, 3-col phone landscape & tablet, 4-col PC */}
      <div
        className={`grid gap-3 sm:gap-4 ${
          compactColumns
            ? 'grid-cols-2 landscape:grid-cols-3 sm:grid-cols-3'
            : 'grid-cols-2 landscape:grid-cols-3 sm:grid-cols-3 lg:grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const qty = qtyById[item.id] ?? 0;
          const isFav = favorites.includes(item.id);
          return (
            <article
              key={item.id}
              className="group mk-card rounded-[20px] overflow-hidden flex flex-col justify-between transition-all hover:border-[#C89A4B] hover:shadow-[0_12px_28px_-14px_rgba(92,62,28,0.28)]"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFE6D8] dark:bg-[#271C14]">
                  <MkImage
                    src={item.image}
                    alt={item.name}
                    position={PRODUCT_IMAGE_POSITIONS[item.id]}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {item.status && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full mk-gold-btn text-[9.5px] font-bold shadow-sm">
                      {PRODUCT_STATUS_LABELS[item.status]}
                      {item.requiresAgeVerification ? ' · 18+' : ''}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={
                      isFav
                        ? `Usuń ${item.name} z ulubionych`
                        : `Dodaj ${item.name} do ulubionych`
                    }
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FFFDFA]/95 dark:bg-[#1C140F]/90 border border-[#E7DAC7]/70 dark:border-[#4A3728] shadow-sm flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFav
                          ? 'fill-[#B8873D] text-[#B8873D]'
                          : 'text-[#6E5640] dark:text-[#C5B097]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="px-3 sm:px-3.5 pt-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#7D644B] dark:text-[#B49D83]">
                    <span className="truncate">
                      {item.portionLabel}
                      {item.kcal ? ` · ${item.kcal} kcal` : ''}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-mono tabular-nums font-semibold text-[#261A11] dark:text-[#F6ECDC] shrink-0">
                      <Star
                        className="w-3 h-3 fill-[#C89A4B] text-[#C89A4B]"
                        aria-hidden="true"
                      />
                      {item.rating ?? '4.9'}
                    </span>
                  </div>

                  <h3 className="font-display text-[13px] sm:text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] leading-snug line-clamp-2">
                    {item.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#6E5640] dark:text-[#C5B097] leading-snug line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-3 sm:px-3.5 pb-3.5 pt-3 mt-2 border-t border-[#F2E9DB] dark:border-[#2E2117]">
                <span className="font-mono tabular-nums text-sm font-extrabold text-[#261A11] dark:text-[#F0CF89] whitespace-nowrap">
                  {formatPln(item.pricePln)}
                </span>

                {qty > 0 ? (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] p-0.5 bg-[#FAF6F0] dark:bg-[#140E0A]">
                    <button
                      type="button"
                      onClick={() => onUpdateCartQty(item.id, -1)}
                      aria-label={`Zmniejsz ilość ${item.name}`}
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#4F3B2A] dark:text-[#E5D7C4] hover:bg-[#EFE5D7] dark:hover:bg-[#2A1E15] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-mono tabular-nums text-xs font-bold w-5 text-center text-[#261A11] dark:text-[#F6ECDC]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateCartQty(item.id, 1)}
                      aria-label={`Zwiększ ilość ${item.name}`}
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center mk-gold-btn cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddMenuItem(item)}
                    className="h-8 px-3 rounded-xl mk-bronze-btn text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
                    <span>Dodaj</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
