import type { LatLngBounds, AddressPrediction } from '../types/geo';
import { useEffect, useRef, useState } from 'react';
import {
  BedDouble,
  Clapperboard,
  Dumbbell,
  Footprints,
  Landmark,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  ParkingSquare,
  Star,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { OUTDOOR_TRAINING_FILTERS, POI_CATEGORIES } from '../data/poi';
import type {
  MapLayersState,
  MapTypeOption,
  NetworkVisibilityState,
  OutdoorSpotFilter,
  PoiCategoryId,
  TrainingSpot,
} from '../types/maps';
import { formatDistance } from '../utils/geo';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

export type MapDropdownSection = 'route' | 'layers';

interface MapMenuDropdownProps {
  // External open trigger (e.g. from bottom dock GPS button)
  externalOpenSignal?: { section: MapDropdownSection; nonce: number } | null;
  // Route inputs
  originText: string;
  destinationText: string;
  onChangeOriginText: (text: string) => void;
  onChangeDestinationText: (text: string) => void;
  onSelectOriginPrediction: (
    prediction: AddressPrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onSelectDestinationPrediction: (
    prediction: AddressPrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onUseMyLocationAsOrigin: () => void;
  isLocating: boolean;
  onCalculateRoute: () => void;
  onClearRoute: () => void;
  hasActiveRoute: boolean;
  isComputingRoute: boolean;
  // Trening Plener real nearby search
  trainingSpots: TrainingSpot[];
  selectedTrainingSpotId: string | null;
  isSearchingTraining: boolean;
  trainingSearchError: string | null;
  trainingFilter: OutdoorSpotFilter;
  trainingOriginLabel: string | null;
  onSearchTrainingSpots: (filter?: OutdoorSpotFilter) => void;
  onSelectTrainingSpot: (spot: TrainingSpot, startRoute?: boolean) => void;
  onClearTrainingSpots: () => void;
  mapBounds?: LatLngBounds;
  // Layers & POIs
  visibility: NetworkVisibilityState;
  onToggleVisibility: (key: keyof NetworkVisibilityState) => void;
  activePois: PoiCategoryId[];
  onTogglePoi: (id: PoiCategoryId) => void;
  mapType: MapTypeOption;
  onChangeMapType: (next: MapTypeOption) => void;
  layers: MapLayersState;
  onToggleLayer: (key: keyof MapLayersState) => void;
}

const POI_ICONS: Record<PoiCategoryId, typeof Zap> = {
  ladowarki: Zap,
  muzea: Landmark,
  kina: Clapperboard,
  restauracje: Utensils,
  hotele: BedDouble,
  parkingi: ParkingSquare,
};

const MAP_TYPES: Array<{ id: MapTypeOption; label: string }> = [
  { id: 'roadmap', label: 'Mapa' },
  { id: 'satellite', label: 'Satelita' },
  { id: 'hybrid', label: 'Hybryda' },
  { id: 'terrain', label: 'Teren' },
];

/**
 * Slim map-only floating controls (no redundant "Menu" pill — panels live in the bottom dock).
 * Provides GPS navigation + real Trening Plener nearby search + POI/layer toggles.
 */
export function MapMenuDropdown({
  externalOpenSignal,
  originText,
  destinationText,
  onChangeOriginText,
  onChangeDestinationText,
  onSelectOriginPrediction,
  onSelectDestinationPrediction,
  onUseMyLocationAsOrigin,
  isLocating,
  onCalculateRoute,
  onClearRoute,
  hasActiveRoute,
  isComputingRoute,
  trainingSpots,
  selectedTrainingSpotId,
  isSearchingTraining,
  trainingSearchError,
  trainingFilter,
  trainingOriginLabel,
  onSearchTrainingSpots,
  onSelectTrainingSpot,
  onClearTrainingSpots,
  mapBounds,
  visibility,
  onToggleVisibility,
  activePois,
  onTogglePoi,
  mapType,
  onChangeMapType,
  layers,
  onToggleLayer,
}: MapMenuDropdownProps) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<MapDropdownSection>('route');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!externalOpenSignal) return;
    setSection(externalOpenSignal.section);
    setOpen(true);
  }, [externalOpenSignal]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pillIdle =
    'bg-[#FFFDFA] dark:bg-[#1C140F] text-[#261A11] dark:text-[#F6ECDC] border-[#DFD0B8] dark:border-[#4A3728] hover:border-[#C89A4B]';

  return (
    <div ref={rootRef} className="relative pointer-events-auto">
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* 1. GPS Navigation icon pill */}
        <button
          type="button"
          onClick={() => {
            if (open && section === 'route') {
              setOpen(false);
            } else {
              setSection('route');
              setOpen(true);
            }
          }}
          aria-expanded={open && section === 'route'}
          aria-label="Nawigacja GPS i Trening Plener"
          title="Nawigacja GPS · Trasa i Trening Plener"
          className={`h-9 px-2.5 sm:px-3 rounded-full border shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            open && section === 'route'
              ? 'mk-bronze-btn'
              : hasActiveRoute
                ? 'mk-gold-btn'
                : pillIdle
          }`}
        >
          <Navigation
            className={`w-3.5 h-3.5 shrink-0 ${
              open && section === 'route'
                ? 'text-[#E5C785]'
                : hasActiveRoute
                  ? 'text-[#1F140C]'
                  : 'text-[#9A6E2A] dark:text-[#E2C17A]'
            }`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">GPS</span>
        </button>

        {/* 2. Quick Trening Plener pill */}
        <button
          type="button"
          onClick={() => {
            setSection('route');
            setOpen(true);
            onSearchTrainingSpots(trainingFilter);
          }}
          title="Wyszukaj miejsca do biegania i treningów plenerowych w okolicy"
          className={`h-9 px-2.5 sm:px-3 rounded-full border shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            trainingSpots.length > 0 ? 'mk-gold-btn' : pillIdle
          }`}
        >
          {isSearchingTraining ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Footprints
              className={`w-3.5 h-3.5 shrink-0 ${
                trainingSpots.length > 0
                  ? 'text-[#1F140C]'
                  : 'text-[#9A6E2A] dark:text-[#E2C17A]'
              }`}
              aria-hidden="true"
            />
          )}
          <span className="hidden sm:inline">Trening Plener</span>
          {trainingSpots.length > 0 && (
            <span className="font-mono tabular-nums text-[10px] font-extrabold">
              ({trainingSpots.length})
            </span>
          )}
        </button>

        {/* 3. POI & map layers pill */}
        <button
          type="button"
          onClick={() => {
            if (open && section === 'layers') {
              setOpen(false);
            } else {
              setSection('layers');
              setOpen(true);
            }
          }}
          aria-expanded={open && section === 'layers'}
          title="Punkty POI i warstwy mapy"
          className={`h-9 px-2.5 sm:px-3 rounded-full border shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            open && section === 'layers' ? 'mk-bronze-btn' : pillIdle
          }`}
        >
          <Layers
            className={`w-3.5 h-3.5 shrink-0 ${
              open && section === 'layers'
                ? 'text-[#E5C785]'
                : 'text-[#9A6E2A] dark:text-[#E2C17A]'
            }`}
            aria-hidden="true"
          />
          <span className="hidden md:inline">POI</span>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Nawigacja GPS i warstwy mapy"
          className="absolute left-0 top-[calc(100%+8px)] w-[min(90vw,366px)] max-h-[min(64dvh,470px)] flex flex-col rounded-2xl mk-card shadow-[0_18px_42px_-12px_rgba(36,23,15,0.34)] overflow-hidden z-40"
        >
          <div className="flex items-center justify-between gap-1 px-2.5 py-2 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] shrink-0">
            <div className="flex items-center gap-1">
              {[
                { id: 'route' as const, label: 'GPS · Trening Plener' },
                { id: 'layers' as const, label: 'POI i mapa' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    section === tab.id
                      ? 'mk-bronze-btn'
                      : 'text-[#6E5640] dark:text-[#C5B097] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Zamknij panel mapy"
              className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-2.5">
            {section === 'route' && (
              <div className="space-y-3 p-0.5">
                {/* Trening Plener real nearby search */}
                <div className="rounded-xl border border-[#E5D5BC] dark:border-[#423123] bg-[#FAF6F0] dark:bg-[#140E0A] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Dumbbell
                        className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                        Trening Plener w okolicy
                      </span>
                    </div>
                    {trainingSpots.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearTrainingSpots}
                        className="text-[10px] font-semibold text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
                      >
                        Wyczyść
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {OUTDOOR_TRAINING_FILTERS.map((f) => {
                      const active = trainingFilter === f.id && trainingSpots.length > 0;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onSearchTrainingSpots(f.id)}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'mk-gold-btn'
                              : 'bg-[#FFFDFA] dark:bg-[#1E1610] text-[#5D4632] dark:text-[#D5C1A8] border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B]'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={isSearchingTraining}
                    onClick={() => onSearchTrainingSpots(trainingFilter)}
                    className="w-full h-8 rounded-lg mk-gold-btn text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isSearchingTraining ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>Szukam miejsc do biegania i treningu...</span>
                      </>
                    ) : (
                      <>
                        <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Znajdź miejsca w mojej okolicy (GPS)</span>
                      </>
                    )}
                  </button>

                  {trainingSearchError && (
                    <p className="text-[10.5px] text-amber-800 dark:text-amber-300 leading-snug">
                      {trainingSearchError}
                    </p>
                  )}

                  {trainingSpots.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {trainingOriginLabel && (
                        <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">
                          Znaleziono {trainingSpots.length} miejsc w pobliżu {trainingOriginLabel}:
                        </div>
                      )}
                      <div className="max-h-40 overflow-y-auto karto-scroll space-y-1 pr-0.5">
                        {trainingSpots.map((spot) => {
                          const selected = selectedTrainingSpotId === spot.id;
                          return (
                            <div
                              key={spot.id}
                              className={`p-2 rounded-xl border text-left transition-colors ${
                                selected
                                  ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B]'
                                  : 'bg-[#FFFDFA] dark:bg-[#1C140F] border-[#EAE0CF] dark:border-[#38291E]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectTrainingSpot(spot, false)}
                                  className="min-w-0 flex-1 text-left cursor-pointer"
                                >
                                  <div className="text-[11px] font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                                    {spot.name}
                                  </div>
                                  <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83] flex items-center gap-1.5 mt-0.5 truncate">
                                    <span className="truncate">{spot.categoryLabel}</span>
                                    <span>·</span>
                                    <span className="font-mono tabular-nums font-semibold text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                                      {formatDistance(spot.distanceMeters)}
                                    </span>
                                    {spot.rating !== undefined && (
                                      <span className="inline-flex items-center gap-0.5 font-mono tabular-nums shrink-0">
                                        <Star className="w-2.5 h-2.5 fill-[#C89A4B] text-[#C89A4B]" />
                                        {spot.rating.toFixed(1)}
                                      </span>
                                    )}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectTrainingSpot(spot, true);
                                    setOpen(false);
                                  }}
                                  title="Wyznacz trasę do tego miejsca"
                                  className="px-2 py-1 rounded-lg mk-bronze-btn text-[10px] font-semibold shrink-0 cursor-pointer"
                                >
                                  Trasa
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Skąd → Dokąd: adresy Nominatim (OpenStreetMap) */}
                <div className="space-y-2">
                  <PlaceAutocompleteInput
                    value={originText}
                    onChange={onChangeOriginText}
                    onSelectPrediction={onSelectOriginPrediction}
                    onSubmitQuery={onCalculateRoute}
                    placeholder="Skąd..."
                    ariaLabel="Punkt początkowy trasy"
                    locationBias={mapBounds}
                    leadingIcon={
                      <span className="w-2 h-2 rounded-full bg-[#B8873D] inline-block" />
                    }
                    trailingAction={
                      <button
                        type="button"
                        onClick={onUseMyLocationAsOrigin}
                        disabled={isLocating}
                        title="Użyj mojej lokalizacji GPS"
                        aria-label="Użyj mojej lokalizacji GPS jako startu"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#8A7055] hover:text-[#9A6E2A] dark:hover:text-[#E2C17A] cursor-pointer"
                      >
                        {isLocating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    }
                  />
                  <PlaceAutocompleteInput
                    value={destinationText}
                    onChange={onChangeDestinationText}
                    onSelectPrediction={onSelectDestinationPrediction}
                    onSubmitQuery={onCalculateRoute}
                    placeholder="Dokąd (park, siłownia plenerowa, adres)..."
                    ariaLabel="Miejsce docelowe trasy"
                    locationBias={mapBounds}
                    leadingIcon={
                      <MapPin
                        className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]"
                        aria-hidden="true"
                      />
                    }
                  />
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={
                      isComputingRoute || !originText.trim() || !destinationText.trim()
                    }
                    onClick={() => {
                      onCalculateRoute();
                      setOpen(false);
                    }}
                    className="flex-1 h-9 rounded-xl mk-bronze-btn font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    {isComputingRoute ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      'Wyznacz trasę'
                    )}
                  </button>
                  {hasActiveRoute && (
                    <button
                      type="button"
                      onClick={onClearRoute}
                      className="h-9 px-3 rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] text-xs font-medium text-[#6A513B] dark:text-[#D5C1A8] hover:bg-[#F6EFE4] dark:hover:bg-[#271C14] cursor-pointer"
                    >
                      Wyczyść
                    </button>
                  )}
                </div>
              </div>
            )}

            {section === 'layers' && (
              <div className="space-y-3 p-0.5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A7F62] dark:text-[#A99278] mb-1.5">
                    Znaczniki na mapie
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: 'hubs' as const, label: 'Huby' },
                      { key: 'venues' as const, label: 'Lokale MK' },
                      { key: 'couriers' as const, label: 'Kurierzy' },
                      { key: 'zones' as const, label: 'Strefy dostaw' },
                    ].map((row) => {
                      const active = visibility[row.key];
                      return (
                        <button
                          key={row.key}
                          type="button"
                          onClick={() => onToggleVisibility(row.key)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                            active
                              ? 'mk-bronze-btn'
                              : 'bg-[#FFFDFA] dark:bg-[#231912] text-[#6A513B] dark:text-[#CBB69C] border-[#E4D5BF] dark:border-[#3D2E22]'
                          }`}
                        >
                          {row.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A7F62] dark:text-[#A99278] mb-1.5">
                    Punkty POI
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {POI_CATEGORIES.map((cat) => {
                      const active = activePois.includes(cat.id);
                      const Icon = POI_ICONS[cat.id];
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => onTogglePoi(cat.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                            active
                              ? 'mk-gold-btn font-semibold'
                              : 'bg-[#FFFDFA] dark:bg-[#231912] text-[#6A513B] dark:text-[#CBB69C] border-[#E4D5BF] dark:border-[#3D2E22]'
                          }`}
                        >
                          <Icon className="w-3 h-3" aria-hidden="true" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A7F62] dark:text-[#A99278] mb-1.5">
                    Widok mapy
                  </div>
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F2E9DB] dark:bg-[#140E0A]">
                    {MAP_TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangeMapType(t.id)}
                        className={`py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                          mapType === t.id
                            ? 'mk-bronze-btn'
                            : 'text-[#6A513B] dark:text-[#CBB69C]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
                  {[
                    { key: 'traffic' as const, label: 'Ruch' },
                    { key: 'transit' as const, label: 'Komunikacja' },
                    { key: 'bicycling' as const, label: 'Rowery' },
                  ].map((l) => (
                    <button
                      key={l.key}
                      type="button"
                      onClick={() => onToggleLayer(l.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                        layers[l.key]
                          ? 'bg-[#F3E7D2] dark:bg-[#2F2217] text-[#7A5219] dark:text-[#F0CF89] border-[#C89A4B]'
                          : 'bg-[#FFFDFA] dark:bg-[#231912] text-[#6A513B] dark:text-[#CBB69C] border-[#E4D5BF] dark:border-[#3D2E22]'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
