import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { MapCameraChangedEvent, MapMouseEvent } from '@vis.gl/react-google-maps';
import {
  BedDouble,
  Bike,
  Building2,
  Clapperboard,
  Coffee,
  Crosshair,
  Footprints,
  Globe2,
  Landmark,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Navigation,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  ParkingSquare,
  Pause,
  Play,
  Plus,
  Ruler,
  Star,
  Sun,
  Truck,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  BREAKFAST_VENUES,
  HUBS,
  HUB_BY_ID,
  POLAND_CENTER,
  POLAND_ZOOM,
  VENUE_BY_ID,
  VOIVODESHIPS,
} from '../data/network';
import { POI_CATEGORIES, POI_POINTS } from '../data/poi';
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
  RouteStepInfo,
  SelectedEntity,
  ThemeMode,
  TrainingSpot,
  TravelModeOption,
} from '../types/maps';
import {
  formatDistance,
  haversineDistanceMeters,
  notifyIfQuotaError,
  toBoundsLiteral,
  toLatLngLiteral,
} from '../utils/geo';
import { LocationDropdown } from './LocationDropdown';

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
  userLocation: google.maps.LatLngLiteral | null;
  isLocating: boolean;
  onLocateUser: () => void;
  measureMode: boolean;
  measurePoints: MeasurePoint[];
  onToggleMeasureMode: () => void;
  onAddMeasurePoint: (location: google.maps.LatLngLiteral) => void;
  onClearMeasure: () => void;
  // Route controller props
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
  onMapReady: (map: google.maps.Map | null) => void;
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

