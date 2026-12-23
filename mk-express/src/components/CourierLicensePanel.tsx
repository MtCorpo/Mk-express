import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bike,
  Calculator,
  Car,
  CheckCircle2,
  CreditCard,
  Droplet,
  FileCheck2,
  IdCard,
  KeyRound,
  Power,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import type { CourierUnit, ExpressOrder } from '../types/maps';
import { formatPln } from '../utils/geo';

type PayoutCadence = 'weekly' | 'instant';
type TransportMode = 'own' | 'rental';
type OwnVehicleId = 'ebike' | 'hulajnoga' | 'skuter' | 'auto';
type RentalVehicleId = 'cargo_bike' | 'scooter' | 'city_ev' | 'city_hybrid';
type RentalPlanId = 'weekly_flex' | 'symbolic_guaranteed' | 'rent_to_own';
type RentalPartnerId = 'cityfleet' | 'ecoride' | 'hubmobil';

interface RentalVehicleSpec {
  id: RentalVehicleId;
  name: string;
  shortLabel: string;
  normalWeeklyPln: number;
  symbolicWeeklyPln: number;
  ownTrackWeeklyPln: number;
  baseDepositPln: number;
  requiresCatB: boolean;
  minDailyRidesForRebate: number;
  avgRideFeePln: number;
  rangeNote: string;
}

const RENTAL_VEHICLES: RentalVehicleSpec[] = [
  {
    id: 'scooter',
    name: 'Hulajnoga elektryczna PRO',
    shortLabel: 'Hulajnoga',
    normalWeeklyPln: 120,
    symbolicWeeklyPln: 19,
    ownTrackWeeklyPln: 49,
    baseDepositPln: 200,
    requiresCatB: false,
    minDailyRidesForRebate: 4,
    avgRideFeePln: 11.5,
    rangeNote: 'Zasięg ~55 km · bez kat. B',
  },
  {
    id: 'cargo_bike',
    name: 'Rower Cargo E-bike',
    shortLabel: 'Rower Cargo',
    normalWeeklyPln: 190,
    symbolicWeeklyPln: 29,
    ownTrackWeeklyPln: 69,
    baseDepositPln: 350,
    requiresCatB: false,
    minDailyRidesForRebate: 5,
    avgRideFeePln: 13.0,
    rangeNote: 'Box termo + woda · bez kat. B',
  },
  {
    id: 'city_ev',
    name: 'Pojazd miejski Elektryk (EV)',
    shortLabel: 'Elektryk EV',
    normalWeeklyPln: 480,
    symbolicWeeklyPln: 59,
    ownTrackWeeklyPln: 149,
    baseDepositPln: 900,
    requiresCatB: true,
    minDailyRidesForRebate: 6,
    avgRideFeePln: 15.5,
    rangeNote: 'Wymagana kat. B · ładowanie w hubie',
  },
  {
    id: 'city_hybrid',
    name: 'Pojazd miejski Hybryda',
    shortLabel: 'Hybryda',
    normalWeeklyPln: 520,
    symbolicWeeklyPln: 69,
    ownTrackWeeklyPln: 165,
    baseDepositPln: 1000,
    requiresCatB: true,
    minDailyRidesForRebate: 6,
    avgRideFeePln: 16.0,
    rangeNote: 'Wymagana kat. B · zasięg międzymiejski',
  },
];

const RENTAL_PARTNERS: Array<{
  id: RentalPartnerId;
  name: string;
  cityTag: string;
  depositMultiplier: number;
  rateMultiplier: number;
  note: string;
}> = [
  {
    id: 'cityfleet',
    name: 'CityFleet Miejska',
    cityTag: '16 woj. · EV/Hybryda',
    depositMultiplier: 1.0,
    rateMultiplier: 1.0,
    note: 'Standardowa kaucja zwrotna',
  },
  {
    id: 'ecoride',
    name: 'EcoRide Lokalna',
    cityTag: 'Cargo & Hulajnogi',
    depositMultiplier: 0.85,
    rateMultiplier: 0.96,
    note: '−15% kaucji dla kurierów MK',
  },
  {
    id: 'hubmobil',
    name: 'HubMobil Partner',
    cityTag: 'Opcja na własność',
    depositMultiplier: 1.1,
    rateMultiplier: 0.94,
    note: 'Najniższa rata wykupu',
  },
];

const OPENING_SUBACCOUNT_PLN = 420.0;

interface CourierOnboardingPanelProps {
  couriers: CourierUnit[];
  orders?: ExpressOrder[];
  courierActive?: boolean;
  onToggleCourierActive?: () => void;
  onActivateCourierToast: (msg: string) => void;
}

