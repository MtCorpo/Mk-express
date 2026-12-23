export type SidebarTab = 'network' | 'menu' | 'water' | 'deliveries' | 'routes';

export type AppWorkspaceMode =
  | 'hub'
  | 'custom_courier'
  | 'corporate'
  | 'water'
  | 'courier'
  | 'license'
  | 'reviews'
  | 'deliveries'
  | 'routes'
  | 'network';

export type CourierChannel = 'partner_pyszne' | 'partner_uber' | 'mk_home' | 'pickup';

export type PaymentMethod =
  | 'blik'
  | 'express_transfer'
  | 'cod_cash'
  | 'courier_subaccount';

export interface CashSettlementBreakdown {
  cashCollectedPln: number;
  venueSharePln: number;
  courierEarningsPln: number;
  platformFeePln: number;
}

export interface CustomerReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  category: 'MK Express' | 'MK Sport' | 'MK Fit' | 'Woda' | 'Dostawa';
  comment: string;
  dateLabel: string;
  verified: boolean;
}

export type ExpressDrawerTab = 'shop' | 'courier' | 'license';

export type DeliveryTargetType = 'Trening' | 'Adres';

export type OutdoorSpotFilter = 'all' | 'bieganie' | 'silownia' | 'stadion';

export interface TrainingSpot {
  id: string;
  name: string;
  address: string;
  categoryLabel: string;
  location: google.maps.LatLngLiteral;
  distanceMeters: number;
  rating?: number;
  placeId?: string;
}

export type PoiCategoryId =
  | 'ladowarki'
  | 'muzea'
  | 'kina'
  | 'restauracje'
  | 'hotele'
  | 'parkingi';

export interface PoiPoint {
  id: string;
  type: PoiCategoryId;
  label: string;
  city: string;
  voivodeshipId: string;
  subtitle: string;
  location: google.maps.LatLngLiteral;
}

export interface LicenseeRecord {
  id: string;
  code: string;
  name: string;
  city: string;
  voivodeshipId: string;
  status: 'Aktywny' | 'W przygotowaniu';
  progressPercent: number;
  dailyOrders: number;
  tablesCount: number;
  trainingHub: boolean;
  venueId?: string;
  hubId: string;
  location: google.maps.LatLngLiteral;
}

export type ThemeMode = 'light' | 'dark';

export type MapTypeOption = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

export type TravelModeOption = 'DRIVING' | 'WALKING' | 'BICYCLING' | 'TRANSIT';

export interface MapLayersState {
  traffic: boolean;
  transit: boolean;
  bicycling: boolean;
}

export interface NetworkVisibilityState {
  hubs: boolean;
  venues: boolean;
  couriers: boolean;
  zones: boolean;
  clusterAtLowZoom: boolean;
}

export interface Voivodeship {
  id: string;
  code: string;
  name: string;
  capital: string;
  center: google.maps.LatLngLiteral;
  zoom: number;
}

export type HubTier = 'regional' | 'central';

export interface HubLocation {
  id: string;
  code: string;
  name: string;
  voivodeshipId: string;
  voivodeshipName: string;
  city: string;
  zoneLabel: string;
  address: string;
  postalCode: string;
  tier: HubTier;
  location: google.maps.LatLngLiteral;
  deliveryRadiusMeters: number;
  waterStockCrates: number;
  dailyCapacity: number;
  hours: string;
  weekendHours: string;
  coldChain: boolean;
  expressEtaRange: string;
  venueCount: number;
  activeCouriers: number;
}

export interface BreakfastVenue {
  id: string;
  code: string;
  name: string;
  hubId: string;
  hubCode: string;
  voivodeshipId: string;
  voivodeshipName: string;
  city: string;
  district: string;
  address: string;
  postalCode: string;
  location: google.maps.LatLngLiteral;
  deliveryRadiusMeters: number;
  hours: string;
  weekendHours: string;
  isOpen: boolean;
  prepMinutes: number;
  expressEtaMinutes: number;
  pickupReady: boolean;
  waterHandover: boolean;
  specialty: string;
}

export type CourierVehicle = 'Rower elektryczny' | 'Skuter' | 'Auto chłodnia' | 'Cargo e-bike';
export type CourierStatus = 'Dostępny' | 'W dostawie' | 'Odbiór w hubie';

export interface CourierUnit {
  id: string;
  code: string;
  name: string;
  hubId: string;
  hubCode: string;
  voivodeshipId: string;
  city: string;
  vehicle: CourierVehicle;
  status: CourierStatus;
  baseLocation: google.maps.LatLngLiteral;
  location: google.maps.LatLngLiteral;
  etaMinutes: number;
  carriesWaterCrates: boolean;
  completedToday: number;
  headingDeg: number;
}

