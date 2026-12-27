import type { LatLng } from '../types/geo';
import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Search,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { BREAKFAST_VENUES, VOIVODESHIPS } from '../data/network';
import type { BreakfastVenue, SelectedEntity } from '../types/maps';
import { formatDistance, haversineDistanceMeters } from '../utils/geo';

interface StoreLocatorSectionProps {
  selectedVoivodeshipId: string | null;
  onChangeVoivodeship: (voivId: string | null) => void;
  selectedEntity: SelectedEntity;
  userLocation: LatLng | null;
  isLocating: boolean;
  onLocateUser: () => void;
  onSelectVenue: (venue: BreakfastVenue) => void;
  onOrderFromVenue: (venue: BreakfastVenue) => void;
  onRouteToVenue: (venue: BreakfastVenue) => void;
  onOpenFullLocator: () => void;
}

/**
 * Interactive MK Express Venue Locator card on the main view:
 * - Always displays a compact preview of available addresses & opening hours
 * - Expands inline with voivodeship, address search, "Otwarte teraz" filter, and map sync
 * - Offers a 1-click jump to the split-screen map + directory workspace
 */
export function StoreLocatorSection({
  selectedVoivodeshipId,
  onChangeVoivodeship,
  selectedEntity,
  userLocation,
  isLocating,
  onLocateUser,
  onSelectVenue,
  onOrderFromVenue,
  onRouteToVenue,
  onOpenFullLocator,
}: StoreLocatorSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const items = useMemo(() => {
    const list = BREAKFAST_VENUES.filter(
      (v) => !selectedVoivodeshipId || v.voivodeshipId === selectedVoivodeshipId
    )
      .filter((v) => !onlyOpen || v.isOpen)
      .filter(
        (v) =>
          !normalizedQuery ||
          `${v.code} ${v.name} ${v.city} ${v.district} ${v.address} ${v.postalCode} ${v.voivodeshipName}`
            .toLowerCase()
            .includes(normalizedQuery)
      )
      .map((venue) => ({
        venue,
        distanceMeters: userLocation
          ? haversineDistanceMeters(userLocation, venue.location)
          : null,
      }));

    if (userLocation) {
      list.sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
    }
    return list;
  }, [normalizedQuery, onlyOpen, selectedVoivodeshipId, userLocation]);

  const displayed = expanded ? items.slice(0, 18) : items.slice(0, 3);

  return (
    <section
      id="lokalizator-sekcja"
      aria-label="Lokalizator lokali MK Express"
      className="mk-card rounded-[22px] p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl mk-bronze-btn flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-[#F0CF89]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#261A11] dark:text-[#F6ECDC] leading-tight">
              Lokalizator lokali MK Express · Adresy i godziny otwarcia
            </h2>
            <p className="text-xs text-[#6E5640] dark:text-[#C5B097] mt-0.5">
              Kliknij lokal, aby pokazać go na mapie powyżej, sprawdzić godziny pracy lub wyznaczyć trasę
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFullLocator}
            className="h-9 px-3 rounded-full border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FAF6F0] dark:bg-[#140E0A] hover:border-[#C89A4B] text-xs font-semibold text-[#4F3B2A] dark:text-[#DECBAE] whitespace-nowrap cursor-pointer"
          >
            Widok z mapą
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="h-9 px-3.5 rounded-full mk-gold-btn text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>{expanded ? 'Zwiń listę' : `Wszystkie adresy (${items.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Filters when expanded */}
      {expanded && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
          <div className="sm:col-span-5 flex items-center h-9 px-3 gap-2 rounded-xl border border-[#E2D3BC] dark:border-[#423123] bg-[#FFFDFA] dark:bg-[#1C140F] focus-within:border-[#B8873D]">
            <Search className="w-3.5 h-3.5 text-[#9A7F62] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Szukaj ulicy, miasta, dzielnicy, kodu..."
              aria-label="Szukaj lokalu MK Express"
              className="flex-1 min-w-0 bg-transparent text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedVoivodeshipId ?? ''}
              onChange={(e) => onChangeVoivodeship(e.target.value || null)}
              aria-label="Filtruj województwo"
              className="w-full h-9 px-2.5 rounded-xl border border-[#E2D3BC] dark:border-[#423123] bg-[#FFFDFA] dark:bg-[#1C140F] text-xs font-medium text-[#261A11] dark:text-[#F6ECDC] focus:outline-none focus:border-[#B8873D] cursor-pointer"
            >
              <option value="">Cała Polska (16 woj.)</option>
              {VOIVODESHIPS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={onlyOpen}
              onClick={() => setOnlyOpen((prev) => !prev)}
              className={`flex-1 h-9 px-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                onlyOpen
                  ? 'bg-emerald-700 text-white border-emerald-600'
                  : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#4F3B2A] dark:text-[#DECBAE]'
              }`}
            >
              Otwarte teraz
            </button>
            <button
              type="button"
              onClick={onLocateUser}
              disabled={isLocating}
              title="Sortuj od mojej lokalizacji GPS"
              aria-label="Sortuj od mojej lokalizacji GPS"
              className="w-9 h-9 rounded-xl border border-[#E2D3BC] dark:border-[#423123] bg-[#FAF6F0] dark:bg-[#140E0A] text-[#9A6E2A] dark:text-[#E2C17A] inline-flex items-center justify-center shrink-0 cursor-pointer hover:border-[#C89A4B]"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Venue address & opening-hours cards */}
      {displayed.length === 0 ? (
        <div className="py-4 text-center text-xs text-[#7D644B] dark:text-[#B49D83]">
          Brak lokali spełniających wybrane kryteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {displayed.map(({ venue, distanceMeters }) => {
            const isSelected =
              selectedEntity?.kind === 'venue' && selectedEntity.id === venue.id;
            return (
              <div
                key={venue.id}
                className={`rounded-2xl border p-3 flex flex-col justify-between gap-2.5 transition-all ${
                  isSelected
                    ? 'bg-[#F3E7D2] dark:bg-[#2A1E15] border-[#C89A4B] ring-1 ring-[#C89A4B]/30'
                    : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E7DAC7] dark:border-[#3B2C20] hover:border-[#C89A4B]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectVenue(venue)}
                  className="text-left space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        venue.isOpen
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          venue.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      />
                      {venue.isOpen ? 'Otwarty' : 'Przerwa'}
                    </span>
                    <span className="font-mono tabular-nums text-[10.5px] font-bold text-[#8C6222] dark:text-[#E2C17A]">
                      {distanceMeters !== null
                        ? formatDistance(distanceMeters)
                        : `${venue.expressEtaMinutes} min`}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                    {venue.city} — {venue.district}
                  </div>

                  <div className="flex items-start gap-1.5 text-[11px] text-[#4F3B2A] dark:text-[#DECBAE]">
                    <MapPin
                      className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="leading-snug">
                      {venue.address}, {venue.postalCode} {venue.city}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10.5px] font-mono tabular-nums text-[#6E5640] dark:text-[#C5B097]">
                    <Clock className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0" aria-hidden="true" />
                    <span>
                      Pn–Pt {venue.hours} · Sb–Nd {venue.weekendHours}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 pt-2 border-t border-[#E7DAC7]/80 dark:border-[#33251B]">
                  <button
                    type="button"
                    onClick={() => onSelectVenue(venue)}
                    className="px-2.5 py-1 rounded-lg border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FFFDFA] dark:bg-[#1E1610] text-[10.5px] font-semibold text-[#4F3B2A] dark:text-[#DECBAE] hover:border-[#C89A4B] cursor-pointer"
                  >
                    Na mapie
                  </button>
                  <button
                    type="button"
                    onClick={() => onRouteToVenue(venue)}
                    className="px-2.5 py-1 rounded-lg border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FFFDFA] dark:bg-[#1E1610] text-[10.5px] font-semibold text-[#4F3B2A] dark:text-[#DECBAE] hover:border-[#C89A4B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                    <span>Trasa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderFromVenue(venue)}
                    className="ml-auto px-2.5 py-1 rounded-lg mk-bronze-btn text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShoppingBag className="w-3 h-3 text-[#E5C785]" aria-hidden="true" />
                    <span>Zamów</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {expanded && items.length > 18 && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onOpenFullLocator}
            className="text-xs font-bold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
          >
            Wyświetlono 18 z {items.length} — otwórz pełną listę z mapą ({items.length})
          </button>
        </div>
      )}
    </section>
  );
}
