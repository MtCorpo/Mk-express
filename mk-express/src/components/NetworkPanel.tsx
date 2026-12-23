import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Building2,
  Clock,
  Coffee,
  Crosshair,
  Droplets,
  Loader2,
  MapPin,
  Navigation,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  BREAKFAST_VENUES,
  HUBS,
  HUB_BY_ID,
  VENUE_BY_ID,
  VOIVODESHIPS,
} from '../data/network';
import type {
  BreakfastVenue,
  CourierUnit,
  HubLocation,
  SelectedEntity,
} from '../types/maps';
import { formatCoords, formatDistance, haversineDistanceMeters } from '../utils/geo';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

type EntityFilter = 'venues' | 'all' | 'hubs' | 'couriers';

interface NetworkPanelProps {
  selectedVoivodeshipId: string | null;
  onChangeVoivodeship: (voivId: string | null) => void;
  couriers: CourierUnit[];
  selectedEntity: SelectedEntity;
  userLocation?: google.maps.LatLngLiteral | null;
  isLocating?: boolean;
  mapBounds?: google.maps.LatLngBoundsLiteral;
  onLocateUser?: () => void;
  onResolveAddress?: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => Promise<{ label: string; location?: google.maps.LatLngLiteral }>;
  onSelectHub: (hub: HubLocation) => void;
  onSelectVenue: (venue: BreakfastVenue) => void;
  onSelectCourier: (courier: CourierUnit) => void;
  onClearSelection: () => void;
  onOrderFromPoint: (source: { kind: 'hub' | 'venue'; id: string }) => void;
  onConfigureWaterForHub: (hub: HubLocation) => void;
  onRouteFromLocation: (label: string, location: google.maps.LatLngLiteral) => void;
  onRouteToLocation: (label: string, location: google.maps.LatLngLiteral) => void;
}

