import {
  ArrowRight,
  Bike,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Store,
} from 'lucide-react';
import { LICENSEE_RECORDS } from '../data/poi';
import type { LicenseeRecord } from '../types/maps';

interface CorporateSidebarProps {
  selectedLicenseeId: string | null;
  onSelectLicensee: (record: LicenseeRecord) => void;
  aiSyncActive: boolean;
  onToggleAiSync: () => void;
  onOpenLicenseTab: () => void;
}

/**
 * 1:1 right column of the MK Express Corporate Dashboard shown in the attached graphic:
 * 1) Licencjobiorcy: Status i Rozwój (table with green progress bars)
 * 2) Integracja Systemu Sportowego: MK Sport & MK Fit (3-step flow diagram + AI sync status box)
 */
export function CorporateSidebar({
  selectedLicenseeId,
  onSelectLicensee,
  aiSyncActive,
  onToggleAiSync,
  onOpenLicenseTab,
}: CorporateSidebarProps) {
  const activeCount = LICENSEE_RECORDS.filter((r) => r.status === 'Aktywny').length;

  return (
    <div className="flex flex-col gap-4 h-full min-h-0 overflow-y-auto karto-scroll">
      {/* Card 1: Licencjobiorcy: Status i Rozwój */}
      <section className="mk-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
              Licencjobiorcy: Status i Rozwój
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {activeCount} aktywnych punktów w programie rozwoju
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLicenseTab}
            className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Symulator 60/40
          </button>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-2 font-semibold">Lokal</th>
                <th className="py-2 px-2 font-semibold">Status</th>
                <th className="py-2 pl-2 font-semibold">Program Rozwoju</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {LICENSEE_RECORDS.map((row) => {
                const isSelected = selectedLicenseeId === row.id;
                const isActive = row.status === 'Aktywny';
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectLicensee(row)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-2.5 pr-2 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className={`w-3 h-3 shrink-0 ${
                            isActive ? 'text-emerald-600' : 'text-amber-500'
                          }`}
                          aria-hidden="true"
                        />
                        {row.name}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold ${
                          isActive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 min-w-[120px]">
                      {isActive ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-700 dark:text-slate-200 w-8 shrink-0">
                            {row.progressPercent}%
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-[#EFE5D7] dark:bg-[#2B1F16] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#B38237] to-[#E2BE79] transition-all"
                              style={{ width: `${row.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono tabular-nums text-[11px] text-slate-400 w-8 shrink-0">
                            {row.progressPercent}%
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-400/80 transition-all"
                              style={{ width: `${row.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Card 2: Integracja Systemu Sportowego: MK Sport & MK Fit */}
      <section className="mk-card rounded-2xl p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] leading-snug">
            Integracja Systemu Sportowego: MK Sport &amp; MK Fit
          </h2>
          <button
            type="button"
            role="switch"
            aria-checked={aiSyncActive}
            aria-label="Synchronizacja MK Sport i MK Fit"
            onClick={onToggleAiSync}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              aiSyncActive ? 'bg-[#2E8B57] dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                aiSyncActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
              }`}
            />
          </button>
        </div>

        <p className="text-[11px] font-semibold text-center text-slate-600 dark:text-slate-300">
          Synchronizacja oferty sportowej
        </p>

        {/* 3-step crisp architectural flow diagram matching the attached graphic */}
        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 py-2">
          <div className="flex flex-col items-center text-center gap-1.5">
            <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
              <ClipboardList className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 leading-tight">
              Plan MK Fit
              <br />
              650 kcal / 42g B
            </span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />

          <div className="flex flex-col items-center text-center gap-1.5">
            <div
              className={`w-12 h-11 rounded-xl flex items-center justify-center shadow-sm transition-colors ${
                aiSyncActive
                  ? 'bg-[#181C22] text-emerald-400 ring-2 ring-emerald-500/40'
                  : 'bg-[#181C22] text-white'
              }`}
            >
              <Bike className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-200 leading-tight">
              MK Express
              <br />
              Kurier GPS
            </span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />

          <div className="flex flex-col items-center text-center gap-1.5">
            <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
              <Store className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 leading-tight">
              Lokal / Plener
              <br />
              Training Hub
            </span>
          </div>
        </div>

        {/* Lower subtle bordered sync detail box matching the graphic */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3 flex items-center justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Status: {aiSyncActive ? 'Zsynchronizowano' : 'Gotowy do synchronizacji'}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 truncate">
                <CheckCircle2
                  className={`w-3 h-3 shrink-0 ${
                    aiSyncActive ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                Live data sync
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" aria-hidden="true" />
                Huby regionalne
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" aria-hidden="true" />
                Training hubs
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" aria-hidden="true" />
                Split-Payment 60/40
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleAiSync}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              aiSyncActive
                ? 'bg-[#2E8B57] text-white'
                : 'bg-[#181C22] hover:bg-slate-800 text-white'
            }`}
            title={aiSyncActive ? 'Wyłącz synchronizację AI' : 'Włącz synchronizację AI'}
            aria-label={aiSyncActive ? 'Wyłącz synchronizację AI' : 'Włącz synchronizację AI'}
          >
            <Bike className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}

/** Compact table directly below the Poland map on Corporate Dashboard (matches bottom-left of right screen in graphic). */
export function CorporateBottomStrip({
  selectedLicenseeId,
  onSelectLicensee,
}: {
  selectedLicenseeId: string | null;
  onSelectLicensee: (record: LicenseeRecord) => void;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 shrink-0">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {LICENSEE_RECORDS.slice(0, 3).map((row) => {
          const isActive = row.status === 'Aktywny';
          const isSelected = selectedLicenseeId === row.id;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onSelectLicensee(row)}
              className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {row.name}
                </span>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {row.status}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-[#EFE5D7] dark:bg-[#2B1F16] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isActive ? 'bg-gradient-to-r from-[#B38237] to-[#E2BE79]' : 'bg-[#C89A4B]/55'
                    }`}
                    style={{ width: `${row.progressPercent}%` }}
                  />
                </div>
                <span className="font-mono tabular-nums text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                  {row.progressPercent}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
