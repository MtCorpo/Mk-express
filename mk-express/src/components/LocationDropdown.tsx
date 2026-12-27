import type { LatLng } from '../types/geo';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Coffee,
  Globe2,
  MapPin,
  Navigation,
  Search,
  X,
} from 'lucide-react';
import {
  BREAKFAST_VENUES,
  HUBS,
  VOIVODESHIPS,
  VOIVODESHIP_BY_ID,
} from '../data/network';
import type { BreakfastVenue, HubLocation, SelectedEntity } from '../types/maps';
import { formatDistance, haversineDistanceMeters } from '../utils/geo';

interface LocationDropdownProps {
  selectedVoivodeshipId: string | null;
  selectedEntity: SelectedEntity;
  totalCouriers: number;
  userLocation?: LatLng | null;
  onSelectPoland: () => void;
  onSelectVoivodeship: (voivId: string) => void;
  onSelectHub: (hub: HubLocation) => void;
  onSelectVenue: (venue: BreakfastVenue) => void;
}

/**
 * Metallic gold-bronze MK Express location selector directly on the map.
 * Automatically expands the active/nearest voivodeship AND its hubs + breakfast venues
 * immediately on click so users see hubs & locales right away without deep drilling.
 */
export function LocationDropdown({
  selectedVoivodeshipId,
  selectedEntity,
  totalCouriers,
  userLocation,
  onSelectPoland,
  onSelectVoivodeship,
  onSelectHub,
  onSelectVenue,
}: LocationDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expandedVoivId, setExpandedVoivId] = useState<string | null>(
    selectedVoivodeshipId ?? VOIVODESHIPS[0].id
  );
  const [expandedHubIds, setExpandedHubIds] = useState<string[]>(() =>
    HUBS.filter((h) => h.voivodeshipId === (selectedVoivodeshipId ?? VOIVODESHIPS[0].id)).map(
      (h) => h.id
    )
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const expandVoivWithHubs = (voivId: string) => {
    setExpandedVoivId(voivId);
    const hubsInVoiv = HUBS.filter((h) => h.voivodeshipId === voivId).map((h) => h.id);
    setExpandedHubIds(hubsInVoiv);
  };

  useEffect(() => {
    if (selectedVoivodeshipId) {
      expandVoivWithHubs(selectedVoivodeshipId);
    }
  }, [selectedVoivodeshipId]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const nearestVoivId = useMemo(() => {
    if (!userLocation) return VOIVODESHIPS[0].id;
    let best = VOIVODESHIPS[0];
    let bestDist = Infinity;
    for (const v of VOIVODESHIPS) {
      const d = haversineDistanceMeters(userLocation, v.center);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best.id;
  }, [userLocation]);

  const nearbyQuickList = useMemo(() => {
    if (!userLocation) return null;
    const nearestVenues = BREAKFAST_VENUES.map((v) => ({
      venue: v,
      dist: haversineDistanceMeters(userLocation, v.location),
    }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);

    const nearestHub = HUBS.map((h) => ({
      hub: h,
      dist: haversineDistanceMeters(userLocation, h.location),
    })).sort((a, b) => a.dist - b.dist)[0];

    return { nearestHub, nearestVenues };
  }, [userLocation]);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        // Automatically expand active or nearest voivodeship together with its hubs & locales
        const targetVoiv = selectedVoivodeshipId ?? nearestVoivId;
        expandVoivWithHubs(targetVoiv);
        window.setTimeout(() => inputRef.current?.focus(), 20);
      }
      return next;
    });
  };

  const currentTriggerLabel = useMemo(() => {
    if (selectedEntity?.kind === 'hub') {
      const h = HUBS.find((item) => item.id === selectedEntity.id);
      if (h) return `${h.code} · ${h.city}`;
    }
    if (selectedEntity?.kind === 'venue') {
      const v = BREAKFAST_VENUES.find((item) => item.id === selectedEntity.id);
      if (v) return `${v.city} — ${v.district}`;
    }
    if (selectedVoivodeshipId) {
      const voiv = VOIVODESHIP_BY_ID[selectedVoivodeshipId];
      if (voiv) return `Woj. ${voiv.name.toLowerCase()}`;
    }
    return 'MK Express';
  }, [selectedEntity, selectedVoivodeshipId]);

  const normalizedQuery = query.trim().toLowerCase();

  const searchMatches = useMemo(() => {
    if (!normalizedQuery) return null;
    const matchedHubs = HUBS.filter((h) =>
      `${h.code} ${h.name} ${h.city} ${h.address} ${h.postalCode} ${h.zoneLabel} ${h.voivodeshipName}`
        .toLowerCase()
        .includes(normalizedQuery)
    ).slice(0, 12);
    const matchedVenues = BREAKFAST_VENUES.filter((v) =>
      `${v.code} ${v.name} ${v.city} ${v.district} ${v.address} ${v.postalCode} ${v.voivodeshipName}`
        .toLowerCase()
        .includes(normalizedQuery)
    ).slice(0, 18);
    return { matchedHubs, matchedVenues };
  }, [normalizedQuery]);

  const toggleHub = (hubId: string) => {
    setExpandedHubIds((prev) =>
      prev.includes(hubId) ? prev.filter((id) => id !== hubId) : [...prev, hubId]
    );
  };

  return (
    <div ref={containerRef} className="relative pointer-events-auto">
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`h-9 px-3.5 rounded-full border shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center gap-2 max-w-[215px] sm:max-w-[290px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89A4B] ${
          open
            ? 'mk-bronze-btn'
            : 'bg-[#FFFDFA] dark:bg-[#1C140F] border-[#DFD0B8] dark:border-[#4A3728] hover:border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
        }`}
      >
        <MapPin
          className={`w-3.5 h-3.5 shrink-0 ${
            open ? 'text-[#F0CF89]' : 'text-[#9A6E2A] dark:text-[#E2C17A]'
          }`}
          aria-hidden="true"
        />
        <span className="text-xs font-bold tracking-tight truncate">{currentTriggerLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#E5C785]' : 'text-[#8A7055] dark:text-[#C5B097]'
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Lokalizacje MK Express — rozwinięte huby i lokale śniadaniowe"
          className="absolute left-0 top-[calc(100%+6px)] w-[min(92vw,376px)] max-h-[min(68dvh,490px)] flex flex-col rounded-2xl mk-card shadow-[0_20px_48px_-14px_rgba(36,23,15,0.36)] overflow-hidden z-40"
        >
          {/* Search header */}
          <div className="p-2.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] space-y-2 shrink-0 bg-[#FAF6F0] dark:bg-[#140E0A]">
            <div className="flex items-center h-9 px-2.5 gap-2 rounded-xl border border-[#E2D3BC] dark:border-[#463426] bg-[#FFFDFA] dark:bg-[#1C140F] focus-within:border-[#B8873D]">
              <Search className="w-3.5 h-3.5 text-[#9A7F62] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Szukaj miasta, hubu lub lokalu..."
                aria-label="Filtruj listę lokalizacji"
                className="flex-1 min-w-0 bg-transparent text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Wyczyść filtr"
                  className="text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectPoland();
                setOpen(false);
              }}
              className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                selectedVoivodeshipId === null && !selectedEntity
                  ? 'bg-[#EFE3CE] dark:bg-[#2F2217] text-[#6E4914] dark:text-[#F0CF89] font-semibold'
                  : 'hover:bg-[#F3E9D8] dark:hover:bg-[#241A12] text-[#4F3B2A] dark:text-[#DECBAE] font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Globe2 className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0" aria-hidden="true" />
                <span className="truncate">Cała Polska · 16 województw</span>
              </span>
              <span className="font-mono tabular-nums text-[10.5px] opacity-85 whitespace-nowrap shrink-0">
                {HUBS.length}H · {BREAKFAST_VENUES.length}L · {totalCouriers}K
              </span>
            </button>
          </div>

          {/* Scrollable auto-expanded tree */}
          <div className="flex-1 min-h-0 overflow-y-auto karto-scroll">
            {/* Instant "Nearest to your GPS" quick bar when geolocation is known */}
            {!searchMatches && nearbyQuickList && (
              <div className="p-2.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FBF7F1] dark:bg-[#19120D] space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A6E2A] dark:text-[#E2C17A]">
                  <Navigation className="w-3 h-3" aria-hidden="true" />
                  <span>Najbliżej Twojej lokalizacji</span>
                </div>
                {nearbyQuickList.nearestHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectHub(nearbyQuickList.nearestHub.hub);
                      setOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#FFFDFA] dark:bg-[#221811] border border-[#E7DAC7] dark:border-[#3E2F23] hover:border-[#C89A4B] flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0 text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC]">
                      <Building2 className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0" />
                      <span className="truncate">{nearbyQuickList.nearestHub.hub.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[10px] font-bold text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                      {formatDistance(nearbyQuickList.nearestHub.dist)}
                    </span>
                  </button>
                )}
                <div className="space-y-0.5">
                  {nearbyQuickList.nearestVenues.map(({ venue, dist }) => (
                    <button
                      key={venue.id}
                      type="button"
                      onClick={() => {
                        onSelectVenue(venue);
                        setOpen(false);
                      }}
                      className="w-full px-2.5 py-1 rounded-lg hover:bg-[#F3E9D8] dark:hover:bg-[#261B13] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] text-[#3B281A] dark:text-[#E5D7C4]">
                        <Coffee className="w-3 h-3 text-[#B38237] dark:text-[#E2C17A] shrink-0" />
                        <span className="truncate">
                          {venue.city} — {venue.district}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-[#7D644B] dark:text-[#B49D83] shrink-0">
                        {formatDistance(dist)} · ~{venue.expressEtaMinutes}m
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchMatches ? (
              searchMatches.matchedHubs.length === 0 && searchMatches.matchedVenues.length === 0 ? (
                <div className="p-5 text-center text-xs text-[#7D644B] dark:text-[#B49D83]">
                  Brak hubów ani lokali pasujących do „{query}”.
                </div>
              ) : (
                <div className="divide-y divide-[#EFE5D7] dark:divide-[#33251B]">
                  {searchMatches.matchedHubs.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#9A7F62] bg-[#FAF6F0] dark:bg-[#140E0A]">
                        Huby ({searchMatches.matchedHubs.length})
                      </div>
                      {searchMatches.matchedHubs.map((hub) => (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => {
                            onSelectHub(hub);
                            setOpen(false);
                          }}
                          className="w-full px-3 py-2 flex items-start justify-between gap-2 text-left hover:bg-[#F6EFE4] dark:hover:bg-[#261B13] transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <Building2
                              className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC] truncate">
                                {hub.name}
                              </div>
                              <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate">
                                {hub.address}, {hub.city} · {hub.hours}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[10.5px] text-[#8A7055] shrink-0">
                            3 lok.
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchMatches.matchedVenues.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#9A7F62] bg-[#FAF6F0] dark:bg-[#140E0A]">
                        Lokale MK Express ({searchMatches.matchedVenues.length})
                      </div>
                      {searchMatches.matchedVenues.map((venue) => (
                        <button
                          key={venue.id}
                          type="button"
                          onClick={() => {
                            onSelectVenue(venue);
                            setOpen(false);
                          }}
                          className="w-full px-3 py-2 flex items-start justify-between gap-2 text-left hover:bg-[#F6EFE4] dark:hover:bg-[#261B13] transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <Coffee
                              className="w-3.5 h-3.5 text-[#B38237] dark:text-[#E2C17A] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[#261A11] dark:text-[#F6ECDC] truncate">
                                {venue.city} — {venue.district}
                              </div>
                              <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate">
                                {venue.address} · {venue.hours}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[10.5px] font-semibold text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                            {venue.expressEtaMinutes} min
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            ) : (
              <ul className="divide-y divide-[#EFE5D7] dark:divide-[#33251B]">
                {VOIVODESHIPS.map((voiv) => {
                  const voivHubs = HUBS.filter((h) => h.voivodeshipId === voiv.id);
                  const voivVenueCount = voivHubs.length * 3;
                  const isExpanded = expandedVoivId === voiv.id;
                  const isSelected = selectedVoivodeshipId === voiv.id;

                  return (
                    <li key={voiv.id}>
                      <div
                        className={`flex items-center justify-between gap-1 px-2 py-1.5 transition-colors ${
                          isSelected || isExpanded
                            ? 'bg-[#F3E9D8]/80 dark:bg-[#2A1E15]'
                            : 'hover:bg-[#FAF5EC] dark:hover:bg-[#231912]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (isExpanded) {
                              setExpandedVoivId(null);
                            } else {
                              expandVoivWithHubs(voiv.id);
                            }
                          }}
                          aria-label={`Rozwiń województwo ${voiv.name}`}
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer shrink-0"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectVoivodeship(voiv.id);
                            expandVoivWithHubs(voiv.id);
                          }}
                          className="flex-1 min-w-0 flex items-center justify-between gap-2 py-1 pr-1.5 text-left cursor-pointer"
                        >
                          <span
                            className={`text-xs truncate ${
                              isSelected || isExpanded
                                ? 'font-bold text-[#6E4914] dark:text-[#F0CF89]'
                                : 'font-medium text-[#261A11] dark:text-[#F6ECDC]'
                            }`}
                          >
                            {voiv.name}
                          </span>
                          <span className="font-mono tabular-nums text-[10.5px] text-[#7D644B] dark:text-[#B49D83] whitespace-nowrap shrink-0">
                            {voivHubs.length}H · {voivVenueCount}L
                          </span>
                        </button>
                      </div>

                      {isExpanded && (
                        <ul className="bg-[#FAF6F0] dark:bg-[#150F0A] border-t border-[#EFE5D7] dark:border-[#33251B] divide-y divide-[#EFE5D7]/70 dark:divide-[#2D2017]">
                          {voivHubs.map((hub) => {
                            const hubVenues = BREAKFAST_VENUES.filter((v) => v.hubId === hub.id);
                            const hubOpen = expandedHubIds.includes(hub.id);
                            const isHubSelected =
                              selectedEntity?.kind === 'hub' && selectedEntity.id === hub.id;

                            return (
                              <li key={hub.id}>
                                <div
                                  className={`flex items-center gap-1 pl-5 pr-2.5 py-1.5 ${
                                    isHubSelected
                                      ? 'bg-[#EFE2CB] dark:bg-[#322419]'
                                      : 'hover:bg-[#F3E9D8]/70 dark:hover:bg-[#231912]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleHub(hub.id)}
                                    aria-label={`Pokaż lokale dla ${hub.name}`}
                                    className="w-5 h-5 inline-flex items-center justify-center rounded text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer shrink-0"
                                  >
                                    {hubOpen ? (
                                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3" aria-hidden="true" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectHub(hub);
                                      setOpen(false);
                                    }}
                                    className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left py-0.5 cursor-pointer"
                                  >
                                    <span className="inline-flex items-center gap-1.5 min-w-0">
                                      <Building2
                                        className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span className="text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC] truncate">
                                        {hub.city}
                                        {hub.tier === 'central' ? ' (Krajowy)' : ''}
                                      </span>
                                    </span>
                                    <span className="font-mono tabular-nums text-[10px] text-[#8A7055] dark:text-[#B49D83] whitespace-nowrap shrink-0">
                                      {hub.code}
                                    </span>
                                  </button>
                                </div>

                                {hubOpen && (
                                  <ul className="pl-11 pr-2.5 py-1 space-y-0.5 bg-[#FFFDFA] dark:bg-[#1C140F]">
                                    {hubVenues.map((venue) => {
                                      const isVenueSelected =
                                        selectedEntity?.kind === 'venue' &&
                                        selectedEntity.id === venue.id;
                                      return (
                                        <li key={venue.id}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onSelectVenue(venue);
                                              setOpen(false);
                                            }}
                                            className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                              isVenueSelected
                                                ? 'bg-[#F3E7D2] text-[#6E4914] dark:bg-[#322419] dark:text-[#F0CF89] font-semibold'
                                                : 'text-[#4F3B2A] dark:text-[#D5C1A8] hover:bg-[#FAF4E8] dark:hover:bg-[#261B13]'
                                            }`}
                                          >
                                            <span className="inline-flex items-start gap-1.5 min-w-0">
                                              <Coffee
                                                className="w-3 h-3 text-[#B38237] dark:text-[#E2C17A] mt-0.5 shrink-0"
                                                aria-hidden="true"
                                              />
                                              <span className="min-w-0">
                                                <span className="block text-[11px] font-semibold truncate">
                                                  {venue.district} · {venue.address}
                                                </span>
                                                <span className="block text-[9.5px] text-[#7D644B] dark:text-[#B49D83] font-mono tabular-nums">
                                                  Pn–Pt {venue.hours} · Sb–Nd {venue.weekendHours}
                                                </span>
                                              </span>
                                            </span>
                                            <span className="font-mono tabular-nums text-[10px] text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                                              ~{venue.expressEtaMinutes} min
                                            </span>
                                          </button>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