export function CourierOnboardingPanel({
  couriers,
  orders = [],
  courierActive: controlledActive,
  onToggleCourierActive,
  onActivateCourierToast,
}: CourierOnboardingPanelProps) {
  const [internalActive, setInternalActive] = useState(true);
  const isCourierActive = controlledActive ?? internalActive;

  // Flexible unregulated work agreement & payout cadence
  const [contractAccepted, setContractAccepted] = useState(true);
  const [payoutCadence, setPayoutCadence] = useState<PayoutCadence>('weekly');
  const [withdrawnPln, setWithdrawnPln] = useState(0);

  // Documents & verifications
  const [sanepidVerified, setSanepidVerified] = useState(false);
  const [catBVerified, setCatBVerified] = useState(false);

  // Transport mode: own vehicle vs MK Express partner rental
  const [transportMode, setTransportMode] = useState<TransportMode>('rental');
  const [ownVehicle, setOwnVehicle] = useState<OwnVehicleId>('ebike');
  const [rentalVehicleId, setRentalVehicleId] = useState<RentalVehicleId>('cargo_bike');
  const [rentalPartnerId, setRentalPartnerId] = useState<RentalPartnerId>('cityfleet');
  const [rentalPlan, setRentalPlan] = useState<RentalPlanId>('symbolic_guaranteed');
  const [privateUseEnabled, setPrivateUseEnabled] = useState(true);
  const [liabilityAccepted, setLiabilityAccepted] = useState(false);

  // Automated rental & "mikro-kropelka" split calculator sliders
  const [dailyRides, setDailyRides] = useState<number>(6);
  const [workDaysPerWeek, setWorkDaysPerWeek] = useState<number>(5);

  const selectedVehicle = useMemo(
    () => RENTAL_VEHICLES.find((v) => v.id === rentalVehicleId) ?? RENTAL_VEHICLES[1],
    [rentalVehicleId]
  );
  const selectedPartner = useMemo(
    () => RENTAL_PARTNERS.find((p) => p.id === rentalPartnerId) ?? RENTAL_PARTNERS[0],
    [rentalPartnerId]
  );

  // Sub-account live cash settlement calculation (Lokal ↔ Kurier)
  const subaccountStats = useMemo(() => {
    const cashOrders = orders.filter(
      (o) => o.paymentMethod === 'courier_subaccount' && o.subaccountSettlement
    );
    const totalCashCollected = cashOrders.reduce(
      (sum, o) => sum + (o.subaccountSettlement?.cashCollectedPln ?? 0),
      0
    );
    const totalVenueDeduction = cashOrders.reduce(
      (sum, o) => sum + (o.subaccountSettlement?.venueSharePln ?? 0),
      0
    );
    const totalCourierEarnings = cashOrders.reduce(
      (sum, o) => sum + (o.subaccountSettlement?.courierEarningsPln ?? 0),
      0
    );
    const currentBalance = Math.max(
      0,
      Number((OPENING_SUBACCOUNT_PLN - totalVenueDeduction - withdrawnPln).toFixed(2))
    );
    return {
      cashOrdersCount: cashOrders.length,
      totalCashCollected,
      totalVenueDeduction,
      totalCourierEarnings,
      currentBalance,
    };
  }, [orders, withdrawnPln]);

  // Automated calculator for rental rebate & "mikro-kropelka" revenue split
  const calc = useMemo(() => {
    const weeklyRides = dailyRides * workDaysPerWeek;
    const avgBasketPln = 36;
    const weeklyGmv = weeklyRides * avgBasketPln;
    const normalWeekly = Math.round(selectedVehicle.normalWeeklyPln * selectedPartner.rateMultiplier);
    const depositPln = Math.round(
      (selectedVehicle.baseDepositPln * selectedPartner.depositMultiplier) / 10
    ) * 10;

    const meetsGuarantee = dailyRides >= selectedVehicle.minDailyRidesForRebate;
    const guaranteeRatio = Math.min(1, dailyRides / selectedVehicle.minDailyRidesForRebate);

    let effectiveWeeklyRental = normalWeekly;
    if (transportMode === 'own') {
      effectiveWeeklyRental = 0;
    } else if (rentalPlan === 'symbolic_guaranteed') {
      const targetSymbolic = Math.round(
        selectedVehicle.symbolicWeeklyPln * selectedPartner.rateMultiplier
      );
      effectiveWeeklyRental = meetsGuarantee
        ? targetSymbolic
        : Math.round(normalWeekly - (normalWeekly - targetSymbolic) * guaranteeRatio * 0.55);
    } else if (rentalPlan === 'rent_to_own') {
      const targetOwn = Math.round(
        selectedVehicle.ownTrackWeeklyPln * selectedPartner.rateMultiplier
      );
      effectiveWeeklyRental = meetsGuarantee
        ? targetOwn
        : Math.round(normalWeekly - (normalWeekly - targetOwn) * guaranteeRatio * 0.5);
    } else {
      // weekly_flex still earns partial rebate when guarantee met
      effectiveWeeklyRental = meetsGuarantee ? Math.round(normalWeekly * 0.55) : normalWeekly;
    }

    const rentalRebateFromPartner =
      transportMode === 'rental' ? Math.max(0, normalWeekly - effectiveWeeklyRental) : 0;

    const grossCourierWeekly = Number((weeklyRides * selectedVehicle.avgRideFeePln).toFixed(2));
    // Automatic "mikro-kropelka" platform split: ~2.5% micro-drop from each order, venue pool ~62% of basket
    const microDropWeekly = Number((weeklyRides * 0.95).toFixed(2));
    const localVenueShareWeekly = Number((weeklyGmv * 0.58).toFixed(2));
    const rentalPoolWeekly =
      transportMode === 'rental' ? effectiveWeeklyRental : 0;
    const netCourierWeekly = Number(
      Math.max(0, grossCourierWeekly - rentalPoolWeekly - microDropWeekly).toFixed(2)
    );
    const perRideMicroDrop = 0.95;
    const perRideRentalDeduction =
      weeklyRides > 0 ? Number((rentalPoolWeekly / weeklyRides).toFixed(2)) : 0;
    const perRideNet = Number(
      Math.max(0, selectedVehicle.avgRideFeePln - perRideRentalDeduction - perRideMicroDrop).toFixed(2)
    );

    const splitSum = Math.max(1, netCourierWeekly + rentalPoolWeekly + microDropWeekly);
    const pctCourier = Math.round((netCourierWeekly / splitSum) * 100);
    const pctRental = Math.round((rentalPoolWeekly / splitSum) * 100);
    const pctMicro = Math.max(0, 100 - pctCourier - pctRental);

    return {
      weeklyRides,
      normalWeekly,
      depositPln,
      meetsGuarantee,
      effectiveWeeklyRental,
      rentalRebateFromPartner,
      grossCourierWeekly,
      microDropWeekly,
      localVenueShareWeekly,
      rentalPoolWeekly,
      netCourierWeekly,
      netCourierMonthly: Math.round(netCourierWeekly * 4.3),
      perRideRentalDeduction,
      perRideMicroDrop,
      perRideNet,
      pctCourier,
      pctRental,
      pctMicro,
    };
  }, [dailyRides, rentalPartnerId, rentalPlan, selectedPartner, selectedVehicle, transportMode, workDaysPerWeek]);

  const availableCount =
    couriers.filter((c) => c.status === 'Dostępny').length + (isCourierActive ? 1 : 0);
  const activeDeliveryCount = couriers.filter((c) => c.status === 'W dostawie').length;

  const needsCatB = transportMode === 'rental' && selectedVehicle.requiresCatB;
  const canActivate =
    contractAccepted &&
    (transportMode === 'own' || (liabilityAccepted && (!needsCatB || catBVerified)));

  const handleToggleActive = () => {
    if (onToggleCourierActive) {
      onToggleCourierActive();
    } else {
      setInternalActive((prev) => !prev);
    }
    const next = !isCourierActive;
    onActivateCourierToast(
      next
        ? 'Status kuriera: AKTYWNY — przyjmujesz kursy i dostawy w pobliżu.'
        : 'Status kuriera: NIEAKTYWNY — pauza bez konsekwencji w elastycznym grafiku.'
    );
  };

  const handleRequestPayout = () => {
    if (subaccountStats.currentBalance <= 0) {
      onActivateCourierToast('Brak wolnych środków do wypłaty na subkoncie kuriera.');
      return;
    }
    const payoutAmt = Math.min(subaccountStats.currentBalance, 150);
    if (payoutCadence === 'instant') {
      setWithdrawnPln((prev) => Number((prev + payoutAmt).toFixed(2)));
      onActivateCourierToast(
        `Wypłata natychmiastowa ${formatPln(payoutAmt)} zlecona na Twoje konto (do 2 min).`
      );
    } else {
      onActivateCourierToast(
        `Zaplanowano automatyczne rozliczenie tygodniowe (${formatPln(subaccountStats.currentBalance)} w poniedziałek).`
      );
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-3.5 sm:p-4 space-y-3.5 text-xs">
      {/* 1. Status Kuriera toggle (Aktywny / Nieaktywny) + header */}
      <div className="rounded-2xl border border-[#DFC597] dark:border-[#5C4327] bg-gradient-to-br from-[#F7EFE0] via-[#FBF6ED] to-[#F2E5CE] dark:from-[#261B12] dark:via-[#1E150E] dark:to-[#18100A] p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isCourierActive ? 'bg-emerald-500 animate-pulse' : 'bg-[#A1896F]'
                }`}
              />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6222] dark:text-[#E2C17A]">
                Umowa bez sztywnych godzin · czas nieokreślony
              </span>
            </div>
            <h3 className="font-display font-extrabold text-sm text-[#261A11] dark:text-[#F6ECDC] mt-0.5">
              Panel Kuriera MK Express
            </h3>
            <p className="text-[11px] text-[#5D4632] dark:text-[#CBB69C] mt-0.5 leading-snug">
              Nieregulowany system pracy — włączasz dostępność kiedy chcesz, a gwarancja kilku
              kursów dziennie obniża wynajem pojazdu do stawki symbolicznej.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isCourierActive}
            onClick={handleToggleActive}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              isCourierActive
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-600 shadow-sm'
                : 'bg-[#E9DEC9] dark:bg-[#2B1F16] text-[#5D4632] dark:text-[#B49D83] border-[#D1BEA0] dark:border-[#4A3728]'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isCourierActive ? 'Aktywny' : 'Nieaktywny'}</span>
          </button>
        </div>

        {/* Live network snapshot */}
        <div className="grid grid-cols-3 divide-x divide-[#DFC597]/70 dark:divide-[#463426] rounded-xl bg-[#FFFDFA]/85 dark:bg-[#140E0A]/80 border border-[#E7DAC7] dark:border-[#3A2B1F] overflow-hidden">
          <div className="px-2.5 py-2">
            <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">Flota PL</div>
            <div className="font-mono tabular-nums text-sm font-extrabold text-[#261A11] dark:text-[#F6ECDC]">
              {couriers.length}
            </div>
          </div>
          <div className="px-2.5 py-2">
            <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">Dostępni</div>
            <div className="font-mono tabular-nums text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
              {availableCount}
            </div>
          </div>
          <div className="px-2.5 py-2">
            <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">W trasie</div>
            <div className="font-mono tabular-nums text-sm font-extrabold text-[#9A6E2A] dark:text-[#F0CF89]">
              {activeDeliveryCount}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Subkonto kuriera — rozliczenia gotówkowe (Lokal ↔ Kurier) + tryb wypłaty */}
      <div className="rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] bg-[#FFFDFA] dark:bg-[#1C140F] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg mk-bronze-btn flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5 text-[#F0CF89]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="font-bold text-[#261A11] dark:text-[#F6ECDC] leading-tight truncate">
                Subkonto kuriera · Lokal ↔ Kurier
              </div>
              <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83] truncate">
                Rozliczenia gotówkowe ({subaccountStats.cashOrdersCount} kursów) i wypłaty
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[9.5px] uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83]">
              Saldo
            </div>
            <div className="font-mono tabular-nums text-base font-extrabold mk-gold-text">
              {formatPln(subaccountStats.currentBalance)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[10px] bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#EFE5D7] dark:border-[#33251B] rounded-xl p-2">
          <div>
            <span className="block text-[#7D644B] dark:text-[#B49D83]">Gotówka</span>
            <span className="font-mono tabular-nums font-bold text-[#261A11] dark:text-[#F6ECDC]">
              {formatPln(subaccountStats.totalCashCollected)}
            </span>
          </div>
          <div>
            <span className="block text-[#7D644B] dark:text-[#B49D83]">→ Lokal</span>
            <span className="font-mono tabular-nums font-bold text-[#9A6E2A] dark:text-[#E2C17A]">
              −{formatPln(subaccountStats.totalVenueDeduction)}
            </span>
          </div>
          <div>
            <span className="block text-[#7D644B] dark:text-[#B49D83]">Twój kurs</span>
            <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
              +{formatPln(subaccountStats.totalCourierEarnings)}
            </span>
          </div>
        </div>

        {/* Payout cadence selector: Weekly vs Instant on demand */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83]">
            Harmonogram rozliczeń i wypłat
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPayoutCadence('weekly')}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                payoutCadence === 'weekly'
                  ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                  : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
              }`}
            >
              <div className="text-[11px] font-bold leading-tight">Tygodniowe (0 zł)</div>
              <div className="text-[9.5px] text-[#7D644B] dark:text-[#B49D83] mt-0.5">
                Auto-przelew w poniedziałek
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPayoutCadence('instant')}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                payoutCadence === 'instant'
                  ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                  : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
              }`}
            >
              <div className="text-[11px] font-bold leading-tight inline-flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#9A6E2A] dark:text-[#F0CF89]" aria-hidden="true" />
                <span>Natychmiastowe</span>
              </div>
              <div className="text-[9.5px] text-[#7D644B] dark:text-[#B49D83] mt-0.5">
                Według potrzeb · do 2 min
              </div>
            </button>
          </div>
          <button
            type="button"
            onClick={handleRequestPayout}
            className="w-full py-2 rounded-xl border border-[#C89A4B]/70 bg-[#FAF6F0] dark:bg-[#140E0A] hover:bg-[#F3E7D2] dark:hover:bg-[#2A1E15] text-[11px] font-bold text-[#6E4914] dark:text-[#F0CF89] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {payoutCadence === 'instant'
                ? 'Wypłać natychmiast do 150,00 zł (wg potrzeb)'
                : 'Zapisz automatyczne rozliczenie tygodniowe'}
            </span>
          </button>
        </div>
      </div>

      {/* 3. Środek transportu: Własny vs Wynajem pojazdu MK Express */}
      <div className="rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] bg-[#FFFDFA] dark:bg-[#1C140F] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-bold text-[#261A11] dark:text-[#F6ECDC] inline-flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
            <span>Środek transportu</span>
          </div>
          <span className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">
            Własny lub lokalna wypożyczalnia
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setTransportMode('own')}
            className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              transportMode === 'own'
                ? 'mk-bronze-btn'
                : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
            }`}
          >
            <Bike className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Własny pojazd</span>
          </button>
          <button
            type="button"
            onClick={() => setTransportMode('rental')}
            className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              transportMode === 'rental'
                ? 'mk-gold-btn'
                : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
            }`}
          >
            <Car className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Wynajem MK Express</span>
          </button>
        </div>

        {transportMode === 'own' ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'ebike' as const, label: 'Rower / Cargo E-bike' },
                { id: 'hulajnoga' as const, label: 'Hulajnoga elektryczna' },
                { id: 'skuter' as const, label: 'Skuter miejski' },
                { id: 'auto' as const, label: 'Auto miejskie / chłodnia' },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setOwnVehicle(v.id)}
                  className={`py-2 px-2.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                    ownVehicle === v.id
                      ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                      : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-[#6E5640] dark:text-[#C5B097] leading-snug">
              Brak opłaty najmu i brak kaucji — otrzymujesz 100% stawki kursowej pomniejszonej tylko
              o mikro-kropelkę systemową ({formatPln(calc.perRideMicroDrop)}/kurs).
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Local partner rental selector */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83]">
                Partnerstwo lokalnych wypożyczalni miejskich
              </div>
              <div className="grid grid-cols-3 gap-1">
                {RENTAL_PARTNERS.map((p) => {
                  const active = rentalPartnerId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setRentalPartnerId(p.id)}
                      className={`px-2 py-1.5 rounded-xl border text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                          : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
                      }`}
                    >
                      <div className="text-[10.5px] font-bold truncate">{p.name}</div>
                      <div className="text-[9px] text-[#7D644B] dark:text-[#B49D83] truncate">
                        {p.note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Rental vehicle options */}
            <div className="grid grid-cols-2 gap-1.5">
              {RENTAL_VEHICLES.map((v) => {
                const active = rentalVehicleId === v.id;
                const weeklyNormal = Math.round(v.normalWeeklyPln * selectedPartner.rateMultiplier);
                const dep =
                  Math.round((v.baseDepositPln * selectedPartner.depositMultiplier) / 10) * 10;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setRentalVehicleId(v.id);
                      if (dailyRides < v.minDailyRidesForRebate) {
                        setDailyRides(v.minDailyRidesForRebate);
                      }
                    }}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all space-y-1 ${
                      active
                        ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] ring-1 ring-[#C89A4B]/30'
                        : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                        {v.shortLabel}
                      </span>
                      {v.requiresCatB && (
                        <span className="text-[9px] font-extrabold px-1 py-0.5 rounded bg-[#2D1E14] text-[#F0CF89] shrink-0">
                          Kat. B
                        </span>
                      )}
                    </div>
                    <div className="font-mono tabular-nums text-[10.5px] font-bold text-[#8C6222] dark:text-[#E2C17A]">
                      od {v.symbolicWeeklyPln} zł/tydz.
                      <span className="text-[9px] font-normal text-[#8A7055] line-through ml-1">
                        {weeklyNormal} zł
                      </span>
                    </div>
                    <div className="text-[9.5px] text-[#7D644B] dark:text-[#B49D83] truncate">
                      Kaucja: <span className="font-mono tabular-nums font-semibold">{dep} zł</span> · min. {v.minDailyRidesForRebate} kursy/dz.
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Rental plan selector */}
            <div className="grid grid-cols-3 gap-1">
              {[
                {
                  id: 'weekly_flex' as const,
                  label: 'Tygodniowy',
                  hint: 'Elastyczny najem',
                },
                {
                  id: 'symbolic_guaranteed' as const,
                  label: 'Symboliczny',
                  hint: 'Zwrot za kursy',
                },
                {
                  id: 'rent_to_own' as const,
                  label: 'Na własność',
                  hint: 'Niska rata wykupu',
                },
              ].map((pl) => {
                const active = rentalPlan === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setRentalPlan(pl.id)}
                    className={`px-2 py-1.5 rounded-xl border text-center cursor-pointer transition-all ${
                      active
                        ? 'mk-bronze-btn'
                        : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#CBB69C]'
                    }`}
                  >
                    <div className="text-[10.5px] font-bold leading-tight">{pl.label}</div>
                    <div
                      className={`text-[9px] mt-0.5 leading-tight ${
                        active ? 'text-[#E3CFA9]' : 'text-[#8A7055] dark:text-[#A99278]'
                      }`}
                    >
                      {pl.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Private use toggle */}
            <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E7DAC7] dark:border-[#3B2C20] cursor-pointer">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#261A11] dark:text-[#F6ECDC]">
                  Korzystanie dla potrzeb własnych 24/7
                </div>
                <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83]">
                  Po wykonaniu gwarantowanych kursów pojazd służy prywatnie
                </div>
              </div>
              <input
                type="checkbox"
                checked={privateUseEnabled}
                onChange={(e) => setPrivateUseEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#9A6E2A] shrink-0"
              />
            </label>

            {/* Driver's license cat. B requirement & refundable deposit notice */}
            <div className="rounded-xl border border-[#DFC597] dark:border-[#5C4327] bg-[#F7EFE0]/80 dark:bg-[#241A12] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#6E4914] dark:text-[#F0CF89]">
                  <IdCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedVehicle.requiresCatB
                      ? 'Wymagane prawo jazdy kat. B'
                      : 'Bez prawa jazdy kat. B'}
                  </span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#261A11] dark:text-[#F6ECDC]">
                  Kaucja: {calc.depositPln} zł
                </span>
              </div>
              {selectedVehicle.requiresCatB && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5D4632] dark:text-[#D5C1A8]">
                    {selectedPartner.name} wymaga weryfikacji kat. B przed wydaniem {selectedVehicle.shortLabel.toLowerCase()}.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCatBVerified(true);
                      onActivateCourierToast(
                        `Prawo jazdy kat. B zweryfikowane dla wypożyczalni ${selectedPartner.name}.`
                      );
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      catBVerified
                        ? 'bg-emerald-700 text-white'
                        : 'mk-gold-btn'
                    }`}
                  >
                    {catBVerified ? 'Kat. B OK' : 'Potwierdź kat. B'}
                  </button>
                </div>
              )}
              <div className="text-[10px] text-[#6E5640] dark:text-[#C5B097] leading-snug">
                Kaucja zwrotna zależna od pojazdu i oferty lokalnej wypożyczalni ({selectedPartner.name}).
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Automatyczny kalkulator wynajmu, gwarancji kursów i podziału „mikro-kropelka” */}
      <div className="rounded-2xl bg-[#1F150E] dark:bg-[#0F0A07] text-[#F6ECDC] border border-[#5C4327] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display font-bold text-xs inline-flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#F0CF89]" aria-hidden="true" />
            <span>Kalkulator automatyzacji i podziału</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#F0CF89] whitespace-nowrap">
            <Droplet className="w-3 h-3" aria-hidden="true" />
            Mikro-kropelka
          </span>
        </div>

        {/* Sliders: Daily rides guarantee + days/week */}
        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-[11px] text-[#DECBAE] mb-1">
              <span>Gwarantowane kursy dziennie:</span>
              <strong className="font-mono tabular-nums text-[#F0CF89]">
                {dailyRides} kurs./dzień{' '}
                {transportMode === 'rental' && (
                  <span className="text-[10px] font-normal">
                    (min. {selectedVehicle.minDailyRidesForRebate} dla zwrotu)
                  </span>
                )}
              </strong>
            </div>
            <input
              type="range"
              min={2}
              max={20}
              value={dailyRides}
              onChange={(e) => setDailyRides(Number(e.target.value))}
              aria-label="Gwarantowana liczba kursów dziennie"
              className="w-full accent-[#D8B26A] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#DECBAE]">Dni aktywności w tygodniu:</span>
            <div className="flex items-center gap-1">
              {[3, 4, 5, 6, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setWorkDaysPerWeek(d)}
                  className={`w-7 h-6 rounded-md font-mono tabular-nums text-[10.5px] font-bold border cursor-pointer ${
                    workDaysPerWeek === d
                      ? 'mk-gold-btn'
                      : 'bg-[#2B1D13] border-[#4F3B2A] text-[#DECBAE]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {transportMode === 'rental' && (
          <div
            className={`rounded-xl px-2.5 py-2 text-[10.5px] border flex items-center justify-between gap-2 ${
              calc.meetsGuarantee
                ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-200'
                : 'bg-amber-950/50 border-amber-500/50 text-amber-200'
            }`}
          >
            <span>
              {calc.meetsGuarantee
                ? `Gwarancja spełniona (${calc.weeklyRides} kurs./tydz.) — zwrot za wynajem:`
                : `Dodaj ${selectedVehicle.minDailyRidesForRebate - dailyRides} kurs./dz. do pełnego zwrotu`}
            </span>
            <strong className="font-mono tabular-nums whitespace-nowrap">
              −{formatPln(calc.rentalRebateFromPartner)}/tydz.
            </strong>
          </div>
        )}

        {/* Stacked auto-split bar */}
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#342419]">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${calc.pctCourier}%` }}
              title={`Kurier: ${calc.pctCourier}%`}
            />
            {calc.pctRental > 0 && (
              <div
                className="h-full bg-[#D8B26A] transition-all"
                style={{ width: `${calc.pctRental}%` }}
                title={`Wypożyczalnia: ${calc.pctRental}%`}
              />
            )}
            <div
              className="h-full bg-[#9A6E2A] transition-all"
              style={{ width: `${calc.pctMicro}%` }}
              title={`Mikro-kropelka MK: ${calc.pctMicro}%`}
            />
          </div>
          <div className="flex items-center justify-between text-[9.5px] text-[#CBB69C] font-mono tabular-nums">
            <span>Kurier {calc.pctCourier}%</span>
            {calc.pctRental > 0 && <span>Wypożyczalnia {calc.pctRental}%</span>}
            <span>Mikro-kropelka {calc.pctMicro}%</span>
          </div>
        </div>

        {/* Breakdown table */}
        <dl className="space-y-1 text-[11px] pt-2 border-t border-[#3E2C1F]">
          <div className="flex justify-between text-[#D5C1A8]">
            <span>Obrót lokali partnerskich ({calc.weeklyRides} zam.)</span>
            <span className="font-mono tabular-nums">
              {formatPln(calc.localVenueShareWeekly)}/tydz.
            </span>
          </div>
          <div className="flex justify-between text-[#D5C1A8]">
            <span>Brutto z kursów ({formatPln(selectedVehicle.avgRideFeePln)}/kurs)</span>
            <span className="font-mono tabular-nums">{formatPln(calc.grossCourierWeekly)}</span>
          </div>
          {transportMode === 'rental' && (
            <div className="flex justify-between text-[#F0CF89]">
              <span>
                Wynajem → {selectedPartner.name} (po zwrocie)
              </span>
              <span className="font-mono tabular-nums font-semibold">
                −{formatPln(calc.rentalPoolWeekly)}/tydz.
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#CBB69C]">
            <span>Mikro-kropelka MK ({formatPln(calc.perRideMicroDrop)}/kurs)</span>
            <span className="font-mono tabular-nums">−{formatPln(calc.microDropWeekly)}/tydz.</span>
          </div>
          <div className="flex justify-between items-baseline pt-2 border-t border-[#3E2C1F] font-bold">
            <span className="text-white">
              Dla kuriera na rękę ({formatPln(calc.perRideNet)}/kurs)
            </span>
            <div className="text-right">
              <div className="font-mono tabular-nums text-sm font-extrabold text-emerald-400">
                {formatPln(calc.netCourierWeekly)} / tydz.
              </div>
              <div className="font-mono tabular-nums text-[10px] text-[#CBB69C]">
                ≈ {calc.netCourierMonthly.toLocaleString('pl-PL')} zł / mies.
              </div>
            </div>
          </div>
        </dl>
      </div>

      {/* 5. Formalności, Sanepid i Odpowiedzialność Kurier ↔ Wypożyczalnia */}
      <div className="space-y-2">
        <div className="bg-[#FFFDFA] dark:bg-[#1C140F] p-3 rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] flex items-center justify-between gap-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <FileCheck2
              className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-bold text-[#261A11] dark:text-[#F6ECDC]">
                1. Umowa nieregulowanego czasu pracy
              </p>
              <p className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83] mt-0.5">
                Czas nieokreślony · gwarancja min. {dailyRides} kursów/dzień · auto Split-Payment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setContractAccepted((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg font-bold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer ${
              contractAccepted
                ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                : 'bg-[#F3E7D2] dark:bg-[#2F2217] text-[#5D4632] dark:text-[#E5D7C4]'
            }`}
          >
            {contractAccepted ? 'Gotowe' : 'Akceptuj'}
          </button>
        </div>

        <div className="bg-[#FFFDFA] dark:bg-[#1C140F] p-3 rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] flex items-center justify-between gap-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <ShieldCheck
              className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-bold text-[#261A11] dark:text-[#F6ECDC]">
                2. Książeczka sanepidowska (OCR)
              </p>
              <p className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83] mt-0.5">
                Uprawnienie do transportu żywności i napojów
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSanepidVerified(true);
              onActivateCourierToast('Książeczka sanepidowska zweryfikowana (OCR OK).');
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              sanepidVerified ? 'bg-emerald-700 text-white' : 'mk-gold-btn'
            }`}
          >
            {sanepidVerified ? (
              <>
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                <span>OK</span>
              </>
            ) : (
              <>
                <Upload className="w-3 h-3" aria-hidden="true" />
                <span>Wgraj</span>
              </>
            )}
          </button>
        </div>

        {transportMode === 'rental' && (
          <label className="flex items-start gap-2 rounded-2xl border border-[#DFC597] dark:border-[#5C4327] bg-[#F7EFE0] dark:bg-[#241A12] p-3 text-[10.5px] text-[#3B281A] dark:text-[#F0E1C6] cursor-pointer leading-snug">
            <input
              type="checkbox"
              checked={liabilityAccepted}
              onChange={(e) => setLiabilityAccepted(e.target.checked)}
              className="mt-0.5 accent-[#9A6E2A] shrink-0"
            />
            <span>
              <strong className="inline-flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 text-[#9A6E2A] dark:text-[#F0CF89]" aria-hidden="true" />
                Odpowiedzialność Kurier ↔ Wypożyczalnia:
              </strong>{' '}
              Akceptuję, że opłata wynajmu ({formatPln(calc.effectiveWeeklyRental)}/tydz.), kaucja ({calc.depositPln} zł)
              oraz odpowiedzialność za użytkowanie pojazdu (<strong>{selectedVehicle.shortLabel}</strong>) pozostają
              bezpośrednio między mną a <strong>{selectedPartner.name}</strong> na podstawie umowy
              nieregulowanego czasu pracy na czas nieokreślony z gwarancją {dailyRides} kursów/dzień
              (zwrot najmu: {formatPln(calc.rentalRebateFromPartner)}/tydz.).
            </span>
          </label>
        )}

        <div className="flex items-center gap-2 text-[10px] text-[#7D644B] dark:text-[#B49D83] px-1">
          <ArrowLeftRight className="w-3 h-3 text-[#9A6E2A] shrink-0" aria-hidden="true" />
          <span>
            Automatyczne rozliczenie dzieli każdy kurs między Wypożyczalnię, Lokal, Mikro-kropelkę
            MK i Twoje Subkonto ({payoutCadence === 'instant' ? 'wypłata natychmiastowa' : 'tygodniowa'}).
          </span>
        </div>

        <button
          type="button"
          disabled={!canActivate}
          onClick={() =>
            onActivateCourierToast(
              transportMode === 'rental'
                ? `Aktywowano umowę elastyczną + rezerwację ${selectedVehicle.shortLabel} (${selectedPartner.name}, ${formatPln(calc.effectiveWeeklyRental)}/tydz., zwrot ${formatPln(calc.rentalRebateFromPartner)}).`
                : `Aktywowano konto kuriera MK Express (własny pojazd, rozliczenie ${payoutCadence === 'instant' ? 'natychmiastowe' : 'tygodniowe'}).`
            )
          }
          className="w-full h-11 rounded-xl mk-bronze-btn disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs transition-all cursor-pointer"
        >
          {!contractAccepted
            ? 'Zaakceptuj umowę elastyczną'
            : needsCatB && !catBVerified
              ? 'Potwierdź prawo jazdy kat. B dla tego pojazdu'
              : transportMode === 'rental' && !liabilityAccepted
                ? 'Zaakceptuj odpowiedzialność Kurier ↔ Wypożyczalnia'
                : transportMode === 'rental'
                  ? `Aktywuj umowę i wynajmij ${selectedVehicle.shortLabel}`
                  : 'Aktywuj konto kuriera MK Express'}
        </button>
      </div>
    </div>
  );
}

interface LicensePanelProps {
  simOrders: number;
  onChangeSimOrders: (next: number) => void;
  onRequestAgreement: (msg: string) => void;
}

export function LicensePanel({
  simOrders,
  onChangeSimOrders,
  onRequestAgreement,
}: LicensePanelProps) {
  const monthlyProfit = Math.round(simOrders * 30 * 30 * 0.25);
  const dailyProfit = Math.round(monthlyProfit / 30);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-4 space-y-3.5 text-xs">
      <div className="bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#E7DAC7] dark:border-[#3B2C20] rounded-2xl p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-base font-bold text-[#261A11] dark:text-[#F6ECDC]">
            Partner
          </span>
          <span className="text-xs font-medium text-[#7D644B] dark:text-[#B49D83]">
            nowo dodany
          </span>
        </div>

        <div className="text-center space-y-1 py-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#4F3B2A] dark:text-[#DECBAE]">
            <span>max 5 stolików + toaleta</span>
            <Users className="w-4 h-4 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
          </div>
          <p className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
            Gotowy pod MK Express
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[#E7DAC7] dark:divide-[#3B2C20] border-t border-b border-[#EFE5D7] dark:border-[#33251B] py-3">
          <div className="pr-3 text-center">
            <div className="text-[11px] font-medium text-[#7D644B] dark:text-[#B49D83]">
              Zarobki Dzienne
            </div>
            <div className="font-mono tabular-nums text-lg font-extrabold text-[#261A11] dark:text-[#F6ECDC] mt-1">
              {dailyProfit.toLocaleString('pl-PL')} zł
            </div>
          </div>
          <div className="pl-3 text-center">
            <div className="text-[11px] font-medium text-[#7D644B] dark:text-[#B49D83]">
              Udział Zysków
            </div>
            <div className="font-mono tabular-nums text-2xl font-extrabold mk-gold-text mt-0.5 leading-tight">
              60/40
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onRequestAgreement(
              `Wysłano wniosek o Umowę Licencyjną MK Express (symulacja: ${simOrders} zam./dzień · ${monthlyProfit.toLocaleString('pl-PL')} zł/mies.).`
            )
          }
          className="w-full py-2.5 px-4 rounded-xl mk-bronze-btn font-semibold text-xs transition-all cursor-pointer"
        >
          Umowa Licencyjna i Program Rozwoju
        </button>
      </div>

      <div className="bg-[#F7EFE0] dark:bg-[#241A12] border border-[#DFC597] dark:border-[#5C4327] rounded-2xl p-3.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6222] dark:text-[#E2C17A]">
          Model Licencyjny — Bez Sztywnej Franczyzy
        </span>
        <h3 className="font-display font-bold text-sm text-[#261A11] dark:text-[#F6ECDC] mt-1">
          Udostępnij lokal i zarabiaj na podziale zysków
        </h3>
        <p className="text-[#5D4632] dark:text-[#D5C1A8] mt-1 text-[11px] leading-relaxed">
          Zero grubych ksiąg instruktażowych. Prosta umowa licencyjna + aktywny{' '}
          <strong className="text-[#261A11] dark:text-[#F6ECDC]">Program Rozwoju Lokalu</strong>, aby
          punkt nigdy nie stał pusty.
        </p>
      </div>

      <div className="bg-[#FFFDFA] dark:bg-[#1C140F] p-3.5 rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] space-y-2">
        <h4 className="font-bold text-[#8C6222] dark:text-[#E2C17A]">
          Wymogi lokalowe (Minimum kosztów):
        </h4>
        <ul className="space-y-1.5 text-[11px] text-[#5D4632] dark:text-[#D5C1A8] list-disc pl-4 leading-relaxed">
          <li>
            Mały lokal (<strong className="text-[#261A11] dark:text-[#F6ECDC]">max 5 stolików + toaleta</strong>) lub lokal gminny / miejski z niskim czynszem.
          </li>
          <li>
            Przystosowanie pod punkt gastronomiczny + wydawka dla kurierów Express.
          </li>
          <li>
            Opcja zaplecza: obsługa <strong className="text-[#261A11] dark:text-[#F6ECDC]">zestawów treningowych</strong> dla sportowców (MK Sport / MK Fit).
          </li>
          <li>
            Codzienne dostawy świeżego pieczywa od lokalnych piekarni + wyposażenie MK Express.
          </li>
        </ul>
      </div>

      <div className="bg-[#1F150E] dark:bg-[#0F0A07] text-[#F6ECDC] p-4 rounded-2xl border border-[#5C4327] space-y-2.5">
        <div className="flex justify-between items-center gap-2">
          <span className="font-bold text-xs">Symulator Podziału Zysków (Lokal / MK):</span>
          <span className="font-mono tabular-nums text-[#F0CF89] font-extrabold">60% / 40%</span>
        </div>
        <label className="block text-[11px] text-[#DECBAE]">
          Szacowana liczba zamówień dziennie:{' '}
          <strong className="font-mono tabular-nums text-white">{simOrders}</strong>
        </label>
        <input
          type="range"
          min={30}
          max={250}
          value={simOrders}
          onChange={(e) => onChangeSimOrders(Number(e.target.value))}
          aria-label="Szacowana liczba zamówień dziennie"
          className="w-full accent-[#D8B26A] cursor-pointer"
        />
        <div className="flex justify-between items-baseline text-xs pt-2 border-t border-[#3E2C1F]">
          <span className="text-[#CBB69C]">Szacowany zysk miesięczny lokalu:</span>
          <span className="font-mono tabular-nums text-sm font-extrabold text-emerald-400">
            {monthlyProfit.toLocaleString('pl-PL')} zł / mies.
          </span>
        </div>
      </div>
    </div>
  );
}
