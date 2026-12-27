import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bike,
  Building2,
  Coffee,
  Crosshair,
  Footprints,
  Globe2,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Navigation,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  Ruler,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { BREAKFAST_VENUES, HUBS, HUB_BY_ID, POLAND_ZOOM, VENUE_BY_ID, VOIVODESHIPS } from '../data/network';
import { POI_POINTS } from '../data/poi';
import {
  computeRoutePoints,
  geocodeAddress,
  osrmProfileForTravelMode,
} from '../services/geocode-osrm';
import type { LatLng } from '../types/geo';
import type {
  BreakfastVenue,
  CameraInfo,
  ComputedRouteInfo,
  CourierUnit,
  DeliveryCoverageResult,
  HubLocation,
  MapFocusCard,
  MapLayersState,
  MapTypeOption,
  MeasurePoint,
  NetworkVisibilityState,
  PoiCategoryId,
  PoiPoint,
  RouteEndpoint,
  RouteModifiersState,
  SelectedEntity,
  ThemeMode,
  TrainingSpot,
  TravelModeOption,
} from '../types/maps';
import { formatDistance, haversineDistanceMeters } from '../utils/geo';
import { LocationDropdown } from './LocationDropdown';
import { MapLeaflet } from './MapLeaflet';

interface MapCanvasProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  mapType: MapTypeOption;
  layers: MapLayersState;
  visibility: NetworkVisibilityState;
  onToggleVisibility: (key: keyof NetworkVisibilityState) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  camera: CameraInfo;
  onCameraChange: (next: CameraInfo) => void;
  selectedVoivodeshipId: string | null;
  selectedEntity: SelectedEntity;
  couriers: CourierUnit[];
  liveCouriersRunning: boolean;
  onToggleLiveCouriers: () => void;
  onSelectPoland: () => void;
  onSelectVoivodeship: (voivId: string) => void;
  onSelectHub: (hub: HubLocation) => void;
  onSelectVenue: (venue: BreakfastVenue) => void;
  onSelectCourier: (courier: CourierUnit) => void;
  coveragePin: DeliveryCoverageResult | null;
  userLocation: LatLng | null;
  isLocating: boolean;
  onLocateUser: () => void;
  measureMode: boolean;
  measurePoints: MeasurePoint[];
  onToggleMeasureMode: () => void;
  onAddMeasurePoint: (location: LatLng) => void;
  onClearMeasure: () => void;
  // Route controller props (OSRM)
  routeOrigin: RouteEndpoint;
  routeDestination: RouteEndpoint;
  routeIntermediates: RouteEndpoint[];
  routeTravelMode: TravelModeOption;
  routeModifiers: RouteModifiersState;
  routeComputeVersion: number;
  routeActive: boolean;
  routeInfo: ComputedRouteInfo | null;
  onRouteStart: () => void;
  onRouteSuccess: (info: ComputedRouteInfo) => void;
  onRouteError: (message: string) => void;
  onMapReady: (map: L.Map | null) => void;
  // Optional MK Express POI & overlay props
  activePois?: PoiCategoryId[];
  onSelectPoi?: (poi: PoiPoint) => void;
  showSidebarToggle?: boolean;
  hideLayerToolbar?: boolean;
  showBottomEtaCard?: boolean;
  nearestEtaLabel?: string;
  routeSummaryLabel?: string;
  feePreviewLabel?: string;
  minimalPhotoChrome?: boolean;
  corporatePinPalette?: boolean;
  hideLegend?: boolean;
  topLeftExtra?: ReactNode;
  onToggleExpandMap?: () => void;
  isMapExpanded?: boolean;
  trainingSpots?: TrainingSpot[];
  selectedTrainingSpotId?: string | null;
  onSelectTrainingSpot?: (spot: TrainingSpot) => void;
  activeInfoCard?: MapFocusCard | null;
  onCloseInfoCard?: () => void;
  onRouteToInfoCard?: (card: MapFocusCard) => void;
  onSetDeliveryToInfoCard?: (card: MapFocusCard) => void;
  onOrderCustomCourierForCard?: (card: MapFocusCard) => void;
  nearbyPulseActive?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Crisp, modern miniature SVG teardrop pin (HTML string for Leaflet divIcon). */
function pinSvg(fill: string, stroke: string, core: string, width: number, height: number): string {
  return `<svg width="${width}" height="${height}" viewBox="0 0 20 26" fill="none" aria-hidden="true" style="filter:drop-shadow(0 2px 4px rgba(32,20,10,0.34))"><path d="M10 1C5.03 1 1 5.03 1 10C1 16.45 8.56 23.62 9.48 24.47C9.77 24.74 10.23 24.74 10.52 24.47C11.44 23.62 19 16.45 19 10C19 5.03 14.97 1 10 1Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><circle cx="10" cy="9.8" r="3.2" fill="${core}"/></svg>`;
}

function divIcon(html: string, width: number, height: number, anchorY = height): L.DivIcon {
  return L.divIcon({
    className: 'mk-leaflet-icon',
    html,
    iconSize: [width, height],
    iconAnchor: [width / 2, anchorY],
  });
}

function serializeEndpoint(ep: RouteEndpoint): string {
  if (ep.location) return `${ep.location.lat.toFixed(6)},${ep.location.lng.toFixed(6)}`;
  if (ep.placeId) return `pid:${ep.placeId}`;
  return ep.label.trim();
}

const POI_SYMBOLS: Record<PoiCategoryId, string> = {
  ladowarki: '⚡',
  muzea: '🏛',
  kina: '🎬',
  restauracje: '🍽',
  hotele: '🏨',
  parkingi: 'P',
};