/** Crisp, modern miniature SVG teardrop pin (no bulky colorful dots covering the map). */
function ModernPinSvg({
  fill,
  stroke,
  core,
  width,
  height,
}: {
  fill: string;
  stroke: string;
  core: string;
  width: number;
  height: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 26"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_2px_4px_rgba(32,20,10,0.34)]"
    >
      <path
        d="M10 1C5.03 1 1 5.03 1 10C1 16.45 8.56 23.62 9.48 24.47C9.77 24.74 10.23 24.74 10.52 24.47C11.44 23.62 19 16.45 19 10C19 5.03 14.97 1 10 1Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />
      <circle cx="10" cy="9.8" r="3.2" fill={core} />
    </svg>
  );
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function serializeEndpoint(ep: RouteEndpoint): string {
  if (ep.placeId) return `pid:${ep.placeId}`;
  if (ep.location) return `${ep.location.lat.toFixed(6)},${ep.location.lng.toFixed(6)}`;
  return ep.label.trim();
}

function toRouteWaypoint(
  ep: RouteEndpoint,
  placesLib: google.maps.PlacesLibrary | null
): string | google.maps.LatLngLiteral | google.maps.places.Place {
  if (ep.placeId && placesLib) {
    return new placesLib.Place({ id: ep.placeId });
  }
  if (ep.location) {
    return { lat: ep.location.lat, lng: ep.location.lng };
  }
  return ep.label.trim();
}

function extractRouteSteps(route: google.maps.routes.Route): {
  steps: RouteStepInfo[];
  waypointLocations: google.maps.LatLngLiteral[];
} {
  const steps: RouteStepInfo[] = [];
  const waypointLocations: google.maps.LatLngLiteral[] = [];
  const legs = route.legs ?? [];

  legs.forEach((leg, legIdx) => {
    const legAny = leg as unknown as Record<string, unknown>;
    const startPt = toLatLngLiteral(
      legAny.startLocation as google.maps.LatLng | google.maps.LatLngLiteral | undefined
    );
    const endPt = toLatLngLiteral(
      legAny.endLocation as google.maps.LatLng | google.maps.LatLngLiteral | undefined
    );

    if (legIdx === 0 && startPt) waypointLocations.push(startPt);
    if (endPt) waypointLocations.push(endPt);

    const legSteps = (leg.steps ?? []) as unknown as Array<Record<string, unknown>>;
    legSteps.forEach((s, stepIdx) => {
      const nav = s.navigationInstruction as Record<string, unknown> | undefined;
      const instruction =
        (typeof s.instructions === 'string' && s.instructions) ||
        (typeof nav?.instructions === 'string' && nav.instructions) ||
        '';
      const maneuver =
        (typeof s.maneuver === 'string' && s.maneuver) ||
        (typeof nav?.maneuver === 'string' && nav.maneuver) ||
        'STRAIGHT';
      const dist = typeof s.distanceMeters === 'number' ? s.distanceMeters : 0;
      const dur =
        typeof s.staticDurationMillis === 'number'
          ? s.staticDurationMillis
          : typeof s.durationMillis === 'number'
            ? s.durationMillis
            : 0;
      const stepLoc = toLatLngLiteral(
        s.startLocation as google.maps.LatLng | google.maps.LatLngLiteral | undefined
      );

      steps.push({
        id: `${legIdx}-${stepIdx}`,
        instruction,
        maneuver,
        distanceMeters: dist,
        durationMillis: dur,
        startLocation: stepLoc ?? undefined,
      });
    });
  });

  return { steps, waypointLocations };
}

/** Manages native Google Maps Traffic/Transit/Bicycling layers via useRef. */
function NativeLayersController({ layers }: { layers: MapLayersState }) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const trafficRef = useRef<google.maps.TrafficLayer | null>(null);
  const transitRef = useRef<google.maps.TransitLayer | null>(null);
  const bicyclingRef = useRef<google.maps.BicyclingLayer | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (layers.traffic) {
      if (!trafficRef.current) trafficRef.current = new mapsLib.TrafficLayer();
      trafficRef.current.setMap(map);
    } else {
      trafficRef.current?.setMap(null);
    }
  }, [map, mapsLib, layers.traffic]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (layers.transit) {
      if (!transitRef.current) transitRef.current = new mapsLib.TransitLayer();
      transitRef.current.setMap(map);
    } else {
      transitRef.current?.setMap(null);
    }
  }, [map, mapsLib, layers.transit]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (layers.bicycling) {
      if (!bicyclingRef.current) bicyclingRef.current = new mapsLib.BicyclingLayer();
      bicyclingRef.current.setMap(map);
    } else {
      bicyclingRef.current?.setMap(null);
    }
  }, [map, mapsLib, layers.bicycling]);

  useEffect(() => {
    return () => {
      trafficRef.current?.setMap(null);
      transitRef.current?.setMap(null);
      bicyclingRef.current?.setMap(null);
    };
  }, []);

  return null;
}

