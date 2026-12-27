import { ArrowRight, Users } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/catalog';
import { MkImage } from './MkImage';

interface PartnerPanelColumnProps {
  simOrders: number;
  onChangeSimOrders: (val: number) => void;
  onOpenLicenseModal: () => void;
  onSelectSportOffer: () => void;
  onOpenCorporate: () => void;
}

/**
 * Right-column Partner panel matching the visual layout in warm metallic gold & bronze:
 * 1. Partner / nowo dodany / max 5 stolików / Gotowy pod MK Express / Zarobki Dzienne | Udział Zysków 60/40
 * 2. Dark bronze-gold editorial banner: Obsługa Dostaw Treningowych / Outdoor Training Logistics
 */
export function PartnerPanelColumn({
  simOrders,
  onChangeSimOrders,
  onOpenLicenseModal,
  onSelectSportOffer,
  onOpenCorporate,
}: PartnerPanelColumnProps) {
  const monthlyProfit = Math.round(simOrders * 30 * 30 * 0.25);
  const dailyProfit = Math.round(monthlyProfit / 30);

  return (
    <div className="flex flex-col gap-5">
      {/* CARD 1: Partner */}
      <section className="mk-card rounded-[22px] p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[22px] font-bold text-[#261A11] dark:text-[#F6ECDC] tracking-tight leading-none">
            Partner
          </h2>
          <span className="text-[13px] font-semibold text-[#9A6E2A] dark:text-[#E2C17A]">
            nowo dodany
          </span>
        </div>

        <div className="text-center space-y-2 py-1">
          <div className="inline-flex items-center justify-center gap-2.5 text-[14px] font-medium text-[#4F3B2A] dark:text-[#DECBAE]">
            <span>max 5 stolików</span>
            <span
              aria-label="Toaleta dla gości"
              className="inline-flex items-center text-[#9A6E2A] dark:text-[#E2C17A]"
            >
              <Users className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
          </div>
          <p className="font-display text-[19px] font-bold text-[#261A11] dark:text-[#F6ECDC] tracking-tight">
            Gotowy pod MK Express
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[#EFE5D7] dark:divide-[#3A2B1F] py-2">
          <div className="pr-4 text-center flex flex-col justify-center">
            <div className="text-[12.5px] font-semibold text-[#5D4632] dark:text-[#D5C1A8]">
              Zarobki Dzienne
            </div>
            <div className="font-display tabular-nums text-[24px] font-extrabold text-[#261A11] dark:text-[#F6ECDC] mt-1.5 leading-none">
              {dailyProfit.toLocaleString('pl-PL')} zł
            </div>
            <div className="text-[11px] text-[#8A7055] dark:text-[#B49D83] mt-1 tabular-nums">
              {monthlyProfit.toLocaleString('pl-PL')} zł / mies.
            </div>
          </div>

          <div className="pl-4 text-center flex flex-col justify-center">
            <div className="text-[12.5px] font-semibold text-[#5D4632] dark:text-[#D5C1A8]">
              Udział Zysków
            </div>
            <div className="font-display tabular-nums text-[34px] font-extrabold mk-gold-text mt-1 leading-none tracking-tight">
              60/40
            </div>
            <div className="text-[11px] text-[#8A7055] dark:text-[#B49D83] mt-1">
              Lokal / MK Express
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#6E5640] dark:text-[#C5B097]">
            <span>Zamówienia dziennie</span>
            <span className="font-mono tabular-nums font-bold text-[#261A11] dark:text-[#F6ECDC]">
              {simOrders}
            </span>
          </div>
          <input
            type="range"
            min={30}
            max={250}
            value={simOrders}
            onChange={(e) => onChangeSimOrders(Number(e.target.value))}
            aria-label="Szacowana liczba zamówień dziennie"
            className="w-full h-1.5 accent-[#B38237] cursor-pointer"
          />
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenLicenseModal}
            className="w-full h-12 px-5 rounded-xl mk-bronze-btn font-semibold text-[13.5px] tracking-tight transition-all cursor-pointer"
          >
            Umowa Licencyjna i Program Rozwoju
          </button>
          <button
            type="button"
            onClick={onOpenCorporate}
            className="w-full py-2 text-xs font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline transition-colors cursor-pointer"
          >
            Otwórz Corporate Dashboard →
          </button>
        </div>
      </section>

      {/* CARD 2: Dark bronze-gold photo banner — Obsługa Dostaw Treningowych */}
      <button
        type="button"
        onClick={onSelectSportOffer}
        className="group relative overflow-hidden rounded-[22px] bg-[#21150D] text-left p-6 min-h-[188px] flex flex-col justify-center shadow-[0_12px_28px_-12px_rgba(36,23,15,0.55)] cursor-pointer border border-[#B8873D]/40"
      >
        <MkImage
          src={CATEGORY_IMAGES.pakiety}
          alt="Obsługa Dostaw Treningowych"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 scale-105 transition-transform duration-500 group-hover:scale-110"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#170F09]/95 via-[#2C1C11]/82 to-[#4A301C]/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F0CF89]/60 to-transparent"
        />
        <div className="relative z-10 max-w-[85%] space-y-2">
          <h3 className="font-display text-[21px] font-bold text-[#FDF8EE] leading-[1.15] tracking-tight">
            Obsługa Dostaw
            <br />
            Treningowych
          </h3>
          <p className="text-[13px] font-medium text-[#E5D3B6] leading-snug">
            Outdoor Training Logistics
          </p>
          <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#F0CF89] group-hover:gap-2 transition-all">
            <span>Znajdź miejsca Trening Plener</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </button>
    </div>
  );
}
