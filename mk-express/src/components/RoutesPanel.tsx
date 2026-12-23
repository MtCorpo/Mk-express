import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  ArrowUp,
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  CornerUpRight,
  Crosshair,
  ExternalLink,
  Footprints,
  Loader2,
  Plus,
  RotateCcw,
  Route,
  TrainFront,
  Trash2,
} from 'lucide-react';
import { BREAKFAST_VENUES, HUBS } from '../data/network';
import type {
  ComputedRouteInfo,
  MapLayersState,
  MapTypeOption,
  NetworkVisibilityState,
  RouteEndpoint,
  RouteModifiersState,
  TravelModeOption,
} from '../types/maps';
import { formatDistance, formatDuration, formatEta } from '../utils/geo';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

interface PresetRouteDefinition {
  id: string;
  label: string;
  meta: string;
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  mode: TravelModeOption;
}

interface RoutesPanelProps {
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  intermediates: RouteEndpoint[];
  travelMode: TravelModeOption;
  modifiers: RouteModifiersState;
  routeInfo: ComputedRouteInfo | null;
  isComputing: boolean;
  routeError: string | null;
  mapBounds?: google.maps.LatLngBoundsLiteral;
  onChangeOriginText: (text: string) => void;
  onSelectOriginPrediction: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onUseMyLocationAsOrigin: () => void;
  isLocating: boolean;
  onChangeDestinationText: (text: string) => void;
  onSelectDestinationPrediction: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onAddIntermediate: () => void;
  onRemoveIntermediate: (index: number) => void;
  onChangeIntermediateText: (index: number, text: string) => void;
  onSelectIntermediatePrediction: (
    index: number,
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onSwapEndpoints: () => void;
  onChangeTravelMode: (mode: TravelModeOption) => void;
  onChangeModifiers: (next: RouteModifiersState) => void;
  onComputeRoute: () => void;
  onClearRoute: () => void;
  onFocusLocation: (location: google.maps.LatLngLiteral, zoom?: number) => void;
  onApplyPresetRoute?: (
    origin: RouteEndpoint,
    destination: RouteEndpoint,
    mode: TravelModeOption
  ) => void;
  mapType?: MapTypeOption;
  onChangeMapType?: (next: MapTypeOption) => void;
  layers?: MapLayersState;
  onToggleLayer?: (key: keyof MapLayersState) => void;
  visibility?: NetworkVisibilityState;
  onToggleVisibility?: (key: keyof NetworkVisibilityState) => void;
}

const TRAVEL_MODES: Array<{
  id: TravelModeOption;
  label: string;
  Icon: typeof Car;
}> = [
  { id: 'DRIVING', label: 'Auto', Icon: Car },
  { id: 'WALKING', label: 'Pieszo', Icon: Footprints },
  { id: 'BICYCLING', label: 'Rower', Icon: Bike },
  { id: 'TRANSIT', label: 'Transit', Icon: TrainFront },
];

const MAP_TYPES: Array<{ id: MapTypeOption; label: string }> = [
  { id: 'roadmap', label: 'Drogowa' },
  { id: 'satellite', label: 'Satelita' },
  { id: 'hybrid', label: 'Hybryda' },
  { id: 'terrain', label: 'Teren' },
];

const GOOGLE_LAYER_ROWS: Array<{
  key: keyof MapLayersState;
  label: string;
  hint: string;
}> = [
  { key: 'traffic', label: 'Natężenie ruchu', hint: 'Sytuacja drogowa na żywo' },
  { key: 'transit', label: 'Komunikacja miejska', hint: 'Linie tramwajowe, metro i kolej' },
  { key: 'bicycling', label: 'Ścieżki rowerowe', hint: 'Trasy dla kurierów e-bike' },
];

const NETWORK_LAYER_ROWS: Array<{
  key: keyof NetworkVisibilityState;
  label: string;
  count?: string;
}> = [
  { key: 'hubs', label: 'Huby logistyczne', count: '50' },
  { key: 'venues', label: 'Lokale śniadaniowe', count: '150' },
  { key: 'couriers', label: 'Kurierzy na żywo', count: '64' },
  { key: 'zones', label: 'Strefy dostaw ekspresowych' },
  { key: 'clusterAtLowZoom', label: 'Grupuj lokale z daleka' },
];

function ManeuverIcon({ maneuver }: { maneuver: string }) {
  const m = maneuver.toUpperCase();
  if (m.includes('LEFT')) {
    return (
      <CornerUpLeft
        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (m.includes('RIGHT')) {
    return (
      <CornerUpRight
        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (m.includes('UTURN')) {
    return (
      <RotateCcw
        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (m.includes('STRAIGHT') || m.includes('DEPART')) {
    return (
      <ArrowUp
        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
        aria-hidden="true"
      />
    );
  }
  return (
    <ArrowRight
      className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
      aria-hidden="true"
    />
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${
        checked ? 'bg-blue-700 dark:bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export function RoutesPanel({
  origin,
  destination,
  intermediates,
  travelMode,
  modifiers,
  routeInfo,
  isComputing,
  routeError,
  mapBounds,
  onChangeOriginText,
  onSelectOriginPrediction,
  onUseMyLocationAsOrigin,
  isLocating,
  onChangeDestinationText,
  onSelectDestinationPrediction,
  onAddIntermediate,
  onRemoveIntermediate,
  onChangeIntermediateText,
  onSelectIntermediatePrediction,
  onSwapEndpoints,
  onChangeTravelMode,
  onChangeModifiers,
  onComputeRoute,
  onClearRoute,
  onFocusLocation,
  onApplyPresetRoute,
  mapType,
  onChangeMapType,
  layers,
  onToggleLayer,
  visibility,
  onToggleVisibility,
}: RoutesPanelProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);

  const presets = useMemo<PresetRouteDefinition[]>(() => {
    const waw = HUBS.find((h) => h.city === 'Warszawa') ?? HUBS[0];
    const strykow =
      HUBS.find((h) => h.city.includes('Stryków') || h.city.includes('Łódź')) ?? HUBS[1];
    const krk = HUBS.find((h) => h.city === 'Kraków') ?? HUBS[2];
    const krkVenue =
      BREAKFAST_VENUES.find((v) => v.hubId === krk.id) ?? BREAKFAST_VENUES[0];
    const gdn = HUBS.find((h) => h.city === 'Gdańsk') ?? HUBS[3];
    const gdy = HUBS.find((h) => h.city === 'Gdynia') ?? HUBS[4];

    return [
      {
        id: 'waw-str',
        label: `${waw.city} → ${strykow.city}`,
        meta: 'Korytarz centralny · Auto chłodnia',
        origin: { label: waw.name, location: waw.location },
        destination: { label: strykow.name, location: strykow.location },
        mode: 'DRIVING',
      },
      {
        id: 'krk-local',
        label: `${krk.code} → ${krkVenue.district}`,
        meta: 'Zatowarowanie lokalu · Rower e-bike',
        origin: { label: krk.name, location: krk.location },
        destination: { label: krkVenue.name, location: krkVenue.location },
        mode: 'BICYCLING',
      },
      {
        id: 'gdn-gdy',
        label: `${gdn.city} → ${gdy.city}`,
        meta: 'Trasa międzyhubowa · Auto',
        origin: { label: gdn.name, location: gdn.location },
        destination: { label: gdy.name, location: gdy.location },
        mode: 'DRIVING',
      },
    ];
  }, []);

  const canCompute = origin.label.trim().length > 0 && destination.label.trim().length > 0;
  const supportsModifiers = travelMode === 'DRIVING';
  const activeModifiersCount =
    (modifiers.avoidHighways ? 1 : 0) +
    (modifiers.avoidTolls ? 1 : 0) +
    (modifiers.avoidFerries ? 1 : 0);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
        <div
          role="tablist"
          aria-label="Środek transportu"
          className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg"
        >
          {TRAVEL_MODES.map(({ id, label, Icon }) => {
            const isActive = travelMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTravelMode(id)}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <PlaceAutocompleteInput
            value={origin.label}
            onChange={onChangeOriginText}
            onSelectPrediction={onSelectOriginPrediction}
            onSubmitQuery={() => {
              if (canCompute) onComputeRoute();
            }}
            placeholder="Punkt początkowy lub hub"
            ariaLabel="Punkt początkowy trasy"
            locationBias={mapBounds}
            leadingIcon={
              <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 w-4 text-center">
                A
              </span>
            }
            trailingAction={
              <button
                type="button"
                onClick={onUseMyLocationAsOrigin}
                disabled={isLocating}
                title="Użyj mojej lokalizacji"
                aria-label="Użyj mojej lokalizacji jako punktu startowego"
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isLocating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            }
          />

          {intermediates.map((wp, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <div className="flex-1 min-w-0">
                <PlaceAutocompleteInput
                  value={wp.label}
                  onChange={(val) => onChangeIntermediateText(idx, val)}
                  onSelectPrediction={(pred, reset) =>
                    onSelectIntermediatePrediction(idx, pred, reset)
                  }
                  onSubmitQuery={() => {
                    if (canCompute) onComputeRoute();
                  }}
                  placeholder={`Przystanek ${idx + 1}`}
                  ariaLabel={`Przystanek pośredni ${idx + 1}`}
                  locationBias={mapBounds}
                  leadingIcon={
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 w-4 text-center">
                      {idx + 1}
                    </span>
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onRemoveIntermediate(idx)}
                aria-label={`Usuń przystanek ${idx + 1}`}
                className="w-9 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}

          <PlaceAutocompleteInput
            value={destination.label}
            onChange={onChangeDestinationText}
            onSelectPrediction={onSelectDestinationPrediction}
            onSubmitQuery={() => {
              if (canCompute) onComputeRoute();
            }}
            placeholder="Miejsce docelowe lub lokal"
            ariaLabel="Miejsce docelowe trasy"
            locationBias={mapBounds}
            leadingIcon={
              <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100 w-4 text-center">
                B
              </span>
            }
            trailingAction={
              <button
                type="button"
                onClick={onSwapEndpoints}
                title="Zamień start i cel"
                aria-label="Zamień punkt początkowy z docelowym"
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            }
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          {intermediates.length < 3 && travelMode !== 'TRANSIT' ? (
            <button
              type="button"
              onClick={onAddIntermediate}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Dodaj przystanek
            </button>
          ) : (
            <span className="text-slate-400 dark:text-slate-500">
              {travelMode === 'TRANSIT'
                ? 'Przystanki niedostępne dla tranzytu'
                : 'Maks. 3 przystanki'}
            </span>
          )}

          {supportsModifiers && (
            <button
              type="button"
              onClick={() => setOptionsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium whitespace-nowrap cursor-pointer"
            >
              <span>
                Opcje{activeModifiersCount > 0 ? ` (${activeModifiersCount})` : ''}
              </span>
              {optionsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {supportsModifiers && optionsOpen && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={modifiers.avoidHighways}
                onChange={(e) =>
                  onChangeModifiers({ ...modifiers, avoidHighways: e.target.checked })
                }
                className="rounded border-slate-300 dark:border-slate-700 text-blue-700 focus:ring-blue-600"
              />
              Omijaj autostrady
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={modifiers.avoidTolls}
                onChange={(e) =>
                  onChangeModifiers({ ...modifiers, avoidTolls: e.target.checked })
                }
                className="rounded border-slate-300 dark:border-slate-700 text-blue-700 focus:ring-blue-600"
              />
              Omijaj opłaty
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={modifiers.avoidFerries}
                onChange={(e) =>
                  onChangeModifiers({ ...modifiers, avoidFerries: e.target.checked })
                }
                className="rounded border-slate-300 dark:border-slate-700 text-blue-700 focus:ring-blue-600"
              />
              Omijaj promy
            </label>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={!canCompute || isComputing}
            onClick={onComputeRoute}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isComputing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            {isComputing ? 'Obliczanie...' : 'Oblicz trasę'}
          </button>
          {(routeInfo || origin.label || destination.label || intermediates.length > 0) && (
            <button
              type="button"
              onClick={onClearRoute}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Wyczyść
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto karto-scroll divide-y divide-slate-200 dark:divide-slate-800">
        {isComputing ? (
          <div className="p-4 space-y-4 animate-pulse">
            <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-8 rounded bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : routeError ? (
          <div role="alert" className="p-5 text-center space-y-3">
            <p className="text-sm font-medium text-red-700 dark:text-red-400">{routeError}</p>
            {canCompute && (
              <button
                type="button"
                onClick={onComputeRoute}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Ponów obliczanie
              </button>
            )}
          </div>
        ) : routeInfo ? (
          <div>
            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Czas</div>
                <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                  {formatDuration(routeInfo.durationMillis)}
                </div>
              </div>
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Dystans</div>
                <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                  {formatDistance(routeInfo.distanceMeters)}
                </div>
              </div>
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Przyjazd</div>
                <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                  {formatEta(routeInfo.durationMillis)}
                </div>
              </div>
            </div>

            {routeInfo.steps.length > 0 ? (
              <div>
                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    Wskazówki dojazdu
                  </span>
                  <span className="font-mono tabular-nums">
                    {routeInfo.steps.length} {routeInfo.steps.length === 1 ? 'krok' : 'kroków'}
                  </span>
                </div>
                <ol className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {routeInfo.steps.map((step, idx) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        disabled={!step.startLocation}
                        onClick={() => {
                          if (step.startLocation) {
                            onFocusLocation(step.startLocation, 16);
                          }
                        }}
                        className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-default"
                      >
                        <div className="mt-0.5">
                          <ManeuverIcon maneuver={step.maneuver} />
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-snug">
                            {step.instruction || `Odcinek ${idx + 1}`}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {formatDistance(step.distanceMeters)}
                            {step.durationMillis > 0
                              ? ` · ${formatDuration(step.durationMillis)}`
                              : ''}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                Trasa została wyznaczona na mapie. Szczegółowe manewry nie są dostępne dla tego
                odcinka.
              </div>
            )}
          </div>
        ) : (
          <section className="p-4 space-y-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Szybkie trasy sieci
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Wybierz gotowe połączenie między hubem i lokalem lub wpisz własne adresy powyżej.
              </p>
            </div>
            {onApplyPresetRoute && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onApplyPresetRoute(preset.origin, preset.destination, preset.mode)
                    }
                    className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {preset.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {preset.meta}
                      </div>
                    </div>
                    <Route
                      className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {mapType && onChangeMapType && (
          <section className="p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Typ mapy Google
            </h3>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg">
              {MAP_TYPES.map((t) => {
                const active = mapType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeMapType(t.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {layers && onToggleLayer && (
          <section className="p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Warstwy drogowe
            </h3>
            <div className="space-y-3">
              {GOOGLE_LAYER_ROWS.map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.hint}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={layers[row.key]}
                    onChange={() => onToggleLayer(row.key)}
                    label={row.label}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {visibility && onToggleVisibility && (
          <section className="p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Znaczniki sieci Karto
            </h3>
            <div className="space-y-3">
              {NETWORK_LAYER_ROWS.map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-baseline gap-1.5">
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {row.label}
                    </span>
                    {row.count && (
                      <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                        · {row.count}
                      </span>
                    )}
                  </div>
                  <ToggleSwitch
                    checked={visibility[row.key]}
                    onChange={() => onToggleVisibility(row.key)}
                    label={row.label}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="px-4 py-3 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Dane map i tras: Google Maps</span>
          <a
            href="https://www.google.com/intl/pl/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
          >
            Warunki
            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
          <a
            href="https://policies.google.com/privacy?hl=pl&utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
          >
            Prywatność
            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
}