/** Draws imperative express delivery zone circles in useRef for Hubs and selected/visible Breakfast Venues. */
function DeliveryZonesController({
  showZones,
  selectedVoivodeshipId,
  selectedEntity,
  zoom,
  theme,
}: {
  showZones: boolean;
  selectedVoivodeshipId: string | null;
  selectedEntity: SelectedEntity;
  zoom: number;
  theme: ThemeMode;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const circlesRef = useRef<google.maps.Circle[]>([]);

  const selectedKey = selectedEntity ? `${selectedEntity.kind}:${selectedEntity.id}` : 'none';
  const zoomTier = zoom >= 10 ? 'high' : zoom >= 8 ? 'mid' : 'low';

  useEffect(() => {
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    if (!map || !mapsLib) return;

    const hubStroke = theme === 'dark' ? '#60a5fa' : '#1d4ed8';
    const venueStroke = theme === 'dark' ? '#34d399' : '#047857';
    const created: google.maps.Circle[] = [];

    if (showZones) {
      const targetHubs = selectedVoivodeshipId
        ? HUBS.filter((h) => h.voivodeshipId === selectedVoivodeshipId)
        : HUBS;

      targetHubs.forEach((hub) => {
        created.push(
          new mapsLib.Circle({
            map,
            center: hub.location,
            radius: hub.deliveryRadiusMeters,
            strokeColor: hubStroke,
            strokeOpacity: selectedVoivodeshipId ? 0.55 : 0.35,
            strokeWeight: 1.25,
            fillColor: hubStroke,
            fillOpacity: selectedVoivodeshipId ? 0.08 : 0.05,
            clickable: false,
            zIndex: 1,
          })
        );
      });

      if (selectedVoivodeshipId || zoomTier === 'high') {
        const targetVenues = selectedVoivodeshipId
          ? BREAKFAST_VENUES.filter((v) => v.voivodeshipId === selectedVoivodeshipId)
          : BREAKFAST_VENUES;
        targetVenues.forEach((venue) => {
          created.push(
            new mapsLib.Circle({
              map,
              center: venue.location,
              radius: venue.deliveryRadiusMeters,
              strokeColor: venueStroke,
              strokeOpacity: 0.45,
              strokeWeight: 1,
              fillColor: venueStroke,
              fillOpacity: 0.07,
              clickable: false,
              zIndex: 2,
            })
          );
        });
      }
    } else if (selectedEntity) {
      if (selectedEntity.kind === 'hub') {
        const hub = HUB_BY_ID[selectedEntity.id];
        if (hub) {
          created.push(
            new mapsLib.Circle({
              map,
              center: hub.location,
              radius: hub.deliveryRadiusMeters,
              strokeColor: hubStroke,
              strokeOpacity: 0.7,
              strokeWeight: 1.5,
              fillColor: hubStroke,
              fillOpacity: 0.1,
              clickable: false,
              zIndex: 2,
            })
          );
        }
      } else if (selectedEntity.kind === 'venue') {
        const venue = VENUE_BY_ID[selectedEntity.id];
        if (venue) {
          created.push(
            new mapsLib.Circle({
              map,
              center: venue.location,
              radius: venue.deliveryRadiusMeters,
              strokeColor: venueStroke,
              strokeOpacity: 0.75,
              strokeWeight: 1.5,
              fillColor: venueStroke,
              fillOpacity: 0.12,
              clickable: false,
              zIndex: 3,
            })
          );
        }
      }
    }

    circlesRef.current = created;

    return () => {
      created.forEach((c) => c.setMap(null));
      circlesRef.current = [];
    };
  }, [map, mapsLib, showZones, selectedVoivodeshipId, selectedKey, zoomTier, theme]);

  return null;
}

/** Manages imperative geodesic measurement polyline via useRef. */
function MeasurePolylineController({
  points,
  theme,
}: {
  points: MeasurePoint[];
  theme: ThemeMode;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const lineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (points.length < 2) {
      lineRef.current?.setMap(null);
      return;
    }

    const strokeColor = theme === 'dark' ? '#60a5fa' : '#1d4ed8';
    if (!lineRef.current) {
      lineRef.current = new mapsLib.Polyline({
        geodesic: true,
        strokeColor,
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.95,
              strokeWeight: 3,
              scale: 3.5,
            },
            offset: '0',
            repeat: '14px',
          },
        ],
      });
    } else {
      lineRef.current.setOptions({ strokeColor });
    }

    lineRef.current.setPath(points.map((p) => p.location));
    lineRef.current.setMap(map);
  }, [map, mapsLib, points, theme]);

  useEffect(() => {
    return () => {
      lineRef.current?.setMap(null);
      lineRef.current = null;
    };
  }, []);

  return null;
}