export function MapCanvas({
  theme,
  onToggleTheme,
  mapType,
  layers,
  visibility,
  onToggleVisibility,
  sidebarOpen,
  onToggleSidebar,
  camera,
  onCameraChange,
  selectedVoivodeshipId,
  selectedEntity,
  couriers,
  liveCouriersRunning,
  onToggleLiveCouriers,
  onSelectPoland,
  onSelectVoivodeship,
  onSelectHub,
  onSelectVenue,
  onSelectCourier,
  coveragePin,
  userLocation,
  isLocating,
  onLocateUser,
  measureMode,
  measurePoints,
  onToggleMeasureMode,
  onAddMeasurePoint,
  onClearMeasure,
  routeOrigin,
  routeDestination,
  routeIntermediates,
  routeTravelMode,
  routeModifiers,
  routeComputeVersion,
  routeActive,
  routeInfo,
  onRouteStart,
  onRouteSuccess,
  onRouteError,
  onMapReady,
  activePois = [],
  onSelectPoi,
  showSidebarToggle = true,
  hideLayerToolbar = false,
  showBottomEtaCard = false,
  nearestEtaLabel = '4 min',
  routeSummaryLabel,
  feePreviewLabel = '4,99 zł',
  minimalPhotoChrome = false,
  corporatePinPalette = false,
  hideLegend = false,
  topLeftExtra,
  onToggleExpandMap,
  isMapExpanded = false,
  trainingSpots = [],
  selectedTrainingSpotId = null,
  onSelectTrainingSpot,
  activeInfoCard = null,
  onCloseInfoCard,
  onRouteToInfoCard,
  onSetDeliveryToInfoCard,
  onOrderCustomCourierForCard,
  nearbyPulseActive = false,
}: MapCanvasProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const routePolylinesRef = useRef<L.Polyline[]>([]);

  // Callbacki przez ref, żeby przebudowa pinezek nie zależała od ich tożsamości.
  const callbacksRef = useRef({
    onSelectVoivodeship,
    onSelectHub,
    onSelectVenue,
    onSelectCourier,
    onSelectPoi,
    onSelectTrainingSpot,
    onRouteStart,
    onRouteSuccess,
    onRouteError,
  });
  callbacksRef.current = {
    onSelectVoivodeship,
    onSelectHub,
    onSelectVenue,
    onSelectCourier,
    onSelectPoi,
    onSelectTrainingSpot,
    onRouteStart,
    onRouteSuccess,
    onRouteError,
  };
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const handleMapReady = useCallback(
    (map: L.Map | null) => {
      mapRef.current = map;
      setMapInstance(map);
      onMapReady(map);
    },
    [onMapReady]
  );

  const visibleHubs = useMemo(
    () =>
      selectedVoivodeshipId
        ? HUBS.filter((h) => h.voivodeshipId === selectedVoivodeshipId)
        : HUBS,
    [selectedVoivodeshipId]
  );

  // Show individual breakfast venues when zoomed in, filtered to a voivodeship, unclustered, or belonging to the selected hub
  const showAllIndividualVenues =
    Boolean(selectedVoivodeshipId) || camera.zoom >= 8 || !visibility.clusterAtLowZoom;

  const visibleIndividualVenues = useMemo(() => {
    if (!visibility.venues) return [];
    if (showAllIndividualVenues) {
      const base = selectedVoivodeshipId
        ? BREAKFAST_VENUES.filter((v) => v.voivodeshipId === selectedVoivodeshipId)
        : BREAKFAST_VENUES;
      // Viewport cull when showing all of Poland at higher zoom for smooth 60fps
      if (!selectedVoivodeshipId && camera.bounds && camera.zoom >= 8) {
        const b = camera.bounds;
        const padLat = (b.north - b.south) * 0.25;
        const padLng = (b.east - b.west) * 0.25;
        return base.filter(
          (v) =>
            v.location.lat >= b.south - padLat &&
            v.location.lat <= b.north + padLat &&
            v.location.lng >= b.west - padLng &&
            v.location.lng <= b.east + padLng
        );
      }
      return base;
    }
    if (selectedEntity?.kind === 'hub') {
      return BREAKFAST_VENUES.filter((v) => v.hubId === selectedEntity.id);
    }
    if (selectedEntity?.kind === 'venue') {
      const v = VENUE_BY_ID[selectedEntity.id];
      return v ? [v] : [];
    }
    return [];
  }, [visibility.venues, showAllIndividualVenues, selectedVoivodeshipId, camera.bounds, camera.zoom, selectedEntity]);

  const visibleCouriers = useMemo(() => {
    if (!visibility.couriers) return [];
    return selectedVoivodeshipId
      ? couriers.filter((c) => c.voivodeshipId === selectedVoivodeshipId)
      : couriers;
  }, [visibility.couriers, selectedVoivodeshipId, couriers]);

  const visiblePois = useMemo(() => {
    if (activePois.length === 0) return [];
    const allowed = new Set(activePois);
    return POI_POINTS.filter(
      (p) =>
        allowed.has(p.type) &&
        (!selectedVoivodeshipId || p.voivodeshipId === selectedVoivodeshipId)
    );
  }, [activePois, selectedVoivodeshipId]);

  const isDetailedZoom = camera.zoom >= 9.5 || Boolean(selectedVoivodeshipId);

  // Highlight closest venues & couriers with a subtle gold localization beacon when userLocation is active
  const nearbyIds = useMemo(() => {
    const anchor =
      userLocation ??
      (activeInfoCard?.kind === 'training' ? activeInfoCard.spot.location : null);
    if (!anchor) return { venues: new Set<string>(), couriers: new Set<string>() };
    const closeVenues = BREAKFAST_VENUES.map((v) => ({
      id: v.id,
      d: haversineDistanceMeters(anchor, v.location),
    }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map((x) => x.id);
    const closeCouriers = couriers
      .map((c) => ({
        id: c.id,
        d: haversineDistanceMeters(anchor, c.location),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map((x) => x.id);
    return { venues: new Set(closeVenues), couriers: new Set(closeCouriers) };
  }, [activeInfoCard, couriers, userLocation]);

  let measureTotalMeters = 0;
  for (let i = 1; i < measurePoints.length; i += 1) {
    measureTotalMeters += haversineDistanceMeters(
      measurePoints[i - 1].location,
      measurePoints[i].location
    );
  }

  // Warstwy Leafleta (pinezki / strefy / pomiar / trasa) tworzone raz na instancję mapy
  useEffect(() => {
    if (!mapInstance) return;
    markersLayerRef.current = L.layerGroup().addTo(mapInstance);
    zonesLayerRef.current = L.layerGroup().addTo(mapInstance);
    measureLayerRef.current = L.layerGroup().addTo(mapInstance);
    routeLayerRef.current = L.layerGroup().addTo(mapInstance);
    return () => {
      markersLayerRef.current?.remove();
      zonesLayerRef.current?.remove();
      measureLayerRef.current?.remove();
      routeLayerRef.current?.remove();
      markersLayerRef.current = null;
      zonesLayerRef.current = null;
      measureLayerRef.current = null;
      routeLayerRef.current = null;
      routePolylinesRef.current = [];
    };
  }, [mapInstance]);

  // Pinezki: klastry województw, lokale, huby, POI, kurierzy, trening, adres, trasa A/B, pomiar, GPS
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!mapInstance || !layer) return;
    layer.clearLayers();
    const cb = callbacksRef.current;

    const addMarker = (
      location: LatLng,
      icon: L.DivIcon,
      zIndex: number,
      title: string,
      onClick?: () => void
    ) => {
      const marker = L.marker([location.lat, location.lng], {
        icon,
        title,
        zIndexOffset: zIndex * 100,
        keyboard: Boolean(onClick),
      });
      if (onClick) marker.on('click', onClick);
      marker.addTo(layer);
      return marker;
    };

    // Compact metallic voivodeship cluster pins at low country zoom
    if (visibility.venues && !showAllIndividualVenues) {
      VOIVODESHIPS.forEach((voiv) => {
        const count = HUBS.filter((h) => h.voivodeshipId === voiv.id).length * 3;
        addMarker(
          { lat: voiv.center.lat - 0.12, lng: voiv.center.lng + 0.14 },
          divIcon(
            `<button type="button" class="h-4.5 px-1.5 rounded-full bg-[#FFFDFA]/95 dark:bg-[#1E150F]/95 hover:border-[#B38237] text-[#3B2618] dark:text-[#F0CF89] border border-[#C89A4B]/75 font-mono tabular-nums text-[9px] font-bold shadow-xs inline-flex items-center gap-0.5 cursor-pointer transition-transform hover:scale-110">${count}</button>`,
            30,
            18,
            9
          ),
          12,
          `${voiv.name}: ${count} lokali — kliknij, aby przybliżyć`,
          () => cb.onSelectVoivodeship(voiv.id)
        );
      });
    }

    // Sleek miniature champagne-gold teardrop pins for Breakfast Venues (Lokale MK)
    visibleIndividualVenues.forEach((venue) => {
      const isSelected = selectedEntity?.kind === 'venue' && selectedEntity.id === venue.id;
      const isNearby = nearbyIds.venues.has(venue.id);
      const width = isSelected ? 19 : isDetailedZoom ? 14 : 11;
      const height = isSelected ? 25 : isDetailedZoom ? 18 : 14;
      addMarker(
        venue.location,
        divIcon(
          `<button type="button" aria-label="${escapeHtml(venue.name)}" class="relative flex flex-col items-center cursor-pointer transition-transform ${isSelected ? 'scale-125' : 'hover:scale-115'} ${isNearby && (nearbyPulseActive || Boolean(userLocation)) ? 'mk-pin-beacon' : ''}">${pinSvg(isSelected ? '#2B1C12' : venue.isOpen ? '#D8B26A' : '#A89B8C', isSelected ? '#F0CF89' : '#FFFDF8', isSelected ? '#F0CF89' : '#2B1C12', width, height)}</button>`,
          width,
          height
        ),
        isSelected ? 50 : isNearby ? 32 : 22,
        `${venue.name} · ${venue.address}, ${venue.city} · ${venue.hours}`,
        () => cb.onSelectVenue(venue)
      );
    });

    // Sleek modern brushed espresso-bronze teardrop pins for Logistics Hubs
    if (visibility.hubs) {
      visibleHubs.forEach((hub) => {
        const isSelected = selectedEntity?.kind === 'hub' && selectedEntity.id === hub.id;
        const isCentral = hub.tier === 'central';
        const fill = isSelected
          ? '#B38237'
          : corporatePinPalette && !isCentral
            ? '#5C3D24'
            : isCentral
              ? '#26180F'
              : '#3F2A1A';
        const width = isSelected ? 22 : isCentral ? 17 : isDetailedZoom ? 15 : 12;
        const height = Math.round(width * 1.3);
        const labelHtml = isSelected
          ? `<span class="mb-0.5 px-2 py-0.5 rounded-full bg-[#261A11] text-[#F5E0B0] border border-[#D8B26A]/70 text-[9.5px] font-bold shadow-sm whitespace-nowrap pointer-events-none">${escapeHtml(hub.city)}</span>`
          : '';
        const totalHeight = height + (isSelected ? 24 : 0);
        addMarker(
          hub.location,
          divIcon(
            `<div class="relative flex flex-col items-center">${labelHtml}<button type="button" aria-label="${escapeHtml(hub.name)}" class="cursor-pointer transition-transform ${isSelected ? 'scale-115' : 'hover:scale-120'}">${pinSvg(fill, isCentral || isSelected ? '#F0CF89' : '#FDF8EE', isSelected ? '#FFFDF8' : '#E8C57B', width, height)}</button></div>`,
            isSelected ? 90 : width,
            totalHeight
          ),
          isSelected ? 52 : isCentral ? 36 : 26,
          `${hub.code} — ${hub.name} · ${hub.address}, ${hub.city} (${hub.hours})`,
          () => cb.onSelectHub(hub)
        );
      });
    }

    // Minimalist bronze POI pins (only when user enables a POI layer)
    visiblePois.forEach((poi) => {
      const isFocused = activeInfoCard?.kind === 'poi' && activeInfoCard.poi.id === poi.id;
      addMarker(
        poi.location,
        divIcon(
          `<button type="button" aria-label="${escapeHtml(poi.label)}" class="w-5 h-5 rounded-full border flex items-center justify-center shadow-sm transition-transform cursor-pointer text-[9px] font-bold ${isFocused ? 'mk-gold-btn scale-120 border-white' : 'bg-[#FFFDFA] dark:bg-[#1C140F] text-[#7A5219] dark:text-[#E2C17A] border-[#C89A4B] hover:scale-115'}">${POI_SYMBOLS[poi.type]}</button>`,
          20,
          20,
          10
        ),
        isFocused ? 51 : 24,
        `${poi.label} — ${poi.subtitle}`,
        () => cb.onSelectPoi?.(poi)
      );
    });

    // Subtle compact Express Courier markers (with pulse on nearby / active)
    visibleCouriers.forEach((courier) => {
      const isSelected = selectedEntity?.kind === 'courier' && selectedEntity.id === courier.id;
      const isNearby = nearbyIds.couriers.has(courier.id);
      const showBadge = isDetailedZoom || isSelected || isNearby;
      if (!showBadge && camera.zoom < 7.2) return;
      const html = showBadge
        ? `<button type="button" aria-label="Kurier ${escapeHtml(courier.code)}" class="relative w-5 h-5 rounded-full border-[1.5px] flex items-center justify-center shadow-sm transition-transform cursor-pointer text-[9px] ${liveCouriersRunning && (isNearby || isSelected) ? 'courier-pulse' : ''} ${isSelected ? 'bg-[#261A11] text-[#F5D68E] border-[#F0CF89] scale-125' : courier.status === 'Dostępny' ? 'bg-[#2D4F3C] text-[#F3E2BC] border-white hover:scale-115' : 'bg-[#7A5219] text-[#FFF8E8] border-white hover:scale-115'}">${courier.carriesWaterCrates ? '🚚' : '🚲'}</button>`
        : `<button type="button" aria-label="Kurier ${escapeHtml(courier.code)}" class="w-2 h-2 rounded-full bg-[#B38237] border border-white/90 shadow-2xs cursor-pointer hover:scale-150 transition-transform"></button>`;
      addMarker(
        courier.location,
        divIcon(html, showBadge ? 20 : 8, showBadge ? 20 : 8, showBadge ? 10 : 4),
        isSelected ? 54 : isNearby ? 38 : 28,
        `${courier.code} · ${courier.name} (${courier.vehicle} — ${courier.status})`,
        () => cb.onSelectCourier(courier)
      );
    });

    // Outdoor training & running spots (Trening Plener, dane własne z data/poi.ts)
    trainingSpots.forEach((spot) => {
      const isSelected =
        selectedTrainingSpotId === spot.id ||
        (activeInfoCard?.kind === 'training' && activeInfoCard.spot.id === spot.id);
      const width = isSelected ? 21 : 16;
      const height = isSelected ? 27 : 21;
      const labelHtml = isSelected
        ? `<span class="mb-0.5 px-2 py-0.5 rounded-full mk-gold-btn text-[9.5px] font-bold shadow-md whitespace-nowrap max-w-[150px] truncate">${escapeHtml(spot.name)}</span>`
        : '';
      addMarker(
        spot.location,
        divIcon(
          `<button type="button" aria-label="Miejsce treningowe: ${escapeHtml(spot.name)}" class="group relative flex flex-col items-center cursor-pointer transition-transform ${isSelected ? 'scale-115 mk-pin-beacon' : 'hover:scale-115'}">${labelHtml}${pinSvg(isSelected ? '#1E5B3E' : '#2C6E4E', isSelected ? '#F4D898' : '#FFFDF8', '#F4D898', width, height)}</button>`,
          isSelected ? 150 : width,
          height + (isSelected ? 24 : 0)
        ),
        isSelected ? 58 : 46,
        `${spot.name} · ${spot.categoryLabel} (${formatDistance(spot.distanceMeters)})`,
        () => cb.onSelectTrainingSpot?.(spot)
      );
    });

    // Customer address coverage pin
    if (coveragePin && activeInfoCard?.kind !== 'training') {
      addMarker(
        coveragePin.location,
        divIcon(
          `<div class="px-1.5 py-0.5 rounded-full bg-[#261A11] text-[#F5E0B0] text-[9.5px] font-semibold shadow-md border border-[#E5C785]/70 whitespace-nowrap">~${coveragePin.estimatedEtaMinutes} min</div>`,
          54,
          20,
          10
        ),
        55,
        `Adres dostawy: ${coveragePin.addressLabel}`
      );
    }

    // Route waypoint markers (A, 1..n, B)
    if (routeActive && routeInfo) {
      routeInfo.waypointLocations.forEach((loc, idx, arr) => {
        const label = idx === 0 ? 'A' : idx === arr.length - 1 ? 'B' : String(idx);
        const isStart = idx === 0;
        const isEnd = idx === arr.length - 1;
        addMarker(
          loc,
          divIcon(
            `<div class="w-6 h-6 rounded-full border-2 border-white shadow-md font-mono text-[11px] font-bold flex items-center justify-center ${isStart ? 'bg-[#B38237] text-[#FFFBF2]' : isEnd ? 'bg-[#261A11] text-[#F0CF89]' : 'bg-[#FFFDFA] text-[#261A11] border-[#B38237]'}">${label}</div>`,
            24,
            24,
            12
          ),
          58,
          isStart ? 'Start' : isEnd ? 'Cel' : `Przystanek ${idx}`
        );
      });
    }

    // Distance measurement markers
    measurePoints.forEach((pt, idx) => {
      addMarker(
        pt.location,
        divIcon(
          `<div class="w-3 h-3 rounded-full bg-[#FFFDFA] border-[2.5px] border-[#B38237] shadow-sm"></div>`,
          12,
          12,
          6
        ),
        59,
        `Punkt ${idx + 1}`
      );
    });

    // User geolocation dot with smooth concentric gold localization radar animation
    if (userLocation) {
      addMarker(
        userLocation,
        divIcon(
          `<div class="relative w-4 h-4 flex items-center justify-center"><span class="mk-radar-ring" aria-hidden="true"></span><span class="mk-radar-ring mk-radar-ring-delay" aria-hidden="true"></span><span class="relative z-10 w-3.5 h-3.5 rounded-full bg-[#261A11] border-[2.5px] border-[#F0CF89] shadow-md"></span></div>`,
          16,
          16,
          8
        ),
        60,
        'Twoja lokalizacja GPS'
      );
    }
  }, [
    mapInstance,
    visibility.venues,
    visibility.hubs,
    showAllIndividualVenues,
    visibleIndividualVenues,
    visibleHubs,
    visiblePois,
    visibleCouriers,
    trainingSpots,
    selectedTrainingSpotId,
    activeInfoCard,
    coveragePin,
    routeActive,
    routeInfo,
    measurePoints,
    userLocation,
    selectedEntity,
    nearbyIds,
    nearbyPulseActive,
    isDetailedZoom,
    corporatePinPalette,
    liveCouriersRunning,
    camera.zoom,
  ]);

  // Strefy dostaw: okręgi hubów i lokali (L.circle)
  useEffect(() => {
    const layer = zonesLayerRef.current;
    if (!mapInstance || !layer) return;
    layer.clearLayers();

    const hubStroke = theme === 'dark' ? '#60a5fa' : '#1d4ed8';
    const venueStroke = theme === 'dark' ? '#34d399' : '#047857';
    const addCircle = (
      location: LatLng,
      radius: number,
      color: string,
      strokeOpacity: number,
      weight: number,
      fillOpacity: number
    ) => {
      L.circle([location.lat, location.lng], {
        radius,
        color,
        opacity: strokeOpacity,
        weight,
        fillColor: color,
        fillOpacity,
        interactive: false,
      }).addTo(layer);
    };

    if (visibility.zones) {
      const targetHubs = selectedVoivodeshipId
        ? HUBS.filter((h) => h.voivodeshipId === selectedVoivodeshipId)
        : HUBS;
      targetHubs.forEach((hub) =>
        addCircle(hub.location, hub.deliveryRadiusMeters, hubStroke, selectedVoivodeshipId ? 0.55 : 0.35, 1.25, selectedVoivodeshipId ? 0.08 : 0.05)
      );
      if (selectedVoivodeshipId || camera.zoom >= 10) {
        const targetVenues = selectedVoivodeshipId
          ? BREAKFAST_VENUES.filter((v) => v.voivodeshipId === selectedVoivodeshipId)
          : BREAKFAST_VENUES;
        targetVenues.forEach((venue) =>
          addCircle(venue.location, venue.deliveryRadiusMeters, venueStroke, 0.45, 1, 0.07)
        );
      }
    } else if (selectedEntity?.kind === 'hub') {
      const hub = HUB_BY_ID[selectedEntity.id];
      if (hub) addCircle(hub.location, hub.deliveryRadiusMeters, hubStroke, 0.7, 1.5, 0.1);
    } else if (selectedEntity?.kind === 'venue') {
      const venue = VENUE_BY_ID[selectedEntity.id];
      if (venue) addCircle(venue.location, venue.deliveryRadiusMeters, venueStroke, 0.75, 1.5, 0.12);
    }
  }, [mapInstance, visibility.zones, selectedVoivodeshipId, selectedEntity, camera.zoom, theme]);

  // Linia pomiaru odległości (L.polyline, przerywana)
  useEffect(() => {
    const layer = measureLayerRef.current;
    if (!mapInstance || !layer) return;
    layer.clearLayers();
    if (measurePoints.length < 2) return;
    L.polyline(
      measurePoints.map((p) => [p.location.lat, p.location.lng] as [number, number]),
      {
        color: theme === 'dark' ? '#60a5fa' : '#1d4ed8',
        weight: 3,
        opacity: 0.95,
        dashArray: '2 8',
        lineCap: 'round',
        interactive: false,
      }
    ).addTo(layer);
  }, [mapInstance, measurePoints, theme]);

  // Trasa OSRM: geometria + kroki, rysowana jako linia z obwódką
  const originKey = serializeEndpoint(routeOrigin);
  const destinationKey = serializeEndpoint(routeDestination);
  const intermediatesKey =
    routeTravelMode === 'TRANSIT'
      ? ''
      : routeIntermediates.map(serializeEndpoint).filter(Boolean).join('|');
  const modifiersKey =
    routeTravelMode === 'DRIVING'
      ? `${routeModifiers.avoidHighways ? 1 : 0}${routeModifiers.avoidTolls ? 1 : 0}${routeModifiers.avoidFerries ? 1 : 0}`
      : '000';
  const routeEndpointsRef = useRef({ routeOrigin, routeDestination, routeIntermediates, routeModifiers });
  routeEndpointsRef.current = { routeOrigin, routeDestination, routeIntermediates, routeModifiers };

  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!mapInstance || !layer) return;
    if (!routeActive || routeComputeVersion === 0 || !originKey || !destinationKey) {
      layer.clearLayers();
      routePolylinesRef.current = [];
      return;
    }

    let cancelled = false;
    const { routeOrigin: origin, routeDestination: destination, routeIntermediates: intermediates, routeModifiers: modifiers } =
      routeEndpointsRef.current;
    callbacksRef.current.onRouteStart();

    const resolveEndpoint = async (ep: RouteEndpoint): Promise<LatLng | null> =>
      ep.location ?? (ep.label.trim() ? geocodeAddress(ep.label.trim()) : null);

    void (async () => {
      try {
        const validIntermediates =
          routeTravelMode === 'TRANSIT'
            ? []
            : intermediates.filter((wp) => serializeEndpoint(wp).length > 0);
        const points = await Promise.all(
          [origin, ...validIntermediates, destination].map(resolveEndpoint)
        );
        if (cancelled) return;
        if (points.some((p) => !p)) {
          callbacksRef.current.onRouteError(
            'Nie udało się ustalić współrzędnych adresu (OpenStreetMap). Wybierz adres z podpowiedzi.'
          );
          return;
        }
        const exclude: string[] = [];
        if (routeTravelMode === 'DRIVING') {
          if (modifiers.avoidHighways) exclude.push('motorway');
          if (modifiers.avoidTolls) exclude.push('toll');
          if (modifiers.avoidFerries) exclude.push('ferry');
        }
        const route = await computeRoutePoints(points as LatLng[], {
          profile: osrmProfileForTravelMode(routeTravelMode),
          exclude,
        });
        if (cancelled) return;

        layer.clearLayers();
        const isDark = themeRef.current === 'dark';
        const latLngs = route.line.map((p) => [p.lat, p.lng] as [number, number]);
        const casing = L.polyline(latLngs, {
          color: isDark ? '#0f172a' : '#ffffff',
          weight: routeTravelMode === 'WALKING' ? 7 : 9,
          opacity: 0.9,
          interactive: false,
        }).addTo(layer);
        const main = L.polyline(latLngs, {
          color: isDark ? '#10b981' : '#16a34a',
          weight: routeTravelMode === 'WALKING' ? 4 : 5.5,
          opacity: routeTravelMode === 'WALKING' ? 0.85 : 0.96,
          interactive: false,
        }).addTo(layer);
        routePolylinesRef.current = [casing, main];

        if (latLngs.length > 1) {
          mapInstance.fitBounds(L.latLngBounds(latLngs), {
            paddingTopLeft: [48, 72],
            paddingBottomRight: [68, 56],
          });
        }
        callbacksRef.current.onRouteSuccess({
          distanceMeters: route.distanceMeters,
          durationMillis: route.durationMillis,
          steps: route.steps,
          waypointLocations:
            route.waypointLocations.length > 0
              ? route.waypointLocations
              : (points as LatLng[]),
        });
      } catch (err) {
        if (cancelled) return;
        console.error('Error computing OSRM route:', err);
        callbacksRef.current.onRouteError(
          'Nie udało się wyznaczyć trasy (OSRM). Sprawdź adresy lub środek transportu.'
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    mapInstance,
    routeActive,
    routeComputeVersion,
    originKey,
    destinationKey,
    intermediatesKey,
    routeTravelMode,
    modifiersKey,
  ]);

  // Przemalowanie trasy przy zmianie motywu
  useEffect(() => {
    const [casing, main] = routePolylinesRef.current;
    casing?.setStyle({ color: theme === 'dark' ? '#0f172a' : '#ffffff' });
    main?.setStyle({ color: theme === 'dark' ? '#10b981' : '#16a34a' });
  }, [theme]);

  return (
    <div
      className={`relative flex-1 h-full min-h-0 w-full bg-slate-100 dark:bg-slate-950 ${
        measureMode ? 'cursor-crosshair' : ''
      }`}
    >
      <MapLeaflet
        center={camera.center}
        zoom={camera.zoom}
        theme={theme}
        mapType={mapType}
        layers={layers}
        onReady={handleMapReady}
        onCameraChange={onCameraChange}
        onMapClick={(location) => {
          if (measureMode) onAddMeasurePoint(location);
        }}
        className="mk-leaflet w-full h-full"
      />

      {/* Top-left floating bar: Sidebar toggle + Expandable Location Dropdown + Layer toggles */}
      <div className="absolute top-3 left-3 right-16 z-20 flex flex-wrap items-center gap-2 pointer-events-none">
        {showSidebarToggle && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? 'Zwiń panel boczny' : 'Rozwiń panel boczny'}
            aria-label={sidebarOpen ? 'Zwiń panel boczny' : 'Rozwiń panel boczny'}
            className="pointer-events-auto w-10 h-10 inline-flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-colors cursor-pointer shrink-0"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}

        <LocationDropdown
          selectedVoivodeshipId={selectedVoivodeshipId}
          selectedEntity={selectedEntity}
          totalCouriers={couriers.length}
          userLocation={userLocation}
          onSelectPoland={onSelectPoland}
          onSelectVoivodeship={onSelectVoivodeship}
          onSelectHub={onSelectHub}
          onSelectVenue={onSelectVenue}
        />

        {topLeftExtra}

        {/* Quick marker layer toggles (functional filter buttons) */}
        {!hideLayerToolbar && (
        <div
          role="group"
          aria-label="Widoczność warstw na mapie"
          className="pointer-events-auto hidden xl:flex items-center gap-1 p-1 h-10 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-sm backdrop-blur-xs"
        >
          <button
            type="button"
            aria-pressed={visibility.hubs}
            onClick={() => onToggleVisibility('hubs')}
            className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              visibility.hubs
                ? 'bg-blue-700 text-white dark:bg-blue-600'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3 h-3" aria-hidden="true" />
            <span>Huby</span>
            <span className="font-mono tabular-nums opacity-85">50</span>
          </button>

          <button
            type="button"
            aria-pressed={visibility.venues}
            onClick={() => onToggleVisibility('venues')}
            className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              visibility.venues
                ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Coffee className="w-3 h-3" aria-hidden="true" />
            <span>Lokale</span>
            <span className="font-mono tabular-nums opacity-85">150</span>
          </button>

          <button
            type="button"
            aria-pressed={visibility.couriers}
            onClick={() => onToggleVisibility('couriers')}
            className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              visibility.couriers
                ? 'bg-amber-600 text-white dark:bg-amber-600'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bike className="w-3 h-3" aria-hidden="true" />
            <span>Kurierzy</span>
            <span className="font-mono tabular-nums opacity-85">{couriers.length}</span>
          </button>

          <button
            type="button"
            aria-pressed={visibility.zones}
            onClick={() => onToggleVisibility('zones')}
            className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              visibility.zones
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Strefy
          </button>
        </div>
        )}
      </div>

      {/* Persistent, non-disappearing map info card (e.g. Siłownia plenerowa, Park, Lokal MK, Hub, Kurier, POI) */}
      {activeInfoCard && (
        <div
          role="region"
          aria-label="Szczegóły wybranego punktu na mapie"
          className="absolute bottom-8 left-3 right-14 sm:right-auto sm:w-[330px] z-20 mk-card rounded-2xl p-3 shadow-[0_14px_34px_-10px_rgba(32,20,10,0.34)] pointer-events-auto"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A6E2A] dark:text-[#E2C17A]">
                {activeInfoCard.kind === 'training' && (
                  <>
                    <Footprints className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{activeInfoCard.spot.categoryLabel}</span>
                  </>
                )}
                {activeInfoCard.kind === 'hub' && (
                  <>
                    <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Hub · {activeInfoCard.hub.code}</span>
                  </>
                )}
                {activeInfoCard.kind === 'venue' && (
                  <>
                    <Coffee className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>
                      Lokal MK · {activeInfoCard.venue.isOpen ? 'Otwarty' : 'Przerwa'} · ~
                      {activeInfoCard.venue.expressEtaMinutes} min
                    </span>
                  </>
                )}
                {activeInfoCard.kind === 'courier' && (
                  <>
                    <Bike className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>
                      {activeInfoCard.courier.code} · {activeInfoCard.courier.status}
                    </span>
                  </>
                )}
                {activeInfoCard.kind === 'poi' && (
                  <span>Punkt POI · {activeInfoCard.poi.city}</span>
                )}
              </div>

              <h3 className="font-display text-xs sm:text-[13px] font-bold text-[#261A11] dark:text-[#F6ECDC] leading-snug mt-0.5 truncate">
                {activeInfoCard.kind === 'training'
                  ? activeInfoCard.spot.name
                  : activeInfoCard.kind === 'hub'
                    ? activeInfoCard.hub.name
                    : activeInfoCard.kind === 'venue'
                      ? activeInfoCard.venue.name
                      : activeInfoCard.kind === 'courier'
                        ? activeInfoCard.courier.name
                        : activeInfoCard.poi.label}
              </h3>

              <p className="text-[11px] text-[#6E5640] dark:text-[#C5B097] truncate mt-0.5">
                {activeInfoCard.kind === 'training'
                  ? activeInfoCard.spot.address
                  : activeInfoCard.kind === 'hub'
                    ? `${activeInfoCard.hub.address}, ${activeInfoCard.hub.postalCode} ${activeInfoCard.hub.city}`
                    : activeInfoCard.kind === 'venue'
                      ? `${activeInfoCard.venue.address}, ${activeInfoCard.venue.postalCode} ${activeInfoCard.venue.city} (${activeInfoCard.venue.district})`
                      : activeInfoCard.kind === 'courier'
                        ? `${activeInfoCard.courier.vehicle} · ${activeInfoCard.courier.city}`
                        : activeInfoCard.poi.subtitle}
              </p>

              {(activeInfoCard.kind === 'venue' || activeInfoCard.kind === 'hub') && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[10.5px] font-mono tabular-nums text-[#5D4632] dark:text-[#DECBAE]">
                  <span>
                    Pn–Pt:{' '}
                    <strong className="text-[#8C6222] dark:text-[#F0CF89]">
                      {activeInfoCard.kind === 'venue'
                        ? activeInfoCard.venue.hours
                        : activeInfoCard.hub.hours}
                    </strong>
                  </span>
                  <span>
                    Sb–Nd:{' '}
                    <strong className="text-[#8C6222] dark:text-[#F0CF89]">
                      {activeInfoCard.kind === 'venue'
                        ? activeInfoCard.venue.weekendHours
                        : activeInfoCard.hub.weekendHours}
                    </strong>
                  </span>
                </div>
              )}

              {activeInfoCard.kind === 'training' && (
                <div className="flex items-center gap-2 mt-1 text-[10.5px] font-mono tabular-nums text-[#4F3B2A] dark:text-[#E5D7C4]">
                  <span className="font-bold text-[#8C6222] dark:text-[#F0CF89]">
                    {formatDistance(activeInfoCard.spot.distanceMeters)}
                  </span>
                  {activeInfoCard.spot.rating !== undefined && (
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-[#C89A4B] text-[#C89A4B]" />
                      {activeInfoCard.spot.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {onCloseInfoCard && (
              <button
                type="button"
                onClick={onCloseInfoCard}
                aria-label="Zamknij kartę informacji"
                className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap mt-2.5 pt-2 border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
            {onRouteToInfoCard && (
              <button
                type="button"
                onClick={() => onRouteToInfoCard(activeInfoCard)}
                className="px-2.5 py-1 rounded-lg mk-bronze-btn text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-3 h-3 text-[#E5C785]" aria-hidden="true" />
                <span>Trasa</span>
              </button>
            )}
            {onSetDeliveryToInfoCard && activeInfoCard.kind !== 'courier' && (
              <button
                type="button"
                onClick={() => onSetDeliveryToInfoCard(activeInfoCard)}
                className="px-2.5 py-1 rounded-lg mk-gold-btn text-[10.5px] font-bold cursor-pointer"
              >
                {activeInfoCard.kind === 'training' || activeInfoCard.kind === 'poi'
                  ? 'Dostawa tutaj'
                  : 'Zamów stąd'}
              </button>
            )}
            {onOrderCustomCourierForCard &&
              (activeInfoCard.kind === 'training' ||
                activeInfoCard.kind === 'poi' ||
                activeInfoCard.kind === 'courier') && (
                <button
                  type="button"
                  onClick={() => onOrderCustomCourierForCard(activeInfoCard)}
                  className="px-2 py-1 rounded-lg border border-[#DFD0B8] dark:border-[#4A3728] bg-[#FAF6F0] dark:bg-[#140E0A] text-[#5D4632] dark:text-[#DECBAE] hover:border-[#C89A4B] text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <PackagePlus className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A]" />
                  <span>Kurier Express</span>
                </button>
              )}
          </div>
        </div>
      )}

      {/* Measure mode floating strip */}
      {measureMode && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-md max-w-[calc(100%-24px)]">
          <span className="truncate font-mono tabular-nums">
            {measurePoints.length === 0
              ? 'Pomiar: kliknij pierwszy punkt na mapie'
              : `Dystans: ${formatDistance(measureTotalMeters)} (${measurePoints.length} pkt)`}
          </span>
          {measurePoints.length > 0 && (
            <button
              type="button"
              onClick={onClearMeasure}
              className="underline text-[11px] font-sans whitespace-nowrap cursor-pointer"
            >
              Wyczyść
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMeasureMode}
            aria-label="Zakończ pomiar"
            className="p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Map zoom & locate controls — exact photo placement when minimalPhotoChrome is enabled */}
      {minimalPhotoChrome ? (
        <>
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {onToggleExpandMap && (
              <button
                type="button"
                onClick={onToggleExpandMap}
                title={isMapExpanded ? 'Zmniejsz mapę' : 'Powiększ mapę'}
                aria-label={isMapExpanded ? 'Zmniejsz mapę' : 'Powiększ mapę'}
                className="w-9 h-9 rounded-full bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#DFD0B8] dark:border-[#4A3728] text-[#4F3B2A] dark:text-[#E5D7C4] hover:border-[#C89A4B] shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isMapExpanded ? (
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onSelectPoland}
              title="Widok całej Polski"
              aria-label="Pokaż całą Polskę"
              className="w-9 h-9 rounded-full bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#DFD0B8] dark:border-[#4A3728] text-[#4F3B2A] dark:text-[#E5D7C4] hover:border-[#C89A4B] shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Globe2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onLocateUser}
              disabled={isLocating}
              title="Moja lokalizacja GPS"
              aria-label="Znajdź moją lokalizację GPS"
              className="w-9 h-9 rounded-full bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#DFD0B8] dark:border-[#4A3728] text-[#9A6E2A] dark:text-[#E2C17A] hover:border-[#C89A4B] shadow-[0_3px_12px_rgba(45,30,20,0.16)] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#B8873D]" aria-hidden="true" />
              ) : (
                <Crosshair className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="absolute bottom-8 right-3 z-20 flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-[0_2px_12px_rgba(15,23,42,0.14)] overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            <button
              type="button"
              onClick={() => {
                const m = mapRef.current;
                if (m) m.setZoom(Math.min(19, (m.getZoom() ?? POLAND_ZOOM) + 1));
              }}
              title="Przybliż"
              aria-label="Przybliż mapę"
              className="w-9 h-9 inline-flex items-center justify-center text-[#1F2329] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const m = mapRef.current;
                if (m) m.setZoom(Math.max(4, (m.getZoom() ?? POLAND_ZOOM) - 1));
              }}
              title="Oddal"
              aria-label="Oddal mapę"
              className="w-9 h-9 inline-flex items-center justify-center text-[#1F2329] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </>
      ) : (
        <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
          <div className="flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            <button
              type="button"
              onClick={() => {
                const m = mapRef.current;
                if (m) m.setZoom(Math.min(19, (m.getZoom() ?? POLAND_ZOOM) + 1));
              }}
              title="Przybliż"
              aria-label="Przybliż mapę"
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const m = mapRef.current;
                if (m) m.setZoom(Math.max(4, (m.getZoom() ?? POLAND_ZOOM) - 1));
              }}
              title="Oddal"
              aria-label="Oddal mapę"
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onSelectPoland}
              title="Widok całej Polski"
              aria-label="Pokaż całą Polskę"
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Globe2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            <button
              type="button"
              onClick={onLocateUser}
              disabled={isLocating}
              title="Moja lokalizacja"
              aria-label="Znajdź moją lokalizację"
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#3B9B65]" aria-hidden="true" />
              ) : (
                <Crosshair className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleLiveCouriers}
              title={liveCouriersRunning ? 'Wstrzymaj ruch kurierów' : 'Wznów ruch kurierów'}
              aria-label={liveCouriersRunning ? 'Wstrzymaj ruch kurierów' : 'Wznów ruch kurierów'}
              aria-pressed={liveCouriersRunning}
              className={`w-9 h-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                liveCouriersRunning
                  ? 'text-[#3B9B65] dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {liveCouriersRunning ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMeasureMode}
              title="Zmierz odległość"
              aria-label="Tryb pomiaru odległości"
              aria-pressed={measureMode}
              className={`w-9 h-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                measureMode
                  ? 'bg-[#1F2329] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Ruler className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Motyw jasny' : 'Motyw ciemny'}
              aria-label={theme === 'dark' ? 'Przełącz na motyw jasny' : 'Przełącz na motyw ciemny'}
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Bottom-left floating info above OSM attribution (keeps attribution fully clear) */}
      {showBottomEtaCard ? (
        <div className="absolute bottom-8 left-3 right-3 sm:right-auto sm:w-80 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3 shadow-lg pointer-events-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-bold">
              Najbliższy Kurier Express
            </span>
            <span className="font-mono tabular-nums px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
              {nearestEtaLabel}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">
            {routeSummaryLabel ??
              `Aktywnych kurierów w strefie: ${visibleCouriers.length} · 50 hubów`}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5">
            <span>
              Dostawa od <strong className="font-mono tabular-nums text-slate-900 dark:text-white">25,00 zł</strong>
            </span>
            <span>
              Opłata: <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{feePreviewLabel}</strong>
            </span>
          </div>
        </div>
      ) : !hideLegend ? (
        <div className="hidden sm:flex items-center gap-3 absolute bottom-8 left-3 z-10 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 backdrop-blur-xs shadow-xs pointer-events-auto">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#181C22] dark:bg-amber-400 inline-block" />
            Hub (50)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Lokal (150)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            Kurier ({couriers.length})
          </span>
          {!selectedVoivodeshipId && camera.zoom < 8 && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <button
                type="button"
                onClick={() => onToggleVisibility('clusterAtLowZoom')}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {visibility.clusterAtLowZoom ? 'Rozwiń 150 lokali' : 'Grupuj lokale'}
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
