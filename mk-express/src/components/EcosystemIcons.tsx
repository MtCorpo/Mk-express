import { Coffee, Dumbbell, HeartPulse } from 'lucide-react';

interface EcosystemTilesProps {
  size?: 'sm' | 'md' | 'lg';
  activeModule: 'express' | 'sport' | 'fit';
  onSelectModule: (mod: 'express' | 'sport' | 'fit') => void;
}

/**
 * Glossy metallic bronze & gold ecosystem app tiles matching the attached graphic
 * adapted into the warm metallic gold/bronze visual palette:
 * - MK Express (brushed espresso-bronze & satin champagne gold coffee cup)
 * - MK Sport (metallic dark copper-bronze & glowing amber-gold dumbbell)
 * - MK Fit (deep mahogany-burgundy & warm rose-gold heartbeat)
 */
export function EcosystemTiles({
  size = 'lg',
  activeModule,
  onSelectModule,
}: EcosystemTilesProps) {
  const tiles = [
    {
      id: 'express' as const,
      label: 'MK Express',
      subtitle: 'Śniadania i kawa',
      bg: 'bg-gradient-to-br from-[#4D3421] via-[#2B1C12] to-[#170F09]',
      activeRing:
        'ring-2 ring-[#D9B46E] border-[#E8CC8F]/80 shadow-[0_12px_28px_-10px_rgba(184,135,61,0.6)]',
      idleBorder: 'border-[#7A593A]/45 shadow-[0_8px_20px_-12px_rgba(36,23,15,0.5)]',
      iconColor: 'text-[#F0CF89] drop-shadow-[0_0_10px_rgba(232,193,112,0.55)]',
      Icon: Coffee,
    },
    {
      id: 'sport' as const,
      label: 'MK Sport',
      subtitle: 'Trening i energia',
      bg: 'bg-gradient-to-br from-[#5A391D] via-[#321F10] to-[#1A1008]',
      activeRing:
        'ring-2 ring-[#E0A95B] border-[#F0C683]/80 shadow-[0_12px_28px_-10px_rgba(205,142,58,0.6)]',
      idleBorder: 'border-[#8B6037]/45 shadow-[0_8px_20px_-12px_rgba(36,23,15,0.5)]',
      iconColor: 'text-[#F5C57A] drop-shadow-[0_0_10px_rgba(245,197,122,0.55)]',
      Icon: Dumbbell,
    },
    {
      id: 'fit' as const,
      label: 'MK Fit',
      subtitle: 'Lekkie i odżywcze',
      bg: 'bg-gradient-to-br from-[#4E2324] via-[#2C1414] to-[#180A0A]',
      activeRing:
        'ring-2 ring-[#D99B78] border-[#EFC0A3]/80 shadow-[0_12px_28px_-10px_rgba(186,112,86,0.55)]',
      idleBorder: 'border-[#7A443E]/45 shadow-[0_8px_20px_-12px_rgba(36,23,15,0.5)]',
      iconColor: 'text-[#F2B59A] drop-shadow-[0_0_10px_rgba(242,181,154,0.55)]',
      Icon: HeartPulse,
    },
  ];

  if (size === 'sm') {
    return (
      <div className="flex items-center gap-2.5 shrink-0">
        {tiles.map((t) => {
          const active = activeModule === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectModule(t.id)}
              className="group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none"
            >
              <span
                className={`w-11 h-11 rounded-xl ${t.bg} border flex items-center justify-center transition-transform group-hover:scale-105 ${
                  active ? t.activeRing : t.idleBorder
                }`}
              >
                <t.Icon className={`w-5 h-5 ${t.iconColor}`} strokeWidth={2.1} aria-hidden="true" />
              </span>
              <span className="text-[10px] font-semibold tracking-tight text-[#4A3524] dark:text-[#DECBAE] whitespace-nowrap leading-none">
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label="Wybór linii oferty MK"
      className="grid grid-cols-3 gap-2.5 sm:gap-4 w-full"
    >
      {tiles.map((t) => {
        const active = activeModule === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectModule(t.id)}
            className={`relative overflow-hidden rounded-2xl ${t.bg} border px-2.5 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3.5 transition-all cursor-pointer hover:scale-[1.015] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89D5C] ${
              active ? t.activeRing : `${t.idleBorder} opacity-90 hover:opacity-100`
            }`}
          >
            {/* Subtle metallic specular sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F3DCB0]/60 to-transparent"
            />
            <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-black/25 border border-[#E6C78A]/20 flex items-center justify-center shrink-0">
              <t.Icon
                className={`w-6 h-6 sm:w-7 sm:h-7 ${t.iconColor}`}
                strokeWidth={2}
                aria-hidden="true"
              />
            </span>
            <div className="text-center sm:text-left min-w-0">
              <div className="font-display text-xs sm:text-base font-bold text-[#FDF8EE] tracking-tight whitespace-nowrap leading-tight">
                {t.label}
              </div>
              <div className="hidden sm:block text-[11px] text-[#D7C2A3] truncate mt-0.5">
                {t.subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