/**
 * Computes and renders real Google Maps routes via Routes API (`Route.computeRoutes` + `createPolylines`).
 * Reference: https://developers.google.com/maps/documentation/javascript/reference/route?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
function RouteController({
  origin,
  destination,
  intermediates,
  travelMode,
  modifiers,
  computeVersion,
  active,
  theme,
  onStart,
  onSuccess,
  onError,
}: {
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  intermediates: RouteEndpoint[];
  travelMode: TravelModeOption;
  modifiers: RouteModifiersState;
  computeVersion: number;
  active: boolean;
  theme: ThemeMode;
  onStart: () => void;
  onSuccess: (info: ComputedRouteInfo) => void;
  onError: (msg: string) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const intermediatesRef = useRef(intermediates);
  const modifiersRef = useRef(modifiers);
  const placesLibRef = useRef(placesLib);
  const onStartRef = useRef(onStart);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const themeRef = useRef(theme);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    intermediatesRef.current = intermediates;
    modifiersRef.current = modifiers;
    placesLibRef.current = placesLib;
    onStartRef.current = onStart;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
    themeRef.current = theme;
  });

  useEffect(() => {
    const innerColor = theme === 'dark' ? '#10b981' : '#16a34a';
    const outerColor = theme === 'dark' ? '#0f172a' : '#ffffff';
    polylinesRef.current.forEach((poly, idx) => {
      const isCasing = idx % 2 === 0 && polylinesRef.current.length > 1;
      poly.setOptions({ strokeColor: isCasing ? outerColor : innerColor });
    });
  }, [theme]);

  const originKey = serializeEndpoint(origin);
  const destinationKey = serializeEndpoint(destination);
  const intermediatesKey =
    travelMode === 'TRANSIT'
      ? ''
      : intermediates.map(serializeEndpoint).filter(Boolean).join('|');
  const modifiersKey =
    travelMode === 'DRIVING'
      ? `${modifiers.avoidHighways ? 1 : 0}${modifiers.avoidTolls ? 1 : 0}${modifiers.avoidFerries ? 1 : 0}`
      : '000';

  useEffect(() => {
    if (!active || computeVersion === 0 || !originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      return;
    }

    if (!map || !routesLib) return;

    const requestKey = `${computeVersion}::${originKey}->${intermediatesKey}->${destinationKey}:${travelMode}:${modifiersKey}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const validIntermediates =
        travelMode === 'TRANSIT'
          ? []
          : intermediatesRef.current
              .filter((wp) => serializeEndpoint(wp).length > 0)
              .map((wp) => ({ location: toRouteWaypoint(wp, placesLibRef.current) }));

      const req: google.maps.routes.ComputeRoutesRequest = {
        origin: toRouteWaypoint(originRef.current, placesLibRef.current),
        destination: toRouteWaypoint(destinationRef.current, placesLibRef.current),
        ...(validIntermediates.length > 0 ? { intermediates: validIntermediates } : {}),
        travelMode,
        ...(travelMode === 'DRIVING'
          ? {
              routeModifiers: {
                avoidHighways: modifiersRef.current.avoidHighways,
                avoidTolls: modifiersRef.current.avoidTolls,
                avoidFerries: modifiersRef.current.avoidFerries,
              },
            }
          : {}),
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(req);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onStartRef.current();

    activePromise
      .then((response) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;

        const routes = response?.routes;
        if (!routes || routes.length === 0) {
          onErrorRef.current('Nie znaleziono trasy między wybranymi punktami.');
          return;
        }

        const primaryRoute = routes[0];
        const isDark = themeRef.current === 'dark';
        const innerColor = isDark ? '#10b981' : '#16a34a';
        const outerColor = isDark ? '#0f172a' : '#ffffff';

        const created: google.maps.Polyline[] = [];
        const casingPolys = primaryRoute.createPolylines();
        const mainPolys = primaryRoute.createPolylines();

        for (let i = 0; i < mainPolys.length; i += 1) {
          const casing = casingPolys[i];
          const main = mainPolys[i];
          if (casing) {
            casing.setOptions({
              strokeColor: outerColor,
              strokeOpacity: 0.9,
              strokeWeight: travelMode === 'WALKING' ? 7 : 9,
              zIndex: 10,
            });
            casing.setMap(map);
            created.push(casing);
          }
          if (main) {
            main.setOptions({
              strokeColor: innerColor,
              strokeOpacity: travelMode === 'WALKING' ? 0.85 : 0.96,
              strokeWeight: travelMode === 'WALKING' ? 4 : 5.5,
              zIndex: 11,
            });
            main.setMap(map);
            created.push(main);
          }
        }
        polylinesRef.current = created;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 72,
            right: 68,
            bottom: 56,
            left: 48,
          });
        }

        const { steps, waypointLocations } = extractRouteSteps(primaryRoute);
        onSuccessRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          steps,
          waypointLocations,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        const isQuota = notifyIfQuotaError(err);
        console.error('Error computing routes:', err);
        onErrorRef.current(
          isQuota
            ? 'Przekroczono limit zapytań Google Maps Platform.'
            : 'Nie udało się wyznaczyć trasy. Sprawdź adresy lub środek transportu.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [
    map,
    routesLib,
    active,
    computeVersion,
    originKey,
    destinationKey,
    intermediatesKey,
    travelMode,
    modifiersKey,
  ]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapInstanceBridge({ onMapReady }: { onMapReady: (map: google.maps.Map | null) => void }) {
  const map = useMap();
  const callbackRef = useRef(onMapReady);

  useEffect(() => {
    callbackRef.current = onMapReady;
  });

  useEffect(() => {
    callbackRef.current(map ?? null);
  }, [map]);

  return null;
}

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
  const mapRef = useRef<google.maps.Map | null>(null);

  const handleBridgeReady = (instance: google.maps.Map | null) => {
    mapRef.current = instance;
    onMapReady(instance);
  };

  const handleCameraChanged = (ev: MapCameraChangedEvent) => {
    onCameraChange({
      center: ev.detail.center,
      zoom: ev.detail.zoom,
      bounds: toBoundsLiteral(ev.detail.bounds),
    });
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (measureMode && latLng) {
      ev.stop();
      onAddMeasurePoint(latLng);
    }
  };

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

  return (
    <div
      className={`relative flex-1 h-full min-h-0 w-full bg-slate-100 dark:bg-slate-950 ${
        measureMode ? 'cursor-crosshair' : ''
      }`}
    >
      <GoogleMap
        defaultCenter={POLAND_CENTER}
        defaultZoom={POLAND_ZOOM}
        mapId="DEMO_MAP_ID"
        mapTypeId={mapType}
        colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
        gestureHandling="greedy"
        disableDefaultUI={true}
        clickableIcons={false}
        onCameraChanged={handleCameraChanged}
        onClick={handleMapClick}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <MapInstanceBridge onMapReady={handleBridgeReady} />
        <NativeLayersController layers={layers} />
        <DeliveryZonesController
          showZones={visibility.zones}
          selectedVoivodeshipId={selectedVoivodeshipId}
          selectedEntity={selectedEntity}
          zoom={camera.zoom}
          theme={theme}
        />
        <MeasurePolylineController points={measurePoints} theme={theme} />
        <RouteController
          origin={routeOrigin}
          destination={routeDestination}
          intermediates={routeIntermediates}
          travelMode={routeTravelMode}
          modifiers={routeModifiers}
          computeVersion={routeComputeVersion}
          active={routeActive}
          theme={theme}
          onStart={onRouteStart}
          onSuccess={onRouteSuccess}
          onError={onRouteError}
        />

        {/* Compact metallic voivodeship cluster pins at low country zoom */}
        {visibility.venues &&
          !showAllIndividualVenues &&
          VOIVODESHIPS.map((voiv) => {
            const count = HUBS.filter((h) => h.voivodeshipId === voiv.id).length * 3;
            return (
              <AdvancedMarker
                key={`cluster-${voiv.id}`}
                position={{ lat: voiv.center.lat - 0.12, lng: voiv.center.lng + 0.14 }}
                zIndex={12}
                title={`${voiv.name}: ${count} lokali — kliknij, aby przybliżyć`}
                onClick={() => onSelectVoivodeship(voiv.id)}
              >
                <button
                  type="button"
                  className="h-4.5 px-1.5 rounded-full bg-[#FFFDFA]/95 dark:bg-[#1E150F]/95 hover:border-[#B38237] text-[#3B2618] dark:text-[#F0CF89] border border-[#C89A4B]/75 font-mono tabular-nums text-[9px] font-bold shadow-xs inline-flex items-center gap-0.5 cursor-pointer transition-transform hover:scale-110"
                >
                  {count}
                </button>
              </AdvancedMarker>
            );
          })}

        {/* Sleek miniature champagne-gold teardrop pins for Breakfast Venues (Lokale MK) */}
        {visibleIndividualVenues.map((venue) => {
          const isSelected =
            selectedEntity?.kind === 'venue' && selectedEntity.id === venue.id;
          const isNearby = nearbyIds.venues.has(venue.id);
          return (
            <AdvancedMarker
              key={venue.id}
              position={venue.location}
              zIndex={isSelected ? 50 : isNearby ? 32 : 22}
              title={`${venue.name} · ${venue.address}, ${venue.city} · ${venue.hours}`}
              onClick={() => onSelectVenue(venue)}
            >
              <button
                type="button"
                aria-label={venue.name}
                className={`relative -translate-y-1 flex flex-col items-center cursor-pointer transition-transform ${
                  isSelected ? 'scale-125' : 'hover:scale-115'
                } ${isNearby && (nearbyPulseActive || Boolean(userLocation)) ? 'mk-pin-beacon' : ''}`}
              >
                <ModernPinSvg
                  fill={isSelected ? '#2B1C12' : venue.isOpen ? '#D8B26A' : '#A89B8C'}
                  stroke={isSelected ? '#F0CF89' : '#FFFDF8'}
                  core={isSelected ? '#F0CF89' : '#2B1C12'}
                  width={isSelected ? 19 : isDetailedZoom ? 14 : 11}
                  height={isSelected ? 25 : isDetailedZoom ? 18 : 14}
                />
              </button>
            </AdvancedMarker>
          );
        })}

        {/* Sleek modern brushed espresso-bronze teardrop pins for Logistics Hubs */}
        {visibility.hubs &&
          visibleHubs.map((hub) => {
            const isSelected =
              selectedEntity?.kind === 'hub' && selectedEntity.id === hub.id;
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

            return (
              <AdvancedMarker
                key={hub.id}
                position={hub.location}
                zIndex={isSelected ? 52 : isCentral ? 36 : 26}
                title={`${hub.code} — ${hub.name} · ${hub.address}, ${hub.city} (${hub.hours})`}
                onClick={() => onSelectHub(hub)}
              >
                <div className="relative flex flex-col items-center -translate-y-1">
                  {isSelected && (
                    <span className="mb-0.5 px-2 py-0.5 rounded-full bg-[#261A11] text-[#F5E0B0] border border-[#D8B26A]/70 text-[9.5px] font-bold shadow-sm whitespace-nowrap pointer-events-none">
                      {hub.city}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={hub.name}
                    className={`cursor-pointer transition-transform ${
                      isSelected ? 'scale-115' : 'hover:scale-120'
                    }`}
                  >
                    <ModernPinSvg
                      fill={fill}
                      stroke={isCentral || isSelected ? '#F0CF89' : '#FDF8EE'}
                      core={isSelected ? '#FFFDF8' : '#E8C57B'}
                      width={width}
                      height={height}
                    />
                  </button>
                </div>
              </AdvancedMarker>
            );
          })}

        {/* Minimalist bronze POI pins (only when user enables a POI layer) */}
        {visiblePois.map((poi) => {
          const PoiIcon =
            poi.type === 'ladowarki'
              ? Zap
              : poi.type === 'muzea'
                ? Landmark
                : poi.type === 'kina'
                  ? Clapperboard
                  : poi.type === 'restauracje'
                    ? Utensils
                    : poi.type === 'hotele'
                      ? BedDouble
                      : ParkingSquare;
          const isFocused = activeInfoCard?.kind === 'poi' && activeInfoCard.poi.id === poi.id;
          return (
            <AdvancedMarker
              key={poi.id}
              position={poi.location}
              zIndex={isFocused ? 51 : 24}
              title={`${poi.label} — ${poi.subtitle}`}
              onClick={() => onSelectPoi?.(poi)}
            >
              <button
                type="button"
                aria-label={poi.label}
                className={`w-5 h-5 rounded-full border flex items-center justify-center shadow-sm transition-transform cursor-pointer ${
                  isFocused
                    ? 'mk-gold-btn scale-120 border-white'
                    : 'bg-[#FFFDFA] dark:bg-[#1C140F] text-[#7A5219] dark:text-[#E2C17A] border-[#C89A4B] hover:scale-115'
                }`}
              >
                <PoiIcon className="w-2.5 h-2.5" aria-hidden="true" />
              </button>
            </AdvancedMarker>
          );
        })}

        {/* Subtle compact Express Courier markers (with pulse on nearby / active) */}
        {visibleCouriers.map((courier) => {
          const isSelected =
            selectedEntity?.kind === 'courier' && selectedEntity.id === courier.id;
          const isNearby = nearbyIds.couriers.has(courier.id);
          const showBadge = isDetailedZoom || isSelected || isNearby;
          if (!showBadge && camera.zoom < 7.2) return null;
          return (
            <AdvancedMarker
              key={courier.id}
              position={courier.location}
              zIndex={isSelected ? 54 : isNearby ? 38 : 28}
              title={`${courier.code} · ${courier.name} (${courier.vehicle} — ${courier.status})`}
              onClick={() => onSelectCourier(courier)}
            >
              {showBadge ? (
                <button
                  type="button"
                  aria-label={`Kurier ${courier.code}`}
                  className={`relative w-5 h-5 rounded-full border-[1.5px] flex items-center justify-center shadow-sm transition-transform cursor-pointer ${
                    liveCouriersRunning && (isNearby || isSelected) ? 'courier-pulse' : ''
                  } ${
                    isSelected
                      ? 'bg-[#261A11] text-[#F5D68E] border-[#F0CF89] scale-125'
                      : courier.status === 'Dostępny'
                        ? 'bg-[#2D4F3C] text-[#F3E2BC] border-white hover:scale-115'
                        : 'bg-[#7A5219] text-[#FFF8E8] border-white hover:scale-115'
                  }`}
                >
                  {courier.carriesWaterCrates ? (
                    <Truck className="w-2.5 h-2.5" aria-hidden="true" />
                  ) : (
                    <Bike className="w-2.5 h-2.5" aria-hidden="true" />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Kurier ${courier.code}`}
                  className="w-2 h-2 rounded-full bg-[#B38237] border border-white/90 shadow-2xs cursor-pointer hover:scale-150 transition-transform"
                />
              )}
            </AdvancedMarker>
          );
        })}

        {/* Discovered outdoor training & running spots (Trening Plener) — small modern pin, label only when selected */}
        {trainingSpots.map((spot) => {
          const isSelected =
            selectedTrainingSpotId === spot.id ||
            (activeInfoCard?.kind === 'training' && activeInfoCard.spot.id === spot.id);
          return (
            <AdvancedMarker
              key={`train-${spot.id}`}
              position={spot.location}
              zIndex={isSelected ? 58 : 46}
              title={`${spot.name} · ${spot.categoryLabel} (${formatDistance(spot.distanceMeters)})`}
              onClick={() => onSelectTrainingSpot?.(spot)}
            >
              <button
                type="button"
                aria-label={`Miejsce treningowe: ${spot.name}`}
                className={`group relative -translate-y-1 flex flex-col items-center cursor-pointer transition-transform ${
                  isSelected ? 'scale-115 mk-pin-beacon' : 'hover:scale-115'
                }`}
              >
                {isSelected && (
                  <span className="mb-0.5 px-2 py-0.5 rounded-full mk-gold-btn text-[9.5px] font-bold shadow-md whitespace-nowrap max-w-[150px] truncate">
                    {spot.name}
                  </span>
                )}
                <ModernPinSvg
                  fill={isSelected ? '#1E5B3E' : '#2C6E4E'}
                  stroke={isSelected ? '#F4D898' : '#FFFDF8'}
                  core="#F4D898"
                  width={isSelected ? 21 : 16}
                  height={isSelected ? 27 : 21}
                />
              </button>
            </AdvancedMarker>
          );
        })}

        {/* Customer address coverage pin */}
        {coveragePin && activeInfoCard?.kind !== 'training' && (
          <AdvancedMarker
            position={coveragePin.location}
            zIndex={55}
            title={`Adres dostawy: ${coveragePin.addressLabel}`}
          >
            <div className="px-1.5 py-0.5 rounded-full bg-[#261A11] text-[#F5E0B0] text-[9.5px] font-semibold shadow-md border border-[#E5C785]/70 whitespace-nowrap">
              ~{coveragePin.estimatedEtaMinutes} min
            </div>
          </AdvancedMarker>
        )}

        {/* Route waypoint markers (A, 1..n, B) */}
        {routeActive &&
          routeInfo?.waypointLocations.map((loc, idx, arr) => {
            const label = idx === 0 ? 'A' : idx === arr.length - 1 ? 'B' : String(idx);
            const isStart = idx === 0;
            const isEnd = idx === arr.length - 1;
            return (
              <AdvancedMarker
                key={`wp-${idx}-${loc.lat}-${loc.lng}`}
                position={loc}
                zIndex={58}
                title={isStart ? 'Start' : isEnd ? 'Cel' : `Przystanek ${idx}`}
              >
                <div
                  className={`w-6 h-6 rounded-full border-2 border-white shadow-md font-mono text-[11px] font-bold flex items-center justify-center ${
                    isStart
                      ? 'bg-[#B38237] text-[#FFFBF2]'
                      : isEnd
                        ? 'bg-[#261A11] text-[#F0CF89]'
                        : 'bg-[#FFFDFA] text-[#261A11] border-[#B38237]'
                  }`}
                >
                  {label}
                </div>
              </AdvancedMarker>
            );
          })}

        {/* Distance measurement markers */}
        {measurePoints.map((pt, idx) => (
          <AdvancedMarker key={pt.id} position={pt.location} zIndex={59}>
            <div
              className="w-3 h-3 rounded-full bg-[#FFFDFA] border-[2.5px] border-[#B38237] shadow-sm"
              title={`Punkt ${idx + 1}`}
            />
          </AdvancedMarker>
        ))}

        {/* User geolocation dot with smooth concentric gold localization radar animation */}
        {userLocation && (
          <AdvancedMarker position={userLocation} zIndex={60} title="Twoja lokalizacja GPS">
            <div className="relative w-4 h-4 flex items-center justify-center">
              <span className="mk-radar-ring" aria-hidden="true" />
              <span className="mk-radar-ring mk-radar-ring-delay" aria-hidden="true" />
              <span className="relative z-10 w-3.5 h-3.5 rounded-full bg-[#261A11] border-[2.5px] border-[#F0CF89] shadow-md" />
            </div>
          </AdvancedMarker>
        )}
      </GoogleMap>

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
                if (m) m.setZoom(Math.min(20, (m.getZoom() ?? POLAND_ZOOM) + 1));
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
                if (m) m.setZoom(Math.min(20, (m.getZoom() ?? POLAND_ZOOM) + 1));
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

      {/* Bottom-left floating info above Google logo (keeps Google logo & terms fully clear) */}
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
