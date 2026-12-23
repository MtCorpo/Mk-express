import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Building2,
  ChevronDown,
  Coffee,
  Crosshair,
  Droplets,
  Footprints,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareQuote,
  Moon,
  Navigation,
  Package,
  PackagePlus,
  Radio,
  Route,
  ShoppingBag,
  Store,
  Sun,
  User,
  X,
} from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import {
  CorporateBottomStrip,
  CorporateSidebar,
} from './components/CorporateDashboard';
import {
  CourierOnboardingPanel,
  LicensePanel,
} from './components/CourierLicensePanel';
import {
  CustomerReviewsSection,
  loadReviews,
  REVIEWS_STORAGE_KEY,
} from './components/CustomerReviews';
import { DeliveriesPanel } from './components/DeliveriesPanel';
import { EcosystemTiles } from './components/EcosystemIcons';
import {
  type CustomCourierOrderPayload,
  ExpressCourierOrderPanel,
} from './components/ExpressCourierOrderPanel';
import { InlineCartSection } from './components/InlineCartSection';
import { LoginScreen } from './components/LoginScreen';
import { MapCanvas } from './components/MapCanvas';
import {
  type MapDropdownSection,
  MapMenuDropdown,
} from './components/MapMenuDropdown';
import { NetworkPanel } from './components/NetworkPanel';
import { PartnerPanelColumn } from './components/PartnerHighlightCard';
import {
  CHANNEL_LABELS,
  computeCashSettlement,
  PAYMENT_LABELS,
} from './components/PaymentSelector';
import { ProductOfferGrid } from './components/ProductOfferGrid';
import { RoutesPanel } from './components/RoutesPanel';
import { StoreLocatorSection } from './components/StoreLocatorSection';
import { WaterPanel } from './components/WaterPanel';
import { CATEGORY_IMAGES } from './data/catalog';
import {
  BREAKFAST_VENUES,
  findNearestCoverage,
  HUBS,
  HUB_BY_ID,
  INITIAL_COURIERS,
  POLAND_CENTER,
  POLAND_ZOOM,
  stepCouriers,
  VENUE_BY_ID,
  VOIVODESHIP_BY_ID,
} from './data/network';
import { useOutdoorTrainingSearch } from './hooks/useOutdoorTrainingSearch';
import type {
  AppWorkspaceMode,
  BreakfastVenue,
  CameraInfo,
  CartItem,
  ComputedRouteInfo,
  CourierChannel,
  CourierUnit,
  CustomerReview,
  DeliveryCoverageResult,
  ExpressOrder,
  HubLocation,
  LicenseeRecord,
  MapFocusCard,
  MapLayersState,
  MapTypeOption,
  MeasurePoint,
  MenuItem,
  NetworkVisibilityState,
  OutdoorSpotFilter,
  PaymentMethod,
  PoiCategoryId,
  PoiPoint,
  RouteEndpoint,
  RouteModifiersState,
  SelectedEntity,
  ThemeMode,
  TrainingSpot,
  TravelModeOption,
  WaterSubscription,
} from './types/maps';
import {
  CART_STORAGE_KEY,
  formatCoords,
  formatDistance,
  formatPln,
  haversineDistanceMeters,
  loadCart,
  loadOrders,
  loadSubscriptions,
  notifyIfQuotaError,
  ORDERS_STORAGE_KEY,
  saveJson,
  SUBS_STORAGE_KEY,
  toLatLngLiteral,
} from './utils/geo';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
const THEME_KEY_V2 = 'mk_express_theme_v2';
const FAVORITES_STORAGE_KEY = 'mk_express_favorites_v1';

const ORDER_STATUS_FLOW: ExpressOrder['status'][] = [
  'Przyjęte',
  'W przygotowaniu',
  'Kurier w drodze',
  'Doręczone',
];

const WORKSPACE_TITLES: Record<AppWorkspaceMode, string> = {
  hub: 'Panel Klienta',
  courier: 'Panel Kuriera',
  license: 'Panel Licencyjny',
  reviews: 'Panel Opinie Klientów',
  custom_courier: 'Kurier Express & Zakupy Mini',
  corporate: 'Corporate Dashboard',
  water: 'Woda w abonamencie',
  deliveries: 'Dostawy i strefa',
  network: 'Lokalizator lokali MK Express',
  routes: 'Planer tras GPS',
};

function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_KEY_V2);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    return 'light';
  }
  return 'light';
}

function getInitialFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return ['trening', 'pakiet1'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['trening', 'pakiet1'];
  } catch {
    return ['trening', 'pakiet1'];
  }
}