export function NetworkPanel({
  selectedVoivodeshipId,
  onChangeVoivodeship,
  couriers,
  selectedEntity,
  userLocation,
  isLocating = false,
  mapBounds,
  onLocateUser,
  onResolveAddress,
  onSelectHub,
  onSelectVenue,
  onSelectCourier,
  onClearSelection,
  onOrderFromPoint,
  onConfigureWaterForHub,
  onRouteFromLocation,
  onRouteToLocation,
}: NetworkPanelProps) {
  const [filter, setFilter] = useState<EntityFilter>('venues');
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [refInput, setRefInput] = useState('');
  const [refPoint, setRefPoint] = useState<{
    label: string;
    location: google.maps.LatLngLiteral;
  } | null>(null);

  const activeAnchor = refPoint?.location ?? userLocation ?? null;

  const scopedHubs = useMemo(
    () =>
      selectedVoivodeshipId
        ? HUBS.filter((h) => h.voivodeshipId === selectedVoivodeshipId)
        : HUBS,
    [selectedVoivodeshipId]
  );

  const scopedVenues = useMemo(
    () =>
      selectedVoivodeshipId
        ? BREAKFAST_VENUES.filter((v) => v.voivodeshipId === selectedVoivodeshipId)
        : BREAKFAST_VENUES,
    [selectedVoivodeshipId]
  );

  const scopedCouriers = useMemo(
    () =>
      selectedVoivodeshipId
        ? couriers.filter((c) => c.voivodeshipId === selectedVoivodeshipId)
        : couriers,
    [couriers, selectedVoivodeshipId]
  );

  const availableCouriersCount = useMemo(
    () => scopedCouriers.filter((c) => c.status === 'Dostępny').length,
    [scopedCouriers]
  );

  const q = query.trim().toLowerCase();

  const filteredHubs = useMemo(() => {
    const base = scopedHubs
      .filter(
        (h) =>
          !q ||
          `${h.code} ${h.name} ${h.city} ${h.address} ${h.postalCode} ${h.zoneLabel} ${h.voivodeshipName}`
            .toLowerCase()
            .includes(q)
      )
      .map((h) => ({
        hub: h,
        distanceMeters: activeAnchor ? haversineDistanceMeters(activeAnchor, h.location) : null,
      }));
    if (activeAnchor) {
      base.sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
    }
    return base;
  }, [activeAnchor, q, scopedHubs]);

  const filteredVenues = useMemo(() => {
    const base = scopedVenues
      .filter((v) => (!onlyOpen || v.isOpen))
      .filter(
        (v) =>
          !q ||
          `${v.code} ${v.name} ${v.city} ${v.district} ${v.address} ${v.postalCode} ${v.specialty} ${v.voivodeshipName}`
            .toLowerCase()
            .includes(q)
      )
      .map((v) => ({
        venue: v,
        distanceMeters: activeAnchor ? haversineDistanceMeters(activeAnchor, v.location) : null,
      }));
    if (activeAnchor) {
      base.sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
    }
    return base;
  }, [activeAnchor, onlyOpen, q, scopedVenues]);

  const filteredCouriers = useMemo(
    () =>
      scopedCouriers.filter(
        (c) =>
          !q ||
          `${c.code} ${c.name} ${c.city} ${c.vehicle} ${c.status}`
            .toLowerCase()
            .includes(q)
      ),
    [scopedCouriers, q]
  );

  // Detail view for selected entity
  if (selectedEntity) {
    if (selectedEntity.kind === 'hub') {
      const hub = HUB_BY_ID[selectedEntity.id];
      if (hub) {
        const childVenues = BREAKFAST_VENUES.filter((v) => v.hubId === hub.id);
        const hubCouriers = couriers.filter((c) => c.hubId === hub.id);
        return (
          <div className="flex flex-col h-full min-h-0 bg-[#FFFDFA] dark:bg-[#18110C]">
            <div className="px-4 py-2.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D4632] dark:text-[#DECBAE] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                Wróć do listy lokali
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                {hub.code}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto karto-scroll pb-6">
              <div className="p-4 space-y-2 border-b border-[#EFE5D7] dark:border-[#3A2B1F]">
                <div className="text-xs text-[#9A6E2A] dark:text-[#E2C17A] font-bold">
                  {hub.tier === 'central' ? 'Hub dystrybucyjny krajowy' : 'Hub regionalny MK Express'} · Woj.{' '}
                  {hub.voivodeshipName.toLowerCase()}
                </div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-[#261A11] dark:text-[#F6ECDC]">
                  {hub.name}
                </h2>
                <p className="text-xs font-semibold text-[#4F3B2A] dark:text-[#E5D7C4] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0" aria-hidden="true" />
                  <span>
                    {hub.address}, {hub.postalCode} {hub.city} ({hub.zoneLabel})
                  </span>
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-[#6E5640] dark:text-[#C5B097]">
                  <span>Pn–Pt: {hub.hours}</span>
                  <span>Sb–Nd: {hub.weekendHours}</span>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOrderFromPoint({ kind: 'hub', id: hub.id })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold mk-bronze-btn rounded-xl transition-all whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
                    Zamów z hubu
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfigureWaterForHub(hub)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FAF6F0] dark:bg-[#140E0A] text-[#4F3B2A] dark:text-[#DECBAE] hover:border-[#C89A4B] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Droplets className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                    Woda
                  </button>
                  <button
                    type="button"
                    onClick={() => onRouteToLocation(hub.name, hub.location)}
                    title="Wyznacz trasę do hubu"
                    aria-label="Wyznacz trasę do hubu"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FAF6F0] dark:bg-[#140E0A] text-[#4F3B2A] dark:text-[#DECBAE] hover:border-[#C89A4B] transition-colors shrink-0 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#EFE5D7] dark:divide-[#3A2B1F] border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0]/70 dark:bg-[#140E0A]/70">
                <div className="px-3.5 py-2.5">
                  <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Strefa</div>
                  <div className="font-mono tabular-nums text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] mt-0.5">
                    {formatDistance(hub.deliveryRadiusMeters)}
                  </div>
                </div>
                <div className="px-3.5 py-2.5">
                  <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Zapas wody</div>
                  <div className="font-mono tabular-nums text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] mt-0.5">
                    {hub.waterStockCrates} skrz.
                  </div>
                </div>
                <div className="px-3.5 py-2.5">
                  <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Ekspres</div>
                  <div className="font-mono tabular-nums text-sm font-bold text-[#8C6222] dark:text-[#E2C17A] mt-0.5">
                    {hub.expressEtaRange}
                  </div>
                </div>
              </div>

              <div className="p-4 border-b border-[#EFE5D7] dark:border-[#3A2B1F] space-y-2.5">
                <h3 className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC]">
                  Podległe lokale MK Express ({childVenues.length})
                </h3>
                <ul className="divide-y divide-[#EFE5D7]/80 dark:divide-[#2D2017]">
                  {childVenues.map((venue) => (
                    <li key={venue.id}>
                      <button
                        type="button"
                        onClick={() => onSelectVenue(venue)}
                        className="w-full py-2.5 flex items-start justify-between gap-2 text-left hover:bg-[#FAF6F0] dark:hover:bg-[#241A12] rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <Coffee
                            className="w-4 h-4 text-[#B38237] dark:text-[#E2C17A] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC] truncate">
                              {venue.district} · {venue.address}
                            </div>
                            <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate">
                              {venue.hours} · {venue.specialty}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#8C6222] dark:text-[#E2C17A] whitespace-nowrap shrink-0">
                          {venue.expressEtaMinutes} min
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC]">
                  Przypisani kurierzy ({hubCouriers.length})
                </h3>
                {hubCouriers.length === 0 ? (
                  <p className="text-xs text-[#7D644B] dark:text-[#B49D83]">
                    Obsługa wspierana przez sąsiednie huby w województwie.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EFE5D7]/80 dark:divide-[#2D2017]">
                    {hubCouriers.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => onSelectCourier(c)}
                          className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[#FAF6F0] dark:hover:bg-[#241A12] rounded px-1.5 -mx-1.5 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#261A11] dark:text-[#F6ECDC] truncate">
                              {c.code} · {c.name}
                            </div>
                            <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83]">
                              {c.vehicle} · {c.status}
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[11px] text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                            ~{c.etaMinutes} min
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="pt-2 text-[11px] font-mono tabular-nums text-[#8A7055] dark:text-[#B49D83]">
                  {formatCoords(hub.location, 5)} · Wydajność {hub.dailyCapacity} zam./dzień
                </div>
              </div>
            </div>
          </div>
        );
      }
    }

    if (selectedEntity.kind === 'venue') {
      const venue = VENUE_BY_ID[selectedEntity.id];
      if (venue) {
        const parentHub = HUB_BY_ID[venue.hubId];
        const distFromAnchor = activeAnchor
          ? haversineDistanceMeters(activeAnchor, venue.location)
          : null;
        return (
          <div className="flex flex-col h-full min-h-0 bg-[#FFFDFA] dark:bg-[#18110C]">
            <div className="px-4 py-2.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D4632] dark:text-[#DECBAE] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                Wróć do listy lokali
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                {venue.code}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-4 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      venue.isOpen
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        venue.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    {venue.isOpen ? 'Otwarty teraz' : 'Przerwa techniczna'}
                  </span>
                  {distFromAnchor !== null && (
                    <span className="font-mono tabular-nums text-xs font-bold text-[#8C6222] dark:text-[#F0CF89]">
                      {formatDistance(distFromAnchor)}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-[#261A11] dark:text-[#F6ECDC]">
                  {venue.name}
                </h2>
                <p className="text-xs font-semibold text-[#4F3B2A] dark:text-[#E5D7C4] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A] shrink-0" aria-hidden="true" />
                  <span>
                    {venue.address}, {venue.postalCode} {venue.city} ({venue.district})
                  </span>
                </p>
                <p className="text-xs text-[#6E5640] dark:text-[#C5B097]">{venue.specialty}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOrderFromPoint({ kind: 'venue', id: venue.id })}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold mk-bronze-btn rounded-xl transition-all whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
                  Zamów z tego lokalu
                </button>
                <button
                  type="button"
                  onClick={() => onRouteToLocation(`${venue.name} (${venue.address})`, venue.location)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FAF6F0] dark:bg-[#140E0A] text-[#4F3B2A] dark:text-[#DECBAE] hover:border-[#C89A4B] transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                  Trasa GPS
                </button>
              </div>

              <dl className="border-t border-[#EFE5D7] dark:border-[#3A2B1F] divide-y divide-[#EFE5D7]/80 dark:divide-[#2D2017] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Adres lokalu</dt>
                  <dd className="font-semibold text-[#261A11] dark:text-[#F6ECDC] text-right">
                    {venue.address}, {venue.postalCode} {venue.city}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Godziny otwarcia (Pn–Pt)</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#8C6222] dark:text-[#F0CF89]">
                    {venue.hours}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Weekend (Sb–Nd)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#261A11] dark:text-[#F6ECDC]">
                    {venue.weekendHours}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Województwo</dt>
                  <dd className="font-medium text-[#261A11] dark:text-[#F6ECDC]">
                    {venue.voivodeshipName}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Strefa ekspres</dt>
                  <dd className="font-mono tabular-nums text-[#261A11] dark:text-[#F6ECDC]">
                    {formatDistance(venue.deliveryRadiusMeters)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Przygotowanie / dostawa</dt>
                  <dd className="font-mono tabular-nums text-[#261A11] dark:text-[#F6ECDC]">
                    {venue.prepMinutes} min · dostawa ~{venue.expressEtaMinutes} min
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Odbiór wody i zwrot szkła</dt>
                  <dd className="text-emerald-700 dark:text-emerald-400 font-semibold">Dostępne</dd>
                </div>
                {parentHub && (
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-[#7D644B] dark:text-[#B49D83]">Hub zaopatrujący</dt>
                    <dd>
                      <button
                        type="button"
                        onClick={() => onSelectHub(parentHub)}
                        className="font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
                      >
                        {parentHub.code} ({parentHub.city})
                      </button>
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Współrzędne</dt>
                  <dd className="font-mono tabular-nums text-[#7D644B] dark:text-[#B49D83]">
                    {formatCoords(venue.location, 5)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        );
      }
    }

    if (selectedEntity.kind === 'courier') {
      const courier = couriers.find((c) => c.id === selectedEntity.id);
      if (courier) {
        const parentHub = HUB_BY_ID[courier.hubId];
        return (
          <div className="flex flex-col h-full min-h-0 bg-[#FFFDFA] dark:bg-[#18110C]">
            <div className="px-4 py-2.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D4632] dark:text-[#DECBAE] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                Wróć do listy lokali
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                {courier.code}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-4 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#9A6E2A] dark:text-[#E2C17A]">
                  Kurier ekspresowy · {courier.status}
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#261A11] dark:text-[#F6ECDC]">
                  {courier.name} — {courier.city}
                </h2>
                <p className="text-xs text-[#6E5640] dark:text-[#C5B097]">
                  {courier.vehicle}
                  {courier.carriesWaterCrates ? ' · Przewóz skrzynek wody do ręki' : ' · Śniadania i napoje ekspres'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onRouteFromLocation(`Kurier ${courier.code}`, courier.location)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold mk-bronze-btn rounded-xl transition-all cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
                Wyznacz trasę od kuriera
              </button>

              <dl className="border-t border-[#EFE5D7] dark:border-[#3A2B1F] divide-y divide-[#EFE5D7]/80 dark:divide-[#2D2017] text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Czas dojazdu w rejonie</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#261A11] dark:text-[#F6ECDC]">
                    ~{courier.etaMinutes} min
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Zrealizowane dziś</dt>
                  <dd className="font-mono tabular-nums text-[#261A11] dark:text-[#F6ECDC]">
                    {courier.completedToday} dostaw
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Abonament wody</dt>
                  <dd className="text-[#4F3B2A] dark:text-[#E5D7C4]">
                    {courier.carriesWaterCrates ? 'Skrzynki i galony' : 'Pojedyncze pakiety'}
                  </dd>
                </div>
                {parentHub && (
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#7D644B] dark:text-[#B49D83]">Hub bazowy</dt>
                    <dd>
                      <button
                        type="button"
                        onClick={() => onSelectHub(parentHub)}
                        className="font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
                      >
                        {parentHub.code} ({parentHub.city})
                      </button>
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#7D644B] dark:text-[#B49D83]">Pozycja GPS</dt>
                  <dd className="font-mono tabular-nums text-[#7D644B] dark:text-[#B49D83]">
                    {formatCoords(courier.location, 5)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        );
      }
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#FFFDFA] dark:bg-[#18110C]">
      {/* Header + KPI strip */}
      <div className="px-4 py-3 border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-gradient-to-r from-[#F7EFE0] to-[#FBF7F0] dark:from-[#241A12] dark:to-[#1C140F] shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-extrabold text-[#261A11] dark:text-[#F6ECDC]">
              Lokalizator lokali MK Express
            </h2>
            <p className="text-[11px] text-[#6E5640] dark:text-[#C5B097]">
              Interaktywna mapa, pełna lista adresów oraz godziny otwarcia
            </p>
          </div>
          <span className="font-mono tabular-nums text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#261A11] text-[#F0CF89]">
            {scopedVenues.length} lokali
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-[#EFE5D7] dark:divide-[#3A2B1F] border-b border-[#EFE5D7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] shrink-0">
        <div className="px-3.5 py-2">
          <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Lokale MK</div>
          <div className="font-mono tabular-nums text-sm font-extrabold text-[#261A11] dark:text-[#F6ECDC]">
            {scopedVenues.length}
          </div>
        </div>
        <div className="px-3.5 py-2">
          <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Huby</div>
          <div className="font-mono tabular-nums text-sm font-extrabold text-[#8C6222] dark:text-[#E2C17A]">
            {scopedHubs.length}
          </div>
        </div>
        <div className="px-3.5 py-2">
          <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83]">Kurierzy</div>
          <div className="font-mono tabular-nums text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
            {availableCouriersCount}/{scopedCouriers.length}
          </div>
        </div>
      </div>

      {/* Search, GPS address sort, voivodeship & open-now filters */}
      <div className="p-3.5 border-b border-[#EFE5D7] dark:border-[#3A2B1F] space-y-2.5 shrink-0">
        {onResolveAddress && (
          <PlaceAutocompleteInput
            value={refInput}
            onChange={(val) => {
              setRefInput(val);
              if (!val.trim()) setRefPoint(null);
            }}
            onSelectPrediction={async (pred, reset) => {
              const res = await onResolveAddress(pred, reset);
              setRefInput(res.label);
              if (res.location) {
                setRefPoint({ label: res.label, location: res.location });
              }
            }}
            placeholder="Wpisz adres lub użyj GPS, aby sortować po odległości..."
            ariaLabel="Sortuj lokale po adresie"
            locationBias={mapBounds}
            trailingAction={
              onLocateUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setRefPoint(null);
                    setRefInput('');
                    onLocateUser();
                  }}
                  disabled={isLocating}
                  title="Moja lokalizacja GPS"
                  aria-label="Sortuj od mojej lokalizacji GPS"
                  className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#9A6E2A] dark:text-[#E2C17A] hover:bg-[#F3E7D2] dark:hover:bg-[#2A1E15] cursor-pointer"
                >
                  {isLocating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : undefined
            }
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="min-w-0">
            <span className="sr-only">Wybierz województwo</span>
            <select
              value={selectedVoivodeshipId ?? ''}
              onChange={(e) => onChangeVoivodeship(e.target.value || null)}
              className="w-full h-9 px-2.5 rounded-xl border border-[#E2D3BC] dark:border-[#423123] bg-[#FFFDFA] dark:bg-[#1C140F] text-xs font-medium text-[#261A11] dark:text-[#F6ECDC] focus:outline-none focus:border-[#B8873D] cursor-pointer"
            >
              <option value="">Cała Polska (16 woj.)</option>
              {VOIVODESHIPS.map((v) => {
                const count = HUBS.filter((h) => h.voivodeshipId === v.id).length;
                return (
                  <option key={v.id} value={v.id}>
                    {v.name} ({count * 3} lok.)
                  </option>
                );
              })}
            </select>
          </label>

          <div className="flex items-center h-9 px-2.5 gap-1.5 rounded-xl border border-[#E2D3BC] dark:border-[#423123] bg-[#FFFDFA] dark:bg-[#1C140F] focus-within:border-[#B8873D]">
            <Search className="w-3.5 h-3.5 text-[#9A7F62] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ulica, miasto, kod..."
              aria-label="Szukaj adresu lub lokalu"
              className="flex-1 min-w-0 bg-transparent text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Typ punktów w lokalizatorze"
            className="flex-1 grid grid-cols-4 gap-1 p-1 bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E7DAC7] dark:border-[#3B2C20] rounded-xl"
          >
            {(
              [
                { id: 'venues', label: 'Lokale' },
                { id: 'all', label: 'Wszystkie' },
                { id: 'hubs', label: 'Huby' },
                { id: 'couriers', label: 'Kurierzy' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'mk-bronze-btn'
                      : 'text-[#6E5640] dark:text-[#C5B097] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={onlyOpen}
            onClick={() => setOnlyOpen((prev) => !prev)}
            className={`px-2.5 h-8 rounded-xl text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              onlyOpen
                ? 'bg-emerald-700 text-white border-emerald-600'
                : 'bg-[#FFFDFA] dark:bg-[#1C140F] border-[#E2D3BC] dark:border-[#423123] text-[#5D4632] dark:text-[#D5C1A8] hover:border-[#C89A4B]'
            }`}
          >
            Otwarte
          </button>
        </div>
      </div>

      {/* Scrollable directory */}
      <div className="flex-1 min-h-0 overflow-y-auto karto-scroll">
        {(filter === 'all' || filter === 'venues') && filteredVenues.length > 0 && (
          <div>
            <div className="px-4 py-2 bg-[#FAF6F0] dark:bg-[#140E0A] border-b border-[#EFE5D7] dark:border-[#3A2B1F] text-[10.5px] font-bold uppercase tracking-wider text-[#8C6222] dark:text-[#E2C17A] flex items-center justify-between sticky top-0 z-10">
              <span>
                Lokale MK Express {activeAnchor ? '· najbliższe' : ''}
              </span>
              <span className="font-mono tabular-nums">{filteredVenues.length}</span>
            </div>
            <ul className="divide-y divide-[#EFE5D7] dark:divide-[#2D2017]">
              {(filter === 'all' && !selectedVoivodeshipId && !q && !activeAnchor
                ? filteredVenues.slice(0, 24)
                : filteredVenues
              ).map(({ venue, distanceMeters }) => (
                <li key={venue.id}>
                  <button
                    type="button"
                    onClick={() => onSelectVenue(venue)}
                    className="w-full px-4 py-2.5 flex items-start justify-between gap-3 text-left hover:bg-[#FAF5EC] dark:hover:bg-[#231912] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Coffee
                        className="w-4 h-4 text-[#B38237] dark:text-[#E2C17A] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                          {venue.city} — {venue.district}
                        </div>
                        <div className="text-[11px] font-medium text-[#4F3B2A] dark:text-[#DECBAE] truncate">
                          {venue.address}, {venue.postalCode} {venue.city}
                        </div>
                        <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83] font-mono tabular-nums flex flex-wrap items-center gap-x-2">
                          <span>Pn–Pt {venue.hours}</span>
                          <span>· Sb–Nd {venue.weekendHours}</span>
                          <span
                            className={`font-sans font-bold ${
                              venue.isOpen
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {venue.isOpen ? 'Otwarty' : 'Przerwa'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      {distanceMeters !== null && (
                        <div className="font-mono tabular-nums text-[11px] font-bold text-[#8C6222] dark:text-[#F0CF89]">
                          {formatDistance(distanceMeters)}
                        </div>
                      )}
                      <div className="inline-flex items-center gap-1 text-[10.5px] font-mono tabular-nums text-[#7D644B] dark:text-[#B49D83]">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {venue.expressEtaMinutes} min
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {filter === 'all' && !selectedVoivodeshipId && !q && !activeAnchor && filteredVenues.length > 24 && (
              <div className="px-4 py-2.5 text-center border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
                <button
                  type="button"
                  onClick={() => setFilter('venues')}
                  className="text-xs font-bold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
                >
                  Pokaż wszystkie {filteredVenues.length} lokali MK Express
                </button>
              </div>
            )}
          </div>
        )}

        {(filter === 'all' || filter === 'hubs') && filteredHubs.length > 0 && (
          <div>
            <div className="px-4 py-2 bg-[#FAF6F0] dark:bg-[#140E0A] border-y border-[#EFE5D7] dark:border-[#3A2B1F] text-[10.5px] font-bold uppercase tracking-wider text-[#8C6222] dark:text-[#E2C17A] flex items-center justify-between sticky top-0 z-10">
              <span>Huby logistyczne</span>
              <span className="font-mono tabular-nums">{filteredHubs.length}</span>
            </div>
            <ul className="divide-y divide-[#EFE5D7] dark:divide-[#2D2017]">
              {filteredHubs.map(({ hub, distanceMeters }) => (
                <li key={hub.id}>
                  <button
                    type="button"
                    onClick={() => onSelectHub(hub)}
                    className="w-full px-4 py-2.5 flex items-start justify-between gap-3 text-left hover:bg-[#FAF5EC] dark:hover:bg-[#231912] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Building2
                        className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                          {hub.name}
                        </div>
                        <div className="text-[11px] font-medium text-[#4F3B2A] dark:text-[#DECBAE] truncate">
                          {hub.address}, {hub.postalCode} {hub.city} ({hub.zoneLabel})
                        </div>
                        <div className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83] font-mono tabular-nums">
                          Pn–Pt {hub.hours} · Sb–Nd {hub.weekendHours}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {distanceMeters !== null && (
                        <div className="font-mono tabular-nums text-[11px] font-bold text-[#8C6222] dark:text-[#F0CF89]">
                          {formatDistance(distanceMeters)}
                        </div>
                      )}
                      <div className="text-[10.5px] font-mono tabular-nums text-[#7D644B] dark:text-[#B49D83]">
                        {hub.expressEtaRange}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(filter === 'all' || filter === 'couriers') && filteredCouriers.length > 0 && (
          <div>
            <div className="px-4 py-2 bg-[#FAF6F0] dark:bg-[#140E0A] border-y border-[#EFE5D7] dark:border-[#3A2B1F] text-[10.5px] font-bold uppercase tracking-wider text-[#8C6222] dark:text-[#E2C17A] flex items-center justify-between sticky top-0 z-10">
              <span>Kurierzy w rejonach</span>
              <span className="font-mono tabular-nums">{filteredCouriers.length}</span>
            </div>
            <ul className="divide-y divide-[#EFE5D7] dark:divide-[#2D2017]">
              {(filter === 'all' && !selectedVoivodeshipId && !q
                ? filteredCouriers.slice(0, 16)
                : filteredCouriers
              ).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCourier(c)}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF5EC] dark:hover:bg-[#231912] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {c.carriesWaterCrates ? (
                        <Truck
                          className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Bike
                          className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC] truncate">
                          {c.code} · {c.name} ({c.city})
                        </div>
                        <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate">
                          {c.vehicle} ·{' '}
                          <span
                            className={
                              c.status === 'Dostępny'
                                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                : 'text-[#9A6E2A] dark:text-[#E2C17A]'
                            }
                          >
                            {c.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-[#8C6222] dark:text-[#E2C17A] shrink-0">
                      ~{c.etaMinutes} min
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {filter === 'all' && !selectedVoivodeshipId && !q && filteredCouriers.length > 16 && (
              <div className="px-4 py-2.5 text-center border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
                <button
                  type="button"
                  onClick={() => setFilter('couriers')}
                  className="text-xs font-bold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
                >
                  Pokaż wszystkich {filteredCouriers.length} kurierów
                </button>
              </div>
            )}
          </div>
        )}

        {filteredHubs.length === 0 && filteredVenues.length === 0 && filteredCouriers.length === 0 && (
          <div className="p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#261A11] dark:text-[#F6ECDC]">
              Brak pasujących lokali lub adresów
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setOnlyOpen(false);
                setFilter('venues');
                onChangeVoivodeship(null);
              }}
              className="text-xs font-bold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
            >
              Wyczyść filtry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