export type SelectedEntity =
  | { kind: 'hub'; id: string }
  | { kind: 'venue'; id: string }
  | { kind: 'courier'; id: string }
  | null;

export type MenuCategoryId =
  | 'all'
  | 'kawa'
  | 'herbata'
  | 'bulki'
  | 'pakiety'
  | 'partnerskie';

export interface MenuItem {
  id: string;
  category: Exclude<MenuCategoryId, 'all'>;
  name: string;
  description: string;
  pricePln: number;
  portionLabel: string;
  kcal?: number;
  proteinG?: number;
  prepMinutes: number;
  partnerBrand?: string;
  image: string;
  tagsText: string;
  rating?: string;
  tag?: string;
  diet?: boolean;
  isAvailableInHub?: boolean;
}

export type WaterKind = 'niegazowana' | 'lekko_gazowana' | 'gazowana' | 'miks';
export type WaterPackaging = 'szklo_075' | 'rpet_05' | 'galon_189';
export type WaterCadence = 'codziennie' | '2x_tydzien' | '1x_tydzien' | 'co_2_tygodnie';
export type DeliveryWindow = '06:30–08:00' | '08:00–10:00' | '10:00–12:00' | 'Ekspres < 25 min';

export interface WaterSubscription {
  id: string;
  waterKind: WaterKind;
  packaging: WaterPackaging;
  unitsPerDelivery: number;
  cadence: WaterCadence;
  window: DeliveryWindow;
  addressLabel: string;
  addressLocation?: google.maps.LatLngLiteral;
  hubId: string;
  hubName: string;
  pricePerDeliveryPln: number;
  monthlyEstimatePln: number;
  discountPercent: number;
  handDelivery: boolean;
  returnEmptyBottles: boolean;
  status: 'Aktywny' | 'Wstrzymany';
  nextDeliveryLabel: string;
  createdAt: string;
}

export interface CartItem {
  id: string;
  title: string;
  subtitle: string;
  unitPricePln: number;
  quantity: number;
  image: string;
  kind: 'menu' | 'water_trial';
}

export interface ExpressOrder {
  id: string;
  orderNumber: string;
  itemsSummary: string;
  itemCount: number;
  totalPln: number;
  deliveryMode: 'express' | 'pickup';
  orderKind?: 'catalog' | 'mini_shopping' | 'external_venue';
  courierChannel?: CourierChannel;
  paymentMethod?: PaymentMethod;
  paymentLabel?: string;
  storePricePln?: number;
  serviceMarginPln?: number;
  courierFeePln?: number;
  marginAccepted?: boolean;
  subaccountSettlement?: CashSettlementBreakdown;
  addressLabel: string;
  addressLocation?: google.maps.LatLngLiteral;
  sourceKind: 'hub' | 'venue';
  sourceId: string;
  sourceName: string;
  sourceLocation: google.maps.LatLngLiteral;
  courierId?: string;
  courierLabel?: string;
  etaMinutes: number;
  status: 'Przyjęte' | 'W przygotowaniu' | 'Kurier w drodze' | 'Doręczone';
  createdAt: string;
}

export type MapFocusCard =
  | { kind: 'training'; spot: TrainingSpot }
  | { kind: 'poi'; poi: PoiPoint }
  | { kind: 'hub'; hub: HubLocation }
  | { kind: 'venue'; venue: BreakfastVenue }
  | { kind: 'courier'; courier: CourierUnit };

export interface DeliveryCoverageResult {
  addressLabel: string;
  location: google.maps.LatLngLiteral;
  nearestHub: HubLocation;
  hubDistanceMeters: number;
  inHubZone: boolean;
  nearestVenue: BreakfastVenue;
  venueDistanceMeters: number;
  inVenueZone: boolean;
  nearestCourier: CourierUnit;
  courierDistanceMeters: number;
  estimatedEtaMinutes: number;
  expressAvailable: boolean;
}

export interface RouteEndpoint {
  label: string;
  location?: google.maps.LatLngLiteral;
  placeId?: string;
}

export interface RouteModifiersState {
  avoidHighways: boolean;
  avoidTolls: boolean;
  avoidFerries: boolean;
}

export interface RouteStepInfo {
  id: string;
  instruction: string;
  maneuver: string;
  distanceMeters: number;
  durationMillis: number;
  startLocation?: google.maps.LatLngLiteral;
}

export interface ComputedRouteInfo {
  distanceMeters: number;
  durationMillis: number;
  steps: RouteStepInfo[];
  waypointLocations: google.maps.LatLngLiteral[];
}

export interface MeasurePoint {
  id: string;
  location: google.maps.LatLngLiteral;
}

export interface CameraInfo {
  center: google.maps.LatLngLiteral;
  zoom: number;
  bounds?: google.maps.LatLngBoundsLiteral;
}