function getInitialMotionAllowed(): boolean {
  try {
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

function AppWorkspace() {
  const [sessionMode, setSessionMode] = useState<'guest' | 'member' | null>(null);
  const [loginLang, setLoginLang] = useState<'pl' | 'en'>('pl');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [workspace, setWorkspace] = useState<AppWorkspaceMode>('hub');
  const [activeBrand, setActiveBrand] = useState<'express' | 'sport' | 'fit'>('express');
  const [partnerPanelOn, setPartnerPanelOn] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mapMenuSignal, setMapMenuSignal] = useState<{
    section: MapDropdownSection;
    nonce: number;
  } | null>(null);

  const [aiSyncActive, setAiSyncActive] = useState(false);
  const [courierActive, setCourierActive] = useState(true);
  const [activeInfoCard, setActiveInfoCard] = useState<MapFocusCard | null>(null);
  const [nearbyPulseActive, setNearbyPulseActive] = useState(false);
  const [customCourierPrefill, setCustomCourierPrefill] = useState<{
    pickupName?: string;
    pickupAddress?: string;
    pickupLocation?: google.maps.LatLngLiteral;
    deliveryLabel?: string;
    deliveryLocation?: google.maps.LatLngLiteral;
  }>({});

  // Ordering & address state (no Dom/Biuro presets)
  const [deliveryMode, setDeliveryMode] = useState<'express' | 'pickup'>('express');
  const [selectedLocalId, setSelectedLocalId] = useState<string>(() => `hub:${HUBS[0].id}`);
  const [deliveryAddress, setDeliveryAddress] = useState<{
    label: string;
    location?: google.maps.LatLngLiteral;
  }>({ label: '' });

  const [favorites, setFavorites] = useState<string[]>(getInitialFavorites);
  const [reviews, setReviews] = useState<CustomerReview[]>(loadReviews);
  const [simOrders, setSimOrders] = useState<number>(85);
  const [selectedLicenseeId, setSelectedLicenseeId] = useState<string | null>('lic-1');

  // Network & Map state
  const [selectedVoivodeshipId, setSelectedVoivodeshipId] = useState<string | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(null);
  const [fulfillmentSource, setFulfillmentSource] = useState<{
    kind: 'hub' | 'venue';
    id: string;
  }>(() => ({ kind: 'venue', id: BREAKFAST_VENUES[0].id }));
  const [defaultWaterHubId, setDefaultWaterHubId] = useState<string>(() => HUBS[0].id);

  const [camera, setCamera] = useState<CameraInfo>({
    center: POLAND_CENTER,
    zoom: POLAND_ZOOM,
  });
  const mapRef = useRef<google.maps.Map | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [mapType, setMapType] = useState<MapTypeOption>('roadmap');
  const [layers, setLayers] = useState<MapLayersState>({
    traffic: false,
    transit: false,
    bicycling: false,
  });
  const [visibility, setVisibility] = useState<NetworkVisibilityState>({
    hubs: true,
    venues: true,
    couriers: true,
    zones: false,
    clusterAtLowZoom: true,
  });
  const [activePois, setActivePois] = useState<PoiCategoryId[]>([]);

  const [couriers, setCouriers] = useState<CourierUnit[]>(() => INITIAL_COURIERS);
  const [liveCouriersRunning, setLiveCouriersRunning] = useState<boolean>(
    getInitialMotionAllowed
  );
  const courierTickRef = useRef(0);

  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [subscriptions, setSubscriptions] = useState<WaterSubscription[]>(loadSubscriptions);
  const [orders, setOrders] = useState<ExpressOrder[]>(loadOrders);

  const [coverage, setCoverage] = useState<DeliveryCoverageResult | null>(null);
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Real Google Places (New) search for running & outdoor workout places (Trening Plener)
  const {
    spots: trainingSpots,
    isSearching: isSearchingTraining,
    error: trainingSearchError,
    activeFilter: trainingFilter,
    searchOriginLabel: trainingOriginLabel,
    searchNearbySpots,
    clearSpots: clearTrainingSpots,
  } = useOutdoorTrainingSearch();
  const [selectedTrainingSpotId, setSelectedTrainingSpotId] = useState<string | null>(null);

  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<MeasurePoint[]>([]);

  // Route state (never auto-computes on mount)
  const [routeOrigin, setRouteOrigin] = useState<RouteEndpoint>({ label: '' });
  const [routeDestination, setRouteDestination] = useState<RouteEndpoint>({ label: '' });
  const [routeIntermediates, setRouteIntermediates] = useState<RouteEndpoint[]>([]);
  const [routeTravelMode, setRouteTravelMode] = useState<TravelModeOption>('WALKING');
  const [routeModifiers, setRouteModifiers] = useState<RouteModifiersState>({
    avoidHighways: false,
    avoidTolls: false,
    avoidFerries: false,
  });
  const [routeComputeVersion, setRouteComputeVersion] = useState(0);
  const [routeActive, setRouteActive] = useState(false);
  const [routeInfo, setRouteInfo] = useState<ComputedRouteInfo | null>(null);
  const [isComputingRoute, setIsComputingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_KEY_V2, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    saveJson(CART_STORAGE_KEY, cart);
  }, [cart]);

  useEffect(() => {
    saveJson(SUBS_STORAGE_KEY, subscriptions);
  }, [subscriptions]);

  useEffect(() => {
    saveJson(ORDERS_STORAGE_KEY, orders);
  }, [orders]);

  useEffect(() => {
    saveJson(FAVORITES_STORAGE_KEY, favorites);
  }, [favorites]);

  useEffect(() => {
    saveJson(REVIEWS_STORAGE_KEY, reviews);
  }, [reviews]);

  // Close mobile menu sheet on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  // Live courier patrol simulation
  useEffect(() => {
    if (!liveCouriersRunning) return;
    const interval = window.setInterval(() => {
      courierTickRef.current += 1;
      const tick = courierTickRef.current;
      setCouriers((prev) => stepCouriers(prev, tick));
    }, 2400);
    return () => window.clearInterval(interval);
  }, [liveCouriersRunning]);

  const handleMapReady = useCallback((map: google.maps.Map | null) => {
    mapRef.current = map;
  }, []);

  const focusMap = useCallback((location: google.maps.LatLngLiteral, zoom?: number) => {
    const map = mapRef.current;
    if (map) {
      map.panTo(location);
      if (typeof zoom === 'number') {
        map.setZoom(zoom);
      }
    }
  }, []);

  const scrollToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectWorkspace = useCallback(
    (next: AppWorkspaceMode) => {
      setWorkspace(next);
      setMobileMenuOpen(false);
      window.setTimeout(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 20);
    },
    []
  );

  const handleResetPoland = useCallback(() => {
    setSelectedVoivodeshipId(null);
    setSelectedEntity(null);
    setActiveInfoCard(null);
    focusMap(POLAND_CENTER, POLAND_ZOOM);
  }, [focusMap]);

  const handleSelectVoivodeship = useCallback(
    (voivId: string | null) => {
      setSelectedVoivodeshipId(voivId);
      setSelectedEntity(null);
      if (!voivId) {
        focusMap(POLAND_CENTER, POLAND_ZOOM);
        return;
      }
      const voiv = VOIVODESHIP_BY_ID[voivId];
      if (voiv) focusMap(voiv.center, voiv.zoom);
    },
    [focusMap]
  );

  const handleSelectHub = useCallback(
    (hub: HubLocation) => {
      setSelectedVoivodeshipId(hub.voivodeshipId);
      setSelectedEntity({ kind: 'hub', id: hub.id });
      setActiveInfoCard({ kind: 'hub', hub });
      setDefaultWaterHubId(hub.id);
      setFulfillmentSource({ kind: 'hub', id: hub.id });
      setSelectedLocalId(`hub:${hub.id}`);
      focusMap(hub.location, 12);
    },
    [focusMap]
  );

  const handleSelectVenue = useCallback(
    (venue: BreakfastVenue) => {
      setSelectedVoivodeshipId(venue.voivodeshipId);
      setSelectedEntity({ kind: 'venue', id: venue.id });
      setActiveInfoCard({ kind: 'venue', venue });
      setFulfillmentSource({ kind: 'venue', id: venue.id });
      setSelectedLocalId(`venue:${venue.id}`);
      focusMap(venue.location, 14);
    },
    [focusMap]
  );

  const handleSelectCourier = useCallback(
    (courier: CourierUnit) => {
      setSelectedVoivodeshipId(courier.voivodeshipId);
      setSelectedEntity({ kind: 'courier', id: courier.id });
      setActiveInfoCard({ kind: 'courier', courier });
      focusMap(courier.location, 13);
    },
    [focusMap]
  );

  const handleSelectPoi = useCallback(
    (poi: PoiPoint) => {
      setActiveInfoCard({ kind: 'poi', poi });
      focusMap(poi.location, 14);
      setRouteDestination({ label: poi.label, location: poi.location });
    },
    [focusMap]
  );

  const handleSelectLicensee = useCallback(
    (record: LicenseeRecord) => {
      setSelectedLicenseeId(record.id);
      setSelectedVoivodeshipId(record.voivodeshipId);
      focusMap(record.location, 12);
      showToast(`${record.name} · ${record.status} (${record.progressPercent}%)`);
    },
    [focusMap, showToast]
  );

  const resolvePlacePrediction = useCallback(
    async (
      prediction: google.maps.places.PlacePrediction,
      resetSession: () => void
    ): Promise<{
      label: string;
      location?: google.maps.LatLngLiteral;
      placeId?: string;
      nearestHubId?: string;
    }> => {
      const fallbackLabel = prediction.text?.toString() ?? '';
      try {
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
        });
        resetSession();
        const loc = toLatLngLiteral(place.location) ?? undefined;
        const label = place.formattedAddress || place.displayName || fallbackLabel;
        const nearestHubId = loc
          ? findNearestCoverage(label, loc, couriers).nearestHub.id
          : undefined;
        return {
          label,
          location: loc,
          placeId: place.id ?? prediction.placeId,
          nearestHubId,
        };
      } catch (err) {
        resetSession();
        notifyIfQuotaError(err);
        showToast('Nie udało się pobrać szczegółów adresu z Google Places.');
        return { label: fallbackLabel, placeId: prediction.placeId };
      }
    },
    [couriers, showToast]
  );

  const requestBrowserLocation = useCallback(
    (
      onSuccess: (loc: google.maps.LatLngLiteral) => void,
      onFail?: () => void
    ) => {
      if (!navigator.geolocation) {
        if (onFail) {
          onFail();
        } else {
          showToast('Przeglądarka nie obsługuje geolokalizacji.');
        }
        return;
      }
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          onSuccess(loc);
        },
        () => {
          setIsLocating(false);
          if (onFail) {
            onFail();
          } else {
            showToast('Nie udało się ustalić Twojej lokalizacji GPS.');
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    },
    [showToast]
  );

  const handleLocateUser = useCallback(() => {
    setNearbyPulseActive(true);
    requestBrowserLocation(
      (loc) => {
        const label = `Moja lokalizacja (${formatCoords(loc, 3)})`;
        const result = findNearestCoverage(label, loc, couriers);
        setCoverage(result);
        setRouteOrigin({ label, location: loc });
        setDeliveryAddress({ label, location: loc });
        setActiveInfoCard({ kind: 'venue', venue: result.nearestVenue });
        focusMap(loc, 13);
        showToast(
          `W pobliżu: ${result.nearestVenue.name} (${formatDistance(result.venueDistanceMeters)}) · kurier ${result.nearestCourier.code}`
        );
      },
      () => {
        // Fallback: highlight nearest hub/venues around visible map center or Warsaw
        const fallbackLoc = camera.zoom >= 9 ? camera.center : HUBS[0].location;
        const result = findNearestCoverage('Wybrany rejon mapy', fallbackLoc, couriers);
        setCoverage(result);
        setActiveInfoCard({ kind: 'venue', venue: result.nearestVenue });
        focusMap(fallbackLoc, 12);
        showToast(
          `Brak zgody GPS — pokazuję najbliższe lokale i kurierów (${result.nearestVenue.city}).`
        );
      }
    );
  }, [camera.center, camera.zoom, couriers, focusMap, requestBrowserLocation, showToast]);

  // Real nearby running & outdoor workout finder ("Trening Plener")
  const handleSearchTrainingSpots = useCallback(
    (filter: OutdoorSpotFilter = trainingFilter) => {
      const runSearch = async (
        center: google.maps.LatLngLiteral,
        originLabel: string
      ) => {
        setNearbyPulseActive(true);
        focusMap(center, 13);
        const found = await searchNearbySpots(center, filter, originLabel);
        if (found.length > 0) {
          setSelectedTrainingSpotId(found[0].id);
          setActiveInfoCard({ kind: 'training', spot: found[0] });
          const map = mapRef.current;
          if (map && typeof google !== 'undefined' && google.maps?.LatLngBounds) {
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(center);
            found.slice(0, 6).forEach((s) => bounds.extend(s.location));
            map.fitBounds(bounds, { top: 64, right: 56, bottom: 96, left: 56 });
          }
          showToast(
            `Znaleziono ${found.length} miejsc do biegania i treningu (${originLabel}).`
          );
        }
      };

      if (userLocation) {
        setRouteOrigin((prev) =>
          prev.label.trim()
            ? prev
            : { label: 'Moja lokalizacja GPS', location: userLocation }
        );
        void runSearch(userLocation, 'Twojej lokalizacji GPS');
        return;
      }

      // First try browser geolocation; if denied or timed out, search around map center / Warsaw hub
      requestBrowserLocation(
        (loc) => {
          setRouteOrigin((prev) =>
            prev.label.trim()
              ? prev
              : { label: 'Moja lokalizacja GPS', location: loc }
          );
          void runSearch(loc, 'Twojej lokalizacji GPS');
        },
        () => {
          const fallbackCenter =
            camera.zoom >= 9 ? camera.center : HUBS[0].location;
          const fallbackLabel =
            camera.zoom >= 9 ? 'widocznego obszaru mapy' : 'Warszawy (brak zgody GPS)';
          showToast('Brak dostępu do GPS — szukam miejsc treningowych w obszarze mapy.');
          void runSearch(fallbackCenter, fallbackLabel);
        }
      );
    },
    [
      camera.center,
      camera.zoom,
      focusMap,
      requestBrowserLocation,
      searchNearbySpots,
      showToast,
      trainingFilter,
      userLocation,
    ]
  );

  // Routing actions (real Google Routes API on explicit user action only)
  const launchRoute = useCallback(
    (
      origin: RouteEndpoint,
      destination: RouteEndpoint,
      mode: TravelModeOption = 'WALKING',
      switchToRoutesTab = false
    ) => {
      setRouteOrigin(origin);
      setRouteDestination(destination);
      setRouteIntermediates([]);
      setRouteTravelMode(mode);
      setRouteError(null);
      setRouteActive(true);
      setRouteComputeVersion((v) => v + 1);
      if (switchToRoutesTab) setWorkspace('routes');
    },
    []
  );

  const handleSelectTrainingSpot = useCallback(
    (spot: TrainingSpot, startRoute = false) => {
      setSelectedTrainingSpotId(spot.id);
      setActiveInfoCard({ kind: 'training', spot });
      const label = `${spot.name} — ${spot.address}`;
      setRouteDestination({
        label: spot.name,
        location: spot.location,
        placeId: spot.placeId,
      });
      setDeliveryAddress({ label, location: spot.location });
      const cov = findNearestCoverage(spot.name, spot.location, couriers);
      setCoverage(cov);
      focusMap(spot.location, 14);

      if (startRoute) {
        const origin: RouteEndpoint = routeOrigin.label.trim()
          ? routeOrigin
          : userLocation
            ? { label: 'Moja lokalizacja GPS', location: userLocation }
            : { label: cov.nearestVenue.name, location: cov.nearestVenue.location };
        launchRoute(
          origin,
          { label: spot.name, location: spot.location, placeId: spot.placeId },
          'WALKING',
          false
        );
        showToast(`Wyznaczam trasę do: ${spot.name} (${formatDistance(spot.distanceMeters)})`);
      }
    },
    [couriers, focusMap, launchRoute, routeOrigin, showToast, userLocation]
  );

  const handleClearTrainingSpots = useCallback(() => {
    clearTrainingSpots();
    setSelectedTrainingSpotId(null);
    setActiveInfoCard((prev) => (prev?.kind === 'training' ? null : prev));
  }, [clearTrainingSpots]);

  const handleRouteToInfoCard = useCallback(
    (card: MapFocusCard) => {
      const origin: RouteEndpoint = userLocation
        ? { label: 'Moja lokalizacja GPS', location: userLocation }
        : routeOrigin.label.trim()
          ? routeOrigin
          : { label: HUBS[0].name, location: HUBS[0].location };

      if (card.kind === 'training') {
        launchRoute(
          origin,
          {
            label: card.spot.name,
            location: card.spot.location,
            placeId: card.spot.placeId,
          },
          'WALKING',
          false
        );
      } else if (card.kind === 'poi') {
        launchRoute(origin, { label: card.poi.label, location: card.poi.location }, 'WALKING', false);
      } else if (card.kind === 'hub') {
        launchRoute(origin, { label: card.hub.name, location: card.hub.location }, 'DRIVING', false);
      } else if (card.kind === 'venue') {
        launchRoute(
          origin,
          { label: card.venue.name, location: card.venue.location },
          'WALKING',
          false
        );
      } else if (card.kind === 'courier') {
        launchRoute(
          { label: card.courier.name, location: card.courier.location },
          deliveryAddress.location
            ? { label: deliveryAddress.label, location: deliveryAddress.location }
            : origin,
          'DRIVING',
          false
        );
      }
    },
    [deliveryAddress.label, deliveryAddress.location, launchRoute, routeOrigin, userLocation]
  );

  const handleSetDeliveryToInfoCard = useCallback(
    (card: MapFocusCard) => {
      if (card.kind === 'training') {
        setDeliveryAddress({
          label: `${card.spot.name} — ${card.spot.address}`,
          location: card.spot.location,
        });
        setDeliveryMode('express');
        showToast(`Ustawiono dostawę do: ${card.spot.name}`);
      } else if (card.kind === 'poi') {
        setDeliveryAddress({ label: card.poi.label, location: card.poi.location });
        setDeliveryMode('express');
        showToast(`Ustawiono dostawę do: ${card.poi.label}`);
      } else if (card.kind === 'hub') {
        setFulfillmentSource({ kind: 'hub', id: card.hub.id });
        setSelectedLocalId(`hub:${card.hub.id}`);
        showToast(`Zamawiasz z punktu: ${card.hub.name}`);
      } else if (card.kind === 'venue') {
        setFulfillmentSource({ kind: 'venue', id: card.venue.id });
        setSelectedLocalId(`venue:${card.venue.id}`);
        showToast(`Zamawiasz z lokalu: ${card.venue.name}`);
      }
      if (workspace !== 'hub') {
        setWorkspace('hub');
      }
      window.setTimeout(() => scrollToSection('oferta-produktow'), 60);
    },
    [scrollToSection, showToast, workspace]
  );

  const handleOrderCustomCourierForCard = useCallback(
    (card: MapFocusCard) => {
      if (card.kind === 'poi') {
        setCustomCourierPrefill({
          pickupName: card.poi.label,
          pickupAddress: card.poi.subtitle,
          pickupLocation: card.poi.location,
          deliveryLabel: deliveryAddress.label,
          deliveryLocation: deliveryAddress.location,
        });
      } else if (card.kind === 'training') {
        setCustomCourierPrefill({
          deliveryLabel: `${card.spot.name} — ${card.spot.address}`,
          deliveryLocation: card.spot.location,
        });
      } else if (card.kind === 'venue') {
        setCustomCourierPrefill({
          pickupName: card.venue.name,
          pickupAddress: `${card.venue.district}, ${card.venue.city}`,
          pickupLocation: card.venue.location,
          deliveryLabel: deliveryAddress.label,
          deliveryLocation: deliveryAddress.location,
        });
      } else if (card.kind === 'hub') {
        setCustomCourierPrefill({
          pickupName: card.hub.name,
          pickupAddress: `${card.hub.zoneLabel}, ${card.hub.city}`,
          pickupLocation: card.hub.location,
          deliveryLabel: deliveryAddress.label,
          deliveryLocation: deliveryAddress.location,
        });
      } else {
        setCustomCourierPrefill({
          deliveryLabel: deliveryAddress.label,
          deliveryLocation: deliveryAddress.location,
        });
      }
      handleSelectWorkspace('custom_courier');
    },
    [deliveryAddress.label, deliveryAddress.location, handleSelectWorkspace]
  );

  const handleCheckPredictionCoverage = useCallback(
    async (prediction: google.maps.places.PlacePrediction, resetSession: () => void) => {
      const resolved = await resolvePlacePrediction(prediction, resetSession);
      if (!resolved.location) return;
      const result = findNearestCoverage(resolved.label, resolved.location, couriers);
      setCoverage(result);
      setDefaultWaterHubId(result.nearestHub.id);
      setDeliveryAddress({ label: resolved.label, location: resolved.location });
      focusMap(resolved.location, 13);
      setVisibility((prev) => (prev.zones ? prev : { ...prev, zones: true }));
    },
    [couriers, focusMap, resolvePlacePrediction]
  );

  const handleCheckMyLocationCoverage = useCallback(() => {
    requestBrowserLocation((loc) => {
      const label = `Moja lokalizacja (${formatCoords(loc, 3)})`;
      const result = findNearestCoverage(label, loc, couriers);
      setCoverage(result);
      setDefaultWaterHubId(result.nearestHub.id);
      setDeliveryAddress({ label, location: loc });
      focusMap(loc, 13);
      setVisibility((prev) => (prev.zones ? prev : { ...prev, zones: true }));
    });
  }, [couriers, focusMap, requestBrowserLocation]);

  // Cart & reviews actions
  const handleAddMenuItem = useCallback(
    (item: MenuItem) => {
      setCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) {
          return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
        }
        return [
          ...prev,
          {
            id: item.id,
            title: item.name,
            subtitle: item.portionLabel,
            unitPricePln: item.pricePln,
            quantity: 1,
            image: item.image,
            kind: 'menu',
          },
        ];
      });
      showToast(`Dodano do koszyka: ${item.name}`);
    },
    [showToast]
  );

  const handleUpdateCartQty = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleAddReview = useCallback(
    (payload: Omit<CustomerReview, 'id' | 'dateLabel' | 'verified'>) => {
      const created: CustomerReview = {
        ...payload,
        id: `rev-${Date.now()}`,
        dateLabel: 'Przed chwilą',
        verified: true,
      };
      setReviews((prev) => [created, ...prev]);
      showToast('Dziękujemy! Twoja opinia została opublikowana.');
    },
    [showToast]
  );

  const handleAddOneTimeWaterToCart = useCallback(
    (payload: { title: string; subtitle: string; unitPricePln: number }) => {
      const id = `water-${payload.title}-${payload.subtitle}`.toLowerCase().replace(/\s+/g, '-');
      setCart((prev) => {
        const existing = prev.find((c) => c.id === id);
        if (existing) {
          return prev.map((c) => (c.id === id ? { ...c, quantity: c.quantity + 1 } : c));
        }
        return [
          ...prev,
          {
            id,
            title: payload.title,
            subtitle: payload.subtitle,
            unitPricePln: payload.unitPricePln,
            quantity: 1,
            image: CATEGORY_IMAGES.woda,
            kind: 'water_trial',
          },
        ];
      });
      setCartOpen(true);
      showToast('Dodano jednorazową dostawę wody do koszyka.');
    },
    [showToast]
  );

  const handleComputeRoute = useCallback(() => {
    if (!routeOrigin.label.trim() || !routeDestination.label.trim()) return;
    setRouteError(null);
    setRouteActive(true);
    setRouteComputeVersion((v) => v + 1);
  }, [routeDestination.label, routeOrigin.label]);

  const handleClearRoute = useCallback(() => {
    setRouteOrigin({ label: '' });
    setRouteDestination({ label: '' });
    setRouteIntermediates([]);
    setRouteActive(false);
    setRouteInfo(null);
    setRouteError(null);
    setIsComputingRoute(false);
  }, []);

  const activeSourceMeta = useMemo(() => {
    if (deliveryMode === 'pickup' && selectedLocalId.includes(':')) {
      const [kind, id] = selectedLocalId.split(':');
      if (kind === 'hub' && HUB_BY_ID[id]) {
        const h = HUB_BY_ID[id];
        return { kind: 'hub' as const, id: h.id, name: h.name, location: h.location, eta: 5 };
      }
      if (kind === 'venue' && VENUE_BY_ID[id]) {
        const v = VENUE_BY_ID[id];
        return {
          kind: 'venue' as const,
          id: v.id,
          name: v.name,
          location: v.location,
          eta: v.prepMinutes,
        };
      }
    }
    if (fulfillmentSource.kind === 'hub') {
      const h = HUB_BY_ID[fulfillmentSource.id] ?? HUBS[0];
      return { kind: 'hub' as const, id: h.id, name: h.name, location: h.location, eta: 16 };
    }
    const v = VENUE_BY_ID[fulfillmentSource.id] ?? BREAKFAST_VENUES[0];
    return {
      kind: 'venue' as const,
      id: v.id,
      name: v.name,
      location: v.location,
      eta: v.expressEtaMinutes,
    };
  }, [deliveryMode, fulfillmentSource, selectedLocalId]);

  const placeOrderRecord = useCallback(
    (payload: {
      deliveryMode: 'express' | 'pickup';
      addressLabel: string;
      addressLocation?: google.maps.LatLngLiteral;
      drawRoute: boolean;
      courierChannel?: CourierChannel;
      paymentMethod?: PaymentMethod;
      blikCode?: string;
    }) => {
      if (cart.length === 0) return;
      const subtotal = cart.reduce((sum, i) => sum + i.unitPricePln * i.quantity, 0);
      const fee = payload.deliveryMode === 'express' ? 4.99 : 2.99;
      const totalPln = Number((subtotal + fee).toFixed(2));
      const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
      const itemsSummary = cart
        .map((i) => (i.quantity > 1 ? `${i.quantity}× ${i.title}` : i.title))
        .join(', ');

      const channel: CourierChannel =
        payload.deliveryMode === 'pickup' ? 'pickup' : payload.courierChannel ?? 'mk_home';
      const payMethod: PaymentMethod = payload.paymentMethod ?? 'cod_cash';
      const paymentLabel =
        payMethod === 'blik' && payload.blikCode
          ? `${PAYMENT_LABELS.blik} •••${payload.blikCode.slice(-3)}`
          : PAYMENT_LABELS[payMethod];
      const subaccountSettlement =
        payMethod === 'courier_subaccount' && payload.deliveryMode === 'express'
          ? computeCashSettlement(subtotal, fee, 0)
          : undefined;

      let sourceKind = activeSourceMeta.kind;
      let sourceId = activeSourceMeta.id;
      let sourceName = activeSourceMeta.name;
      let sourceLocation = activeSourceMeta.location;
      let etaMinutes = payload.deliveryMode === 'pickup' ? 6 : 12;
      let assignedCourier: CourierUnit | undefined;

      if (payload.deliveryMode === 'express' && payload.addressLocation) {
        const cov = findNearestCoverage(payload.addressLabel, payload.addressLocation, couriers);
        setCoverage(cov);
        assignedCourier = cov.nearestCourier;
        etaMinutes = Math.min(cov.estimatedEtaMinutes, 18);
        if (cov.inVenueZone || cov.venueDistanceMeters <= cov.hubDistanceMeters) {
          sourceKind = 'venue';
          sourceId = cov.nearestVenue.id;
          sourceName = cov.nearestVenue.name;
          sourceLocation = cov.nearestVenue.location;
        } else {
          sourceKind = 'hub';
          sourceId = cov.nearestHub.id;
          sourceName = cov.nearestHub.name;
          sourceLocation = cov.nearestHub.location;
        }
      } else {
        assignedCourier = couriers.find((c) => c.status === 'Dostępny') ?? couriers[0];
      }

      const orderNumber = `MKE-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const createdAt = new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const newOrder: ExpressOrder = {
        id: `ord-${Date.now()}`,
        orderNumber,
        itemsSummary,
        itemCount,
        totalPln,
        deliveryMode: payload.deliveryMode,
        orderKind: 'catalog',
        courierChannel: channel,
        paymentMethod: payMethod,
        paymentLabel,
        courierFeePln: fee,
        subaccountSettlement,
        addressLabel:
          payload.deliveryMode === 'pickup'
            ? `Odbiór · ${sourceName}`
            : payload.addressLabel.trim() || 'Trening Plener',
        addressLocation: payload.addressLocation,
        sourceKind,
        sourceId,
        sourceName,
        sourceLocation,
        courierId: assignedCourier?.id,
        courierLabel: assignedCourier
          ? `${assignedCourier.name} (${assignedCourier.code} · ${CHANNEL_LABELS[channel]})`
          : CHANNEL_LABELS[channel],
        etaMinutes,
        status: 'Kurier w drodze',
        createdAt,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setCartOpen(false);
      showToast(
        subaccountSettlement
          ? `Zamówienie ${orderNumber} · ${paymentLabel} (subkonto → lokal: −${formatPln(subaccountSettlement.venueSharePln)}).`
          : `Zamówienie ${orderNumber} przyjęte · ${paymentLabel} · ETA ~${etaMinutes} min.`
      );

      if (payload.drawRoute && payload.deliveryMode === 'express' && payload.addressLocation) {
        launchRoute(
          { label: sourceName, location: sourceLocation },
          { label: newOrder.addressLabel, location: payload.addressLocation },
          'DRIVING',
          false
        );
      }
    },
    [activeSourceMeta, cart, couriers, launchRoute, showToast]
  );

  const handlePlaceCustomCourierOrder = useCallback(
    (payload: CustomCourierOrderPayload) => {
      const refLoc = payload.pickupLocation ?? payload.deliveryLocation ?? userLocation ?? HUBS[0].location;
      const cov = findNearestCoverage(payload.pickupName, refLoc, couriers);
      const assignedCourier = cov.nearestCourier;
      const orderNumber = `MKX-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const createdAt = new Date().toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const paymentLabel =
        payload.paymentMethod === 'blik' && payload.blikCode
          ? `${PAYMENT_LABELS.blik} •••${payload.blikCode.slice(-3)}`
          : PAYMENT_LABELS[payload.paymentMethod];
      const subaccountSettlement =
        payload.paymentMethod === 'courier_subaccount'
          ? computeCashSettlement(
              payload.storePricePln,
              payload.courierFeePln,
              payload.serviceMarginPln
            )
          : undefined;

      const newOrder: ExpressOrder = {
        id: `ord-${Date.now()}`,
        orderNumber,
        itemsSummary: payload.itemsList,
        itemCount: 1,
        totalPln: payload.totalPln,
        deliveryMode: 'express',
        orderKind: payload.orderKind,
        courierChannel: payload.courierChannel,
        paymentMethod: payload.paymentMethod,
        paymentLabel,
        storePricePln: payload.storePricePln,
        serviceMarginPln: payload.serviceMarginPln,
        courierFeePln: payload.courierFeePln,
        marginAccepted: true,
        subaccountSettlement,
        addressLabel: payload.deliveryAddress,
        addressLocation: payload.deliveryLocation,
        sourceKind: 'venue',
        sourceId: `ext-${Date.now()}`,
        sourceName: payload.pickupName,
        sourceLocation: payload.pickupLocation ?? cov.nearestVenue.location,
        courierId: assignedCourier.id,
        courierLabel: `${assignedCourier.name} (${assignedCourier.code} · ${CHANNEL_LABELS[payload.courierChannel]})`,
        etaMinutes: 22,
        status: 'Kurier w drodze',
        createdAt,
      };

      setOrders((prev) => [newOrder, ...prev]);
      showToast(
        `Zlecenie ${orderNumber} (${payload.orderKind === 'mini_shopping' ? 'Zakupy Mini' : 'Lokal poza siecią'}) · ${formatPln(payload.totalPln)} · ${paymentLabel}.`
      );

      if (payload.drawRoute && payload.deliveryLocation) {
        launchRoute(
          { label: payload.pickupName, location: newOrder.sourceLocation },
          { label: payload.deliveryAddress, location: payload.deliveryLocation },
          'DRIVING',
          false
        );
      }
    },
    [couriers, launchRoute, showToast, userLocation]
  );

  const handleCreateSubscription = useCallback(
    (sub: Omit<WaterSubscription, 'id' | 'createdAt' | 'status'>) => {
      const next: WaterSubscription = {
        ...sub,
        id: `sub-${Date.now()}`,
        status: 'Aktywny',
        createdAt: new Date().toLocaleDateString('pl-PL'),
      };
      setSubscriptions((prev) => [next, ...prev]);
      if (sub.addressLocation) {
        focusMap(sub.addressLocation, 12);
      } else {
        const hub = HUB_BY_ID[sub.hubId];
        if (hub) focusMap(hub.location, 12);
      }
      showToast(`Aktywowano abonament wody z ${sub.hubName}.`);
    },
    [focusMap, showToast]
  );

  const handleTogglePoi = useCallback((id: PoiCategoryId) => {
    setActivePois((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleVisibility = useCallback((key: keyof NetworkVisibilityState) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleToggleLayer = useCallback((key: keyof MapLayersState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const openGpsMenuOnMap = useCallback(() => {
    setMobileMenuOpen(false);
    if (workspace !== 'hub' && workspace !== 'routes') {
      setWorkspace('hub');
    }
    scrollToTop();
    setMapMenuSignal({ section: 'route', nonce: Date.now() });
  }, [scrollToTop, workspace]);

  const handleCartButtonClick = useCallback(() => {
    setMobileMenuOpen(false);
    if (workspace === 'hub') {
      scrollToSection('koszyk-sekcja');
    } else {
      setCartOpen(true);
    }
  }, [scrollToSection, workspace]);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Doręczone').length,
    [orders]
  );

  const nearbySnapshot = useMemo(() => {
    const anchor = userLocation ?? (nearbyPulseActive ? camera.center : null);
    if (!anchor) return null;
    const venues = BREAKFAST_VENUES.map((v) => ({
      venue: v,
      distanceMeters: haversineDistanceMeters(anchor, v.location),
    }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 3);
    const closestCourier = couriers
      .map((c) => ({
        courier: c,
        distanceMeters: haversineDistanceMeters(anchor, c.location),
      }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters)[0];
    return { venues, closestCourier };
  }, [camera.center, couriers, nearbyPulseActive, userLocation]);

  const mapTopLeftMenu = (
    <MapMenuDropdown
      externalOpenSignal={mapMenuSignal}
      originText={routeOrigin.label}
      destinationText={routeDestination.label}
      onChangeOriginText={(text) =>
        setRouteOrigin((prev) => (prev.label === text ? prev : { label: text }))
      }
      onChangeDestinationText={(text) =>
        setRouteDestination((prev) => (prev.label === text ? prev : { label: text }))
      }
      onSelectOriginPrediction={async (pred, reset) => {
        const resolved = await resolvePlacePrediction(pred, reset);
        setRouteOrigin({
          label: resolved.label,
          location: resolved.location,
          placeId: resolved.placeId,
        });
      }}
      onSelectDestinationPrediction={async (pred, reset) => {
        const resolved = await resolvePlacePrediction(pred, reset);
        setRouteDestination({
          label: resolved.label,
          location: resolved.location,
          placeId: resolved.placeId,
        });
        setDeliveryAddress({ label: resolved.label, location: resolved.location });
      }}
      onUseMyLocationAsOrigin={handleLocateUser}
      isLocating={isLocating}
      onCalculateRoute={handleComputeRoute}
      onClearRoute={handleClearRoute}
      hasActiveRoute={routeActive}
      isComputingRoute={isComputingRoute}
      trainingSpots={trainingSpots}
      selectedTrainingSpotId={selectedTrainingSpotId}
      isSearchingTraining={isSearchingTraining}
      trainingSearchError={trainingSearchError}
      trainingFilter={trainingFilter}
      trainingOriginLabel={trainingOriginLabel}
      onSearchTrainingSpots={handleSearchTrainingSpots}
      onSelectTrainingSpot={handleSelectTrainingSpot}
      onClearTrainingSpots={handleClearTrainingSpots}
      mapBounds={camera.bounds}
      visibility={visibility}
      onToggleVisibility={handleToggleVisibility}
      activePois={activePois}
      onTogglePoi={handleTogglePoi}
      mapType={mapType}
      onChangeMapType={setMapType}
      layers={layers}
      onToggleLayer={handleToggleLayer}
    />
  );

  const renderMapElement = (allowExpand: boolean, corporatePalette = false) =>
    MAPS_API_KEY ? (
      <MapCanvas
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        mapType={mapType}
        layers={layers}
        visibility={visibility}
        onToggleVisibility={handleToggleVisibility}
        sidebarOpen={false}
        onToggleSidebar={() => {}}
        showSidebarToggle={false}
        hideLayerToolbar={true}
        hideLegend={true}
        minimalPhotoChrome={true}
        corporatePinPalette={corporatePalette}
        showBottomEtaCard={false}
        camera={camera}
        onCameraChange={setCamera}
        selectedVoivodeshipId={selectedVoivodeshipId}
        selectedEntity={selectedEntity}
        couriers={couriers}
        liveCouriersRunning={liveCouriersRunning}
        onToggleLiveCouriers={() => setLiveCouriersRunning((prev) => !prev)}
        onSelectPoland={handleResetPoland}
        onSelectVoivodeship={(id) => handleSelectVoivodeship(id)}
        onSelectHub={handleSelectHub}
        onSelectVenue={handleSelectVenue}
        onSelectCourier={handleSelectCourier}
        coveragePin={coverage}
        userLocation={userLocation}
        isLocating={isLocating}
        onLocateUser={handleLocateUser}
        measureMode={measureMode}
        measurePoints={measurePoints}
        onToggleMeasureMode={() => setMeasureMode((prev) => !prev)}
        onAddMeasurePoint={(loc) =>
          setMeasurePoints((prev) => [...prev, { id: `m-${Date.now()}`, location: loc }])
        }
        onClearMeasure={() => setMeasurePoints([])}
        routeOrigin={routeOrigin}
        routeDestination={routeDestination}
        routeIntermediates={routeIntermediates}
        routeTravelMode={routeTravelMode}
        routeModifiers={routeModifiers}
        routeComputeVersion={routeComputeVersion}
        routeActive={routeActive}
        routeInfo={routeInfo}
        onRouteStart={() => {
          setIsComputingRoute(true);
          setRouteError(null);
        }}
        onRouteSuccess={(info) => {
          setIsComputingRoute(false);
          setRouteInfo(info);
          setRouteError(null);
        }}
        onRouteError={(msg) => {
          setIsComputingRoute(false);
          setRouteError(msg);
        }}
        onMapReady={handleMapReady}
        activePois={activePois}
        onSelectPoi={handleSelectPoi}
        topLeftExtra={mapTopLeftMenu}
        onToggleExpandMap={
          allowExpand ? () => setIsMapExpanded((prev) => !prev) : undefined
        }
        isMapExpanded={isMapExpanded}
        trainingSpots={trainingSpots}
        selectedTrainingSpotId={selectedTrainingSpotId}
        onSelectTrainingSpot={(spot) => handleSelectTrainingSpot(spot, false)}
        activeInfoCard={activeInfoCard}
        onCloseInfoCard={() => setActiveInfoCard(null)}
        onRouteToInfoCard={handleRouteToInfoCard}
        onSetDeliveryToInfoCard={handleSetDeliveryToInfoCard}
        onOrderCustomCourierForCard={handleOrderCustomCourierForCard}
        nearbyPulseActive={nearbyPulseActive}
      />
    ) : (
      <div className="w-full h-full flex items-center justify-center p-6 text-center bg-[#EFE6D8] dark:bg-[#1A120C]">
        <div className="space-y-1.5 max-w-sm">
          <p className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
            Mapa Google oczekuje na klucz API
          </p>
          <p className="text-xs text-[#6E5640] dark:text-[#C5B097]">
            Skonfiguruj zmienną VITE_GOOGLE_MAPS_API_KEY, aby wyświetlić mapę na żywo.
          </p>
        </div>
      </div>
    );

  const isHome = workspace === 'hub';

  if (!sessionMode) {
    return (
      <>
        <LoginScreen
          lang={loginLang}
          onToggleLang={() => {
            setLoginLang((prev) => {
              const next = prev === 'pl' ? 'en' : 'pl';
              showToast(next === 'pl' ? 'Język: Polski (PL)' : 'Language: English (EN)');
              return next;
            });
          }}
          onBack={() => {
            setSessionMode('guest');
            setWorkspace('hub');
          }}
          onSearch={() => {
            setSessionMode('guest');
            setWorkspace('network');
          }}
          onNotifications={() => {
            setSessionMode('guest');
            setWorkspace('deliveries');
          }}
          onForgotPassword={(email) => {
            showToast(
              email
                ? `Link do resetu hasła wysłano na: ${email}`
                : loginLang === 'pl'
                  ? 'Wpisz e-mail lub login, aby zresetować hasło'
                  : 'Enter your email or login to reset password'
            );
          }}
          onLogin={(email) => {
            setSessionMode('member');
            setWorkspace('hub');
            showToast(
              email
                ? `Zalogowano: ${email}`
                : loginLang === 'pl'
                  ? 'Zalogowano do MK Express'
                  : 'Logged in to MK Express'
            );
          }}
          onEnterGuest={() => {
            setSessionMode('guest');
            setWorkspace('hub');
            showToast(
              loginLang === 'pl'
                ? 'Wejście jako gość — witamy w MK Express'
                : 'Entered as guest — welcome to MK Express'
            );
          }}
          onSocialLogin={(provider) => {
            setSessionMode('member');
            setWorkspace('hub');
            showToast(
              loginLang === 'pl'
                ? `Zalogowano przez ${provider}`
                : `Signed in with ${provider}`
            );
          }}
          onRegister={(email) => {
            setSessionMode('member');
            setWorkspace('hub');
            showToast(
              email
                ? `Utworzono konto: ${email}`
                : loginLang === 'pl'
                  ? 'Witamy w panelu rejestracji MK Express'
                  : 'Welcome to MK Express registration'
            );
          }}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full mk-bronze-btn text-xs font-semibold shadow-xl max-w-[92vw] truncate pointer-events-none"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#F6F2EC] dark:bg-[#120D0A] text-[#261A11] dark:text-[#F6ECDC] font-sans">
      {/* Demo Key sticky quota banner */}
      {quotaExceeded && (
        <div
          role="alert"
          className="shrink-0 bg-amber-50 dark:bg-amber-950/90 border-b border-amber-300 dark:border-amber-800 px-4 py-2 text-xs text-amber-950 dark:text-amber-100 flex items-center justify-between gap-3 z-50"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
              aria-hidden="true"
            />
            <p className="truncate sm:whitespace-normal">
              Przekroczono dzienny limit zapytań klucza demonstracyjnego Google Maps (100
              zapytań/dzień).{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-200"
              >
                Dowiedz się, jak podłączyć własny klucz
              </a>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            aria-label="Zamknij komunikat o limicie"
            className="p-1 rounded hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Razor-minimal top header (zero top navigation clutter!) */}
      <header className="shrink-0 bg-[#FFFDFA]/95 dark:bg-[#18110C]/95 backdrop-blur-sm border-b border-[#E7DAC7] dark:border-[#3A2B1F] px-3 sm:px-6 h-13 landscape:h-11 sm:landscape:h-13 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isHome && (
            <button
              type="button"
              onClick={() => handleSelectWorkspace('hub')}
              aria-label="Wróć do Panelu Klienta"
              className="h-8 px-2.5 rounded-xl bg-[#FAF6F0] dark:bg-[#241A12] border border-[#E2D3BC] dark:border-[#463426] hover:border-[#C89A4B] inline-flex items-center gap-1 text-xs font-semibold text-[#4F3B2A] dark:text-[#E5D7C4] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" />
              <span className="hidden sm:inline">Wróć</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              handleSelectWorkspace('hub');
              handleResetPoland();
            }}
            className="text-left cursor-pointer focus-visible:outline-none min-w-0 flex items-baseline gap-2"
          >
            <span className="font-display italic text-lg sm:text-[21px] font-extrabold tracking-tight text-[#261A11] dark:text-[#F6ECDC] whitespace-nowrap">
              <span className="mk-gold-text">MK</span> Express
            </span>
            {!isHome && (
              <span className="text-xs sm:text-sm font-semibold text-[#6E5640] dark:text-[#C5B097] truncate">
                · {WORKSPACE_TITLES[workspace]}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Partner Panel toggle switch (matches attached graphic) */}
          {isHome && (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-semibold text-[#5D4632] dark:text-[#DECBAE] whitespace-nowrap">
                Partner Panel
              </span>
              <span className="sm:hidden text-[11px] font-semibold text-[#5D4632] dark:text-[#DECBAE]">
                Partner
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={partnerPanelOn}
                aria-label="Przełącz Partner Panel"
                onClick={() => setPartnerPanelOn((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer border ${
                  partnerPanelOn
                    ? 'bg-gradient-to-r from-[#B38237] to-[#D8B26A] border-[#E8CC8F]/70'
                    : 'bg-[#2D1E14] dark:bg-[#3A2A1E] border-[#7A593A]/50'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-[#FFFDFA] shadow-xs transition-transform ${
                    partnerPanelOn ? 'translate-x-[23px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>
          )}

          {/* Compact cart jump button */}
          <button
            type="button"
            onClick={handleCartButtonClick}
            className="h-9 px-3 rounded-xl mk-bronze-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
            <span className="hidden sm:inline">Koszyk</span>
            {cartCount > 0 && (
              <span className="font-mono tabular-nums text-[#F0CF89]">({cartCount})</span>
            )}
          </button>
        </div>
      </header>

      {/* Scrollable workspace area — works smoothly on phone portrait, phone landscape, tablet & PC */}
      <main
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto karto-scroll"
      >
        {isHome ? (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-24 lg:pb-24">
            <div
              className={
                partnerPanelOn
                  ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
                  : 'space-y-5'
              }
            >
              {/* Main vertical customer flow: Map → W pobliżu → 3 MK Tiles → Products → Express Courier → Cart → Reviews */}
              <div className={partnerPanelOn ? 'lg:col-span-8 space-y-4 sm:space-y-5 min-w-0' : 'space-y-4 sm:space-y-5'}>
                {/* 1. Clean rounded Google Map (sized so persistent info card, tiles & products fit nicely) */}
                <div
                  className={`relative w-full rounded-[22px] overflow-hidden mk-card transition-[height] duration-300 ${
                    isMapExpanded
                      ? 'h-[62dvh] min-h-[360px] lg:h-[68dvh]'
                      : 'h-[34dvh] min-h-[245px] max-h-[340px] landscape:h-[46dvh] sm:h-[36dvh] sm:min-h-[265px] sm:max-h-[360px] lg:h-[37dvh] lg:min-h-[290px] lg:max-h-[385px]'
                  }`}
                >
                  {renderMapElement(true, false)}
                </div>

                {/* Live animated "W pobliżu" localization strip for nearby venues & couriers + 1-click Express Courier */}
                <div className="mk-card rounded-2xl px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={handleLocateUser}
                    disabled={isLocating}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      nearbyPulseActive || userLocation
                        ? 'mk-gold-btn'
                        : 'mk-bronze-btn'
                    }`}
                  >
                    {isLocating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : nearbyPulseActive || userLocation ? (
                      <Radio className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5 text-[#F0CF89]" aria-hidden="true" />
                    )}
                    <span>
                      {isLocating
                        ? 'Lokalizuję...'
                        : nearbySnapshot
                          ? 'W pobliżu (aktywne)'
                          : 'Lokalizuj w pobliżu'}
                    </span>
                  </button>

                  {nearbySnapshot ? (
                    <>
                      {nearbySnapshot.venues.map(({ venue, distanceMeters }) => (
                        <button
                          key={venue.id}
                          type="button"
                          onClick={() => handleSelectVenue(venue)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B] text-[11px] font-semibold text-[#261A11] dark:text-[#F6ECDC] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C89A4B]" />
                          <span>{venue.name}</span>
                          <span className="font-mono tabular-nums text-[10px] text-[#8C6222] dark:text-[#E2C17A]">
                            {formatDistance(distanceMeters)}
                          </span>
                        </button>
                      ))}
                      {nearbySnapshot.closestCourier && (
                        <button
                          type="button"
                          onClick={() => handleSelectCourier(nearbySnapshot.closestCourier.courier)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3E7D2] dark:bg-[#2A1E15] border border-[#C89A4B]/70 text-[11px] font-semibold text-[#6E4914] dark:text-[#F0CF89] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Bike className="w-3 h-3" aria-hidden="true" />
                          <span>{nearbySnapshot.closestCourier.courier.code}</span>
                          <span className="font-mono tabular-nums text-[10px]">
                            ~{nearbySnapshot.closestCourier.courier.etaMinutes} min
                          </span>
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] text-[#6E5640] dark:text-[#C5B097] whitespace-nowrap">
                      Pokaż najbliższe lokale, kurierów z animacją radaru lub zamów z dowolnego sklepu
                    </span>
                  )}

                  <div className="ml-auto flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectWorkspace('network')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E2D3BC] dark:border-[#463426] bg-[#FAF6F0] dark:bg-[#140E0A] text-[11px] font-bold text-[#4F3B2A] dark:text-[#E5D7C4] hover:border-[#C89A4B] whitespace-nowrap cursor-pointer"
                    >
                      <Store className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                      <span>Lokalizator lokali</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('kurier-express-sekcja')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#C89A4B] bg-[#FFFDFA] dark:bg-[#1E1610] text-[11px] font-bold text-[#8C6222] dark:text-[#F0CF89] hover:bg-[#F3E7D2] dark:hover:bg-[#2F2217] whitespace-nowrap cursor-pointer"
                    >
                      <PackagePlus className="w-3 h-3" aria-hidden="true" />
                      <span>Kurier Express</span>
                    </button>
                  </div>
                </div>

                {/* Discovered outdoor training spots quick horizontal strip when active */}
                {trainingSpots.length > 0 && (
                  <div className="mk-card rounded-2xl px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8C6222] dark:text-[#E2C17A] whitespace-nowrap shrink-0 pr-1 border-r border-[#E7DAC7] dark:border-[#3A2B1F]">
                      <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Trening Plener ({trainingSpots.length})</span>
                    </span>
                    {trainingSpots.map((spot) => {
                      const active = selectedTrainingSpotId === spot.id;
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => handleSelectTrainingSpot(spot, false)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            active
                              ? 'mk-gold-btn'
                              : 'bg-[#FAF6F0] dark:bg-[#140E0A] text-[#3B281A] dark:text-[#E5D7C4] border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B]'
                          }`}
                        >
                          {spot.name} ·{' '}
                          <span className="font-mono tabular-nums opacity-80">
                            {formatDistance(spot.distanceMeters)}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleClearTrainingSpots}
                      aria-label="Zamknij wyniki Trening Plener"
                      className="ml-auto p-1 rounded-full text-[#8A7055] hover:text-[#261A11] dark:hover:text-[#F6ECDC] shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* Partner Panel inline on mobile/tablet right below map when toggled ON */}
                {partnerPanelOn && (
                  <div className="lg:hidden">
                    <PartnerPanelColumn
                      simOrders={simOrders}
                      onChangeSimOrders={setSimOrders}
                      onOpenLicenseModal={() => handleSelectWorkspace('license')}
                      onSelectSportOffer={() => {
                        setActiveBrand('sport');
                        handleSearchTrainingSpots('all');
                      }}
                      onOpenCorporate={() => handleSelectWorkspace('corporate')}
                    />
                  </div>
                )}

                {/* 2. Separate 3-tile glossy brand selector: MK Express | MK Sport | MK Fit */}
                <EcosystemTiles
                  size="lg"
                  activeModule={activeBrand}
                  onSelectModule={(mod) => {
                    setActiveBrand(mod);
                    if (mod === 'sport') {
                      showToast('Oferta MK Sport — zestawy treningowe i energia w plener.');
                    } else if (mod === 'fit') {
                      showToast('Oferta MK Fit — lekkie i odżywcze kompozycje.');
                    }
                  }}
                />

                {/* 3. Immediately visible product offer preview grid */}
                <ProductOfferGrid
                  activeBrand={activeBrand}
                  cart={cart}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onAddMenuItem={handleAddMenuItem}
                  onUpdateCartQty={handleUpdateCartQty}
                  onOpenWater={() => handleSelectWorkspace('water')}
                  compactColumns={partnerPanelOn}
                />

                {/* Subtle metallic gold divider */}
                <div className="h-px w-full mk-gold-divider" aria-hidden="true" />

                {/* 4. Expandable Express Courier & Mini Shopping configurator with transparent margin & acceptance */}
                <ExpressCourierOrderPanel
                  mode="card"
                  initialDeliveryLabel={
                    customCourierPrefill.deliveryLabel ?? deliveryAddress.label
                  }
                  initialDeliveryLocation={
                    customCourierPrefill.deliveryLocation ?? deliveryAddress.location
                  }
                  initialPickupName={customCourierPrefill.pickupName}
                  initialPickupAddress={customCourierPrefill.pickupAddress}
                  initialPickupLocation={customCourierPrefill.pickupLocation}
                  trainingSpots={trainingSpots}
                  mapBounds={camera.bounds}
                  isLocating={isLocating}
                  onUseMyLocation={handleLocateUser}
                  onResolveAddress={resolvePlacePrediction}
                  onSearchTrainingSpots={() => handleSearchTrainingSpots('all')}
                  onSubmitCustomOrder={handlePlaceCustomCourierOrder}
                />

                {/* 5. Interactive MK Express Venue Locator: addresses, opening hours & map sync */}
                <StoreLocatorSection
                  selectedVoivodeshipId={selectedVoivodeshipId}
                  onChangeVoivodeship={handleSelectVoivodeship}
                  selectedEntity={selectedEntity}
                  userLocation={userLocation}
                  isLocating={isLocating}
                  onLocateUser={handleLocateUser}
                  onSelectVenue={(venue) => {
                    handleSelectVenue(venue);
                    scrollToTop();
                  }}
                  onOrderFromVenue={(venue) => {
                    handleSelectVenue(venue);
                    setFulfillmentSource({ kind: 'venue', id: venue.id });
                    setSelectedLocalId(`venue:${venue.id}`);
                    scrollToSection('oferta-produktow');
                  }}
                  onRouteToVenue={(venue) => {
                    handleSelectVenue(venue);
                    const origin: RouteEndpoint = userLocation
                      ? { label: 'Moja lokalizacja GPS', location: userLocation }
                      : routeOrigin.label.trim()
                        ? routeOrigin
                        : { label: HUBS[0].name, location: HUBS[0].location };
                    launchRoute(
                      origin,
                      { label: `${venue.name} (${venue.address})`, location: venue.location },
                      'WALKING',
                      false
                    );
                    scrollToTop();
                  }}
                  onOpenFullLocator={() => handleSelectWorkspace('network')}
                />

                {/* 6. Inline Cart & Order section right below products */}
                <InlineCartSection
                  cart={cart}
                  deliveryMode={deliveryMode}
                  onChangeDeliveryMode={setDeliveryMode}
                  selectedLocalId={selectedLocalId}
                  onChangeSelectedLocalId={setSelectedLocalId}
                  addressLabel={deliveryAddress.label}
                  addressLocation={deliveryAddress.location}
                  onChangeAddress={(label, location) =>
                    setDeliveryAddress({ label, location })
                  }
                  onResolveAddress={resolvePlacePrediction}
                  onUseMyLocation={handleLocateUser}
                  isLocating={isLocating}
                  trainingSpots={trainingSpots}
                  selectedTrainingSpotId={selectedTrainingSpotId}
                  isSearchingTraining={isSearchingTraining}
                  trainingSearchError={trainingSearchError}
                  trainingFilter={trainingFilter}
                  onSearchTrainingSpots={handleSearchTrainingSpots}
                  onSelectTrainingSpot={(spot) => handleSelectTrainingSpot(spot, false)}
                  mapBounds={camera.bounds}
                  onUpdateQty={handleUpdateCartQty}
                  onClearCart={() => setCart([])}
                  onPlaceOrder={placeOrderRecord}
                  activeOrdersCount={activeOrdersCount}
                  onOpenDeliveries={() => handleSelectWorkspace('deliveries')}
                />

                <div className="h-px w-full mk-gold-divider" aria-hidden="true" />

                {/* 5. Inline Customer Reviews section on main page */}
                <CustomerReviewsSection
                  reviews={reviews}
                  onAddReview={handleAddReview}
                  mode="home"
                  onOpenFullPanel={() => handleSelectWorkspace('reviews')}
                />
              </div>

              {/* Optional sticky Partner Panel column on desktop when toggled ON */}
              {partnerPanelOn && (
                <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-4">
                  <PartnerPanelColumn
                    simOrders={simOrders}
                    onChangeSimOrders={setSimOrders}
                    onOpenLicenseModal={() => handleSelectWorkspace('license')}
                    onSelectSportOffer={() => {
                      setActiveBrand('sport');
                      handleSearchTrainingSpots('all');
                    }}
                    onOpenCorporate={() => handleSelectWorkspace('corporate')}
                  />
                </aside>
              )}
            </div>
          </div>
        ) : workspace === 'reviews' ? (
          /* Full dedicated Panel Opinie Klientów */
          <div className="max-w-[1100px] mx-auto px-3 sm:px-5 lg:px-6 pt-4 pb-24 space-y-4">
            <div className="mk-card rounded-[22px] overflow-hidden">
              <CustomerReviewsSection
                reviews={reviews}
                onAddReview={handleAddReview}
                mode="panel"
              />
            </div>
          </div>
        ) : (
          /* Sub-panels (Courier, Custom Courier, License, Corporate, Water, Deliveries, Network, Routes) with live Google Map */
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Map column */}
              <div className="lg:col-span-7 flex flex-col mk-card rounded-[22px] overflow-hidden min-h-[300px] h-[42dvh] landscape:h-[56dvh] lg:h-[calc(100dvh-146px)]">
                <div className="relative flex-1 min-h-[240px]">
                  {renderMapElement(false, workspace === 'corporate')}
                </div>
                {workspace === 'corporate' && (
                  <CorporateBottomStrip
                    selectedLicenseeId={selectedLicenseeId}
                    onSelectLicensee={handleSelectLicensee}
                  />
                )}
              </div>

              {/* Active panel column */}
              <div className="lg:col-span-5 mk-card rounded-[22px] overflow-hidden flex flex-col lg:h-[calc(100dvh-146px)]">
                {workspace === 'courier' && (
                  <CourierOnboardingPanel
                    couriers={couriers}
                    orders={orders}
                    courierActive={courierActive}
                    onToggleCourierActive={() => setCourierActive((prev) => !prev)}
                    onActivateCourierToast={showToast}
                  />
                )}

                {workspace === 'custom_courier' && (
                  <ExpressCourierOrderPanel
                    mode="panel"
                    defaultExpanded={true}
                    initialDeliveryLabel={
                      customCourierPrefill.deliveryLabel ?? deliveryAddress.label
                    }
                    initialDeliveryLocation={
                      customCourierPrefill.deliveryLocation ?? deliveryAddress.location
                    }
                    initialPickupName={customCourierPrefill.pickupName}
                    initialPickupAddress={customCourierPrefill.pickupAddress}
                    initialPickupLocation={customCourierPrefill.pickupLocation}
                    trainingSpots={trainingSpots}
                    mapBounds={camera.bounds}
                    isLocating={isLocating}
                    onUseMyLocation={handleLocateUser}
                    onResolveAddress={resolvePlacePrediction}
                    onSearchTrainingSpots={() => handleSearchTrainingSpots('all')}
                    onSubmitCustomOrder={handlePlaceCustomCourierOrder}
                  />
                )}

                {workspace === 'license' && (
                  <LicensePanel
                    simOrders={simOrders}
                    onChangeSimOrders={setSimOrders}
                    onRequestAgreement={showToast}
                  />
                )}

                {workspace === 'corporate' && (
                  <div className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col">
                    <CorporateSidebar
                      selectedLicenseeId={selectedLicenseeId}
                      onSelectLicensee={handleSelectLicensee}
                      aiSyncActive={aiSyncActive}
                      onToggleAiSync={() => {
                        setAiSyncActive((prev) => {
                          const next = !prev;
                          showToast(
                            next
                              ? 'Synchronizacja oferty MK Sport & MK Fit włączona.'
                              : 'Synchronizacja oferty wyłączona.'
                          );
                          return next;
                        });
                      }}
                      onOpenLicenseTab={() => handleSelectWorkspace('license')}
                    />
                  </div>
                )}

                {workspace === 'water' && (
                  <WaterPanel
                    defaultHubId={defaultWaterHubId}
                    mapBounds={camera.bounds}
                    subscriptions={subscriptions}
                    onResolveAddress={resolvePlacePrediction}
                    onCreateSubscription={handleCreateSubscription}
                    onAddOneTimeWaterToCart={handleAddOneTimeWaterToCart}
                    onToggleSubscriptionStatus={(id) =>
                      setSubscriptions((prev) =>
                        prev.map((s) =>
                          s.id === id
                            ? {
                                ...s,
                                status: s.status === 'Aktywny' ? 'Wstrzymany' : 'Aktywny',
                              }
                            : s
                        )
                      )
                    }
                    onDeleteSubscription={(id) => {
                      setSubscriptions((prev) => prev.filter((s) => s.id !== id));
                      showToast('Usunięto abonament wody.');
                    }}
                  />
                )}

                {workspace === 'deliveries' && (
                  <DeliveriesPanel
                    mapBounds={camera.bounds}
                    coverage={coverage}
                    isLocating={isLocating}
                    onCheckPrediction={handleCheckPredictionCoverage}
                    onCheckMyLocation={handleCheckMyLocationCoverage}
                    onRouteCoverage={(cov, from) => {
                      const origin =
                        from === 'venue'
                          ? { label: cov.nearestVenue.name, location: cov.nearestVenue.location }
                          : { label: cov.nearestHub.name, location: cov.nearestHub.location };
                      launchRoute(
                        origin,
                        { label: cov.addressLabel, location: cov.location },
                        'DRIVING',
                        false
                      );
                    }}
                    onOrderForCoverage={(cov) => {
                      setDeliveryAddress({ label: cov.addressLabel, location: cov.location });
                      setFulfillmentSource({ kind: 'venue', id: cov.nearestVenue.id });
                      handleSelectWorkspace('hub');
                    }}
                    orders={orders}
                    onAdvanceOrderStatus={(id) =>
                      setOrders((prev) =>
                        prev.map((o) => {
                          if (o.id !== id) return o;
                          const idx = ORDER_STATUS_FLOW.indexOf(o.status);
                          const nextStatus =
                            ORDER_STATUS_FLOW[Math.min(ORDER_STATUS_FLOW.length - 1, idx + 1)];
                          return { ...o, status: nextStatus };
                        })
                      )
                    }
                    onShowOrderRoute={(order) => {
                      if (!order.addressLocation) {
                        focusMap(order.sourceLocation, 13);
                        return;
                      }
                      launchRoute(
                        { label: order.sourceName, location: order.sourceLocation },
                        { label: order.addressLabel, location: order.addressLocation },
                        'DRIVING',
                        false
                      );
                    }}
                    onGoToMenu={() => handleSelectWorkspace('hub')}
                  />
                )}

                {workspace === 'network' && (
                  <NetworkPanel
                    selectedVoivodeshipId={selectedVoivodeshipId}
                    onChangeVoivodeship={handleSelectVoivodeship}
                    couriers={couriers}
                    selectedEntity={selectedEntity}
                    userLocation={userLocation}
                    isLocating={isLocating}
                    mapBounds={camera.bounds}
                    onLocateUser={handleLocateUser}
                    onResolveAddress={resolvePlacePrediction}
                    onSelectHub={handleSelectHub}
                    onSelectVenue={handleSelectVenue}
                    onSelectCourier={handleSelectCourier}
                    onClearSelection={() => setSelectedEntity(null)}
                    onOrderFromPoint={(src) => {
                      setFulfillmentSource(src);
                      setSelectedLocalId(`${src.kind}:${src.id}`);
                      handleSelectWorkspace('hub');
                    }}
                    onConfigureWaterForHub={(hub) => {
                      setDefaultWaterHubId(hub.id);
                      handleSelectWorkspace('water');
                    }}
                    onRouteFromLocation={(label, location) => {
                      setRouteOrigin({ label, location });
                      handleSelectWorkspace('routes');
                    }}
                    onRouteToLocation={(label, location) => {
                      setRouteDestination({ label, location });
                      handleSelectWorkspace('routes');
                    }}
                  />
                )}

                {workspace === 'routes' && (
                  <RoutesPanel
                    origin={routeOrigin}
                    destination={routeDestination}
                    intermediates={routeIntermediates}
                    travelMode={routeTravelMode}
                    modifiers={routeModifiers}
                    routeInfo={routeInfo}
                    isComputing={isComputingRoute}
                    routeError={routeError}
                    mapBounds={camera.bounds}
                    onChangeOriginText={(text) =>
                      setRouteOrigin((prev) => (prev.label === text ? prev : { label: text }))
                    }
                    onSelectOriginPrediction={async (pred, reset) => {
                      const resolved = await resolvePlacePrediction(pred, reset);
                      setRouteOrigin({
                        label: resolved.label,
                        location: resolved.location,
                        placeId: resolved.placeId,
                      });
                    }}
                    onUseMyLocationAsOrigin={handleLocateUser}
                    isLocating={isLocating}
                    onChangeDestinationText={(text) =>
                      setRouteDestination((prev) => (prev.label === text ? prev : { label: text }))
                    }
                    onSelectDestinationPrediction={async (pred, reset) => {
                      const resolved = await resolvePlacePrediction(pred, reset);
                      setRouteDestination({
                        label: resolved.label,
                        location: resolved.location,
                        placeId: resolved.placeId,
                      });
                    }}
                    onAddIntermediate={() =>
                      setRouteIntermediates((prev) =>
                        prev.length < 4 ? [...prev, { label: '' }] : prev
                      )
                    }
                    onRemoveIntermediate={(idx) =>
                      setRouteIntermediates((prev) => prev.filter((_, i) => i !== idx))
                    }
                    onChangeIntermediateText={(idx, text) =>
                      setRouteIntermediates((prev) =>
                        prev.map((ep, i) => (i === idx ? { label: text } : ep))
                      )
                    }
                    onSelectIntermediatePrediction={async (idx, pred, reset) => {
                      const resolved = await resolvePlacePrediction(pred, reset);
                      setRouteIntermediates((prev) =>
                        prev.map((ep, i) =>
                          i === idx
                            ? {
                                label: resolved.label,
                                location: resolved.location,
                                placeId: resolved.placeId,
                              }
                            : ep
                        )
                      );
                    }}
                    onSwapEndpoints={() => {
                      setRouteOrigin(routeDestination);
                      setRouteDestination(routeOrigin);
                    }}
                    onChangeTravelMode={setRouteTravelMode}
                    onChangeModifiers={setRouteModifiers}
                    onComputeRoute={handleComputeRoute}
                    onClearRoute={handleClearRoute}
                    onFocusLocation={focusMap}
                    onApplyPresetRoute={(origin, dest, mode) =>
                      launchRoute(origin, dest, mode, false)
                    }
                    mapType={mapType}
                    onChangeMapType={setMapType}
                    layers={layers}
                    onToggleLayer={handleToggleLayer}
                    visibility={visibility}
                    onToggleVisibility={handleToggleVisibility}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Expandable panel menu sheet accessible on ALL screen sizes from the bottom dock */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#120D0A]/45 backdrop-blur-[1px] flex items-end lg:items-end lg:justify-center lg:pb-20"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-label="Rozwijane menu paneli"
            className="w-full lg:max-w-xl max-h-[78dvh] overflow-y-auto karto-scroll rounded-t-[24px] lg:rounded-[24px] mk-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom)+58px)] lg:pb-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE5D7] dark:border-[#3A2B1F] pb-2.5">
              <span className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
                Wybierz panel MK Express
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Zamknij menu"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#7D644B] hover:text-[#261A11] dark:hover:text-[#F6ECDC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  id: 'hub' as const,
                  label: 'Panel Klienta',
                  hint: 'Oferta, koszyk i zamówienia',
                  Icon: User,
                },
                {
                  id: 'courier' as const,
                  label: `Panel Kuriera · ${courierActive ? 'Aktywny' : 'Pauza'}`,
                  hint: 'Umowa, wynajem EV/Cargo i subkonto',
                  Icon: Bike,
                },
                {
                  id: 'license' as const,
                  label: 'Panel Licencyjny',
                  hint: 'Model 60/40 i symulator',
                  Icon: Store,
                },
                {
                  id: 'reviews' as const,
                  label: 'Panel Opinie Klientów',
                  hint: `${reviews.length} zweryfikowanych opinii`,
                  Icon: MessageSquareQuote,
                },
              ].map(({ id, label, hint, Icon }) => {
                const active = workspace === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectWorkspace(id)}
                    className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                      active
                        ? 'mk-bronze-btn'
                        : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E7DAC7] dark:border-[#3B2C20] hover:border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#E5C785]/15 text-[#F0CF89]'
                          : 'bg-[#F1E6D4] dark:bg-[#2A1E15] text-[#9A6E2A] dark:text-[#E2C17A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{label}</div>
                      <div
                        className={`text-[10.5px] truncate ${
                          active ? 'text-[#E3CFA9]' : 'text-[#7D644B] dark:text-[#B49D83]'
                        }`}
                      >
                        {hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleSelectWorkspace('custom_courier')}
              className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                workspace === 'custom_courier'
                  ? 'mk-gold-btn'
                  : 'bg-[#F7EFE0] dark:bg-[#241A12] border-[#DFC597] dark:border-[#5C4327] hover:border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl mk-gold-btn flex items-center justify-center shrink-0">
                  <PackagePlus className="w-4 h-4 text-[#1F140C]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">
                    Kurier Express · Zakupy Mini i lokale spoza sieci
                  </div>
                  <div className="text-[10.5px] text-[#6E5640] dark:text-[#D5C1A8] truncate">
                    Konfigurator z przejrzystą marżą 12% i opłatą kurierską
                  </div>
                </div>
              </div>
            </button>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
              {[
                { id: 'water' as const, label: 'Woda w abonamencie', Icon: Droplets },
                { id: 'corporate' as const, label: 'Corporate Dashboard', Icon: LayoutDashboard },
                {
                  id: 'deliveries' as const,
                  label:
                    activeOrdersCount > 0 ? `Dostawy (${activeOrdersCount})` : 'Dostawy i strefa',
                  Icon: Package,
                },
                { id: 'network' as const, label: 'Lokalizator lokali', Icon: Building2 },
                { id: 'routes' as const, label: 'Planer tras', Icon: Route },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectWorkspace(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                    workspace === id
                      ? 'mk-bronze-btn'
                      : 'bg-[#FFFDFA] dark:bg-[#231912] border-[#E2D3BC] dark:border-[#463426] hover:border-[#C89A4B] text-[#4F3B2A] dark:text-[#DECBAE]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" />
                  <span>{label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFFDFA] dark:bg-[#231912] border border-[#E2D3BC] dark:border-[#463426] hover:border-[#C89A4B] text-[#4F3B2A] dark:text-[#DECBAE] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-[#E2C17A]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#9A6E2A]" />
                )}
                <span>{theme === 'dark' ? 'Motyw jasny' : 'Motyw ciemny'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSessionMode(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFFDFA] dark:bg-[#231912] border border-[#E2D3BC] dark:border-[#463426] hover:border-[#C89A4B] text-[#4F3B2A] dark:text-[#DECBAE] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" />
                <span>Ekran logowania</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal bottom navigation dock (full-width on phone/tablet, sleek centered floating dock on desktop) */}
      <nav
        aria-label="Dolna nawigacja aplikacji"
        className="fixed bottom-0 inset-x-0 lg:bottom-3.5 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 z-40 bg-[#FFFDFA]/96 dark:bg-[#18110C]/96 backdrop-blur-md border-t lg:border border-[#E2D3BC] dark:border-[#463426] lg:rounded-full pb-[env(safe-area-inset-bottom)] lg:pb-0 shadow-[0_-6px_24px_-12px_rgba(36,23,15,0.22)] lg:shadow-[0_14px_34px_-14px_rgba(24,15,9,0.45)]"
      >
        <div className="grid grid-cols-5 lg:flex lg:items-center lg:gap-1 h-14 landscape:h-12 lg:h-13 max-w-2xl mx-auto px-1 lg:px-2.5">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setWorkspace('hub');
              window.setTimeout(() => scrollToSection('oferta-produktow'), 40);
            }}
            className={`flex flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-1.5 lg:px-3.5 lg:py-2 lg:rounded-full text-[10px] lg:text-xs font-semibold cursor-pointer transition-colors ${
              isHome && !mobileMenuOpen
                ? 'text-[#8C6222] dark:text-[#F0CF89] lg:bg-[#F3E7D2] lg:dark:bg-[#2A1E15]'
                : 'text-[#7D644B] dark:text-[#B49D83] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
            }`}
          >
            <Coffee className="w-4 h-4" aria-hidden="true" />
            <span>Oferta</span>
          </button>

          <button
            type="button"
            onClick={() => {
              openGpsMenuOnMap();
              if (trainingSpots.length === 0) {
                handleSearchTrainingSpots('all');
              }
            }}
            className={`flex flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-1.5 lg:px-3.5 lg:py-2 lg:rounded-full text-[10px] lg:text-xs font-semibold cursor-pointer transition-colors ${
              trainingSpots.length > 0 || workspace === 'routes'
                ? 'text-[#8C6222] dark:text-[#F0CF89] lg:bg-[#F3E7D2] lg:dark:bg-[#2A1E15]'
                : 'text-[#7D644B] dark:text-[#B49D83] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
            }`}
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">Plener GPS</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectWorkspace('custom_courier')}
            className={`flex flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-1.5 lg:px-3.5 lg:py-2 lg:rounded-full text-[10px] lg:text-xs font-semibold cursor-pointer transition-colors ${
              workspace === 'custom_courier' && !mobileMenuOpen
                ? 'text-[#8C6222] dark:text-[#F0CF89] lg:bg-[#F3E7D2] lg:dark:bg-[#2A1E15]'
                : 'text-[#7D644B] dark:text-[#B49D83] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
            }`}
          >
            <PackagePlus className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">Kurier</span>
          </button>

          <button
            type="button"
            onClick={handleCartButtonClick}
            className="relative flex flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-1.5 lg:px-3.5 lg:py-2 lg:rounded-full text-[10px] lg:text-xs font-semibold text-[#7D644B] dark:text-[#B49D83] hover:text-[#8C6222] dark:hover:text-[#F0CF89] cursor-pointer transition-colors"
          >
            <span className="relative">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full mk-gold-btn font-mono tabular-nums text-[9px] font-extrabold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </span>
            <span>Koszyk</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            className={`flex flex-col lg:flex-row items-center justify-center gap-0.5 lg:gap-1.5 lg:px-3.5 lg:py-2 lg:rounded-full text-[10px] lg:text-xs font-semibold cursor-pointer transition-colors ${
              mobileMenuOpen || (!isHome && workspace !== 'custom_courier')
                ? 'text-[#8C6222] dark:text-[#F0CF89] lg:bg-[#2D1E14] lg:text-[#F0CF89]'
                : 'text-[#7D644B] dark:text-[#B49D83] hover:text-[#261A11] dark:hover:text-[#F6ECDC]'
            }`}
          >
            <span className="inline-flex items-center">
              <Menu className="w-4 h-4" aria-hidden="true" />
              <ChevronDown
                className={`w-3 h-3 transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </span>
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {/* Cart drawer (used when user opens Cart from sub-panels) */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        sourceName={activeSourceMeta.name}
        initialAddress={deliveryAddress.label}
        initialLocation={deliveryAddress.location}
        mapBounds={camera.bounds}
        isLocating={isLocating}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={() => setCart([])}
        onResolveAddress={resolvePlacePrediction}
        onUseMyLocation={handleLocateUser}
        onPlaceOrder={placeOrderRecord}
      />

      {/* Subtle warm bronze toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 lg:bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full mk-bronze-btn text-xs font-semibold shadow-xl max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  if (!MAPS_API_KEY) {
    return <AppWorkspace />;
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="pl" region="PL">
      <AppWorkspace />
    </APIProvider>
  );
}
