import { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Crosshair,
  Footprints,
  Loader2,
  PackagePlus,
  ShoppingBasket,
  Store,
} from 'lucide-react';
import type {
  CourierChannel,
  PaymentMethod,
  TrainingSpot,
} from '../types/maps';
import { formatDistance, formatPln, haversineDistanceMeters } from '../utils/geo';
import {
  CHANNEL_LABELS,
  computeCashSettlement,
  PAYMENT_LABELS,
  PaymentSelector,
} from './PaymentSelector';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

export interface CustomCourierOrderPayload {
  orderKind: 'mini_shopping' | 'external_venue';
  pickupName: string;
  pickupAddress: string;
  pickupLocation?: google.maps.LatLngLiteral;
  itemsList: string;
  deliveryAddress: string;
  deliveryLocation?: google.maps.LatLngLiteral;
  storePricePln: number;
  marginPercent: number;
  serviceMarginPln: number;
  courierFeePln: number;
  totalPln: number;
  courierChannel: CourierChannel;
  paymentMethod: PaymentMethod;
  blikCode?: string;
  drawRoute: boolean;
}

interface ExpressCourierOrderPanelProps {
  mode: 'card' | 'panel';
  defaultExpanded?: boolean;
  initialDeliveryLabel?: string;
  initialDeliveryLocation?: google.maps.LatLngLiteral;
  initialPickupName?: string;
  initialPickupAddress?: string;
  initialPickupLocation?: google.maps.LatLngLiteral;
  trainingSpots: TrainingSpot[];
  mapBounds?: google.maps.LatLngBoundsLiteral;
  isLocating: boolean;
  onUseMyLocation: () => void;
  onResolveAddress: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => Promise<{ label: string; location?: google.maps.LatLngLiteral }>;
  onSearchTrainingSpots: () => void;
  onSubmitCustomOrder: (payload: CustomCourierOrderPayload) => void;
}

const MARGIN_PERCENT = 12;
const MIN_MARGIN_PLN = 4.0;
const BASE_COURIER_FEE_PLN = 7.99;
const PRIORITY_SURCHARGE_PLN = 3.5;

const QUICK_PRICES = [25, 45, 70, 100];

/**
 * Configurator for ordering an Express Courier for:
 * 1) Mini shopping from any store/pharmacy/bakery ("Zakupy Mini")
 * 2) Pickup from non-partnered venues ("Lokal poza siecią MK")
 *
 * Shows transparent store price + service margin (12%, min. 4,00 zł) + courier fee
 * and requires explicit client acceptance before submitting.
 */
export function ExpressCourierOrderPanel({
  mode,
  defaultExpanded = false,
  initialDeliveryLabel = '',
  initialDeliveryLocation,
  initialPickupName = '',
  initialPickupAddress = '',
  initialPickupLocation,
  trainingSpots,
  mapBounds,
  isLocating,
  onUseMyLocation,
  onResolveAddress,
  onSearchTrainingSpots,
  onSubmitCustomOrder,
}: ExpressCourierOrderPanelProps) {
  const [expanded, setExpanded] = useState(mode === 'panel' || defaultExpanded);
  const [orderKind, setOrderKind] = useState<'mini_shopping' | 'external_venue'>('mini_shopping');
  const [pickupName, setPickupName] = useState(initialPickupName);
  const [pickupAddress, setPickupAddress] = useState(initialPickupAddress);
  const [pickupLocation, setPickupLocation] = useState<google.maps.LatLngLiteral | undefined>(
    initialPickupLocation
  );
  const [itemsList, setItemsList] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(initialDeliveryLabel);
  const [deliveryLocation, setDeliveryLocation] = useState<google.maps.LatLngLiteral | undefined>(
    initialDeliveryLocation
  );
  const [storePriceRaw, setStorePriceRaw] = useState('45');
  const [priority, setPriority] = useState(false);
  const [courierChannel, setCourierChannel] = useState<CourierChannel>('mk_home');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod_cash');
  const [blikCode, setBlikCode] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [drawRoute, setDrawRoute] = useState(true);

  useEffect(() => {
    if (initialDeliveryLabel) setDeliveryAddress(initialDeliveryLabel);
    if (initialDeliveryLocation) setDeliveryLocation(initialDeliveryLocation);
  }, [initialDeliveryLabel, initialDeliveryLocation]);

  useEffect(() => {
    if (initialPickupName) setPickupName(initialPickupName);
    if (initialPickupAddress) setPickupAddress(initialPickupAddress);
    if (initialPickupLocation) setPickupLocation(initialPickupLocation);
  }, [initialPickupAddress, initialPickupLocation, initialPickupName]);

  const distanceMeters = useMemo(() => {
    if (!pickupLocation || !deliveryLocation) return null;
    return Math.round(haversineDistanceMeters(pickupLocation, deliveryLocation));
  }, [deliveryLocation, pickupLocation]);

  const storePricePln = useMemo(() => {
    const num = Number(storePriceRaw.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.min(1000, Number(num.toFixed(2)));
  }, [storePriceRaw]);

  const serviceMarginPln = useMemo(() => {
    if (storePricePln <= 0) return 0;
    return Number(Math.max(MIN_MARGIN_PLN, storePricePln * (MARGIN_PERCENT / 100)).toFixed(2));
  }, [storePricePln]);

  const courierFeePln = useMemo(() => {
    const distExtra =
      distanceMeters !== null && distanceMeters > 3000
        ? Math.ceil((distanceMeters - 3000) / 1000) * 1.5
        : 0;
    const partnerAdj =
      courierChannel === 'partner_pyszne' || courierChannel === 'partner_uber' ? 2.0 : 0;
    return Number(
      (BASE_COURIER_FEE_PLN + distExtra + partnerAdj + (priority ? PRIORITY_SURCHARGE_PLN : 0)).toFixed(2)
    );
  }, [courierChannel, distanceMeters, priority]);

  const totalPln = Number((storePricePln + serviceMarginPln + courierFeePln).toFixed(2));
  const settlement = computeCashSettlement(storePricePln, courierFeePln, serviceMarginPln);

  const canSubmit =
    storePricePln >= 5 &&
    itemsList.trim().length >= 3 &&
    (pickupName.trim().length > 0 || pickupAddress.trim().length > 0) &&
    deliveryAddress.trim().length > 0 &&
    acceptedTerms;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmitCustomOrder({
      orderKind,
      pickupName:
        pickupName.trim() ||
        (orderKind === 'mini_shopping' ? 'Zakupy Mini' : 'Lokal poza siecią MK'),
      pickupAddress: pickupAddress.trim() || pickupName.trim(),
      pickupLocation,
      itemsList: itemsList.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryLocation,
      storePricePln,
      marginPercent: MARGIN_PERCENT,
      serviceMarginPln,
      courierFeePln,
      totalPln,
      courierChannel,
      paymentMethod,
      blikCode: paymentMethod === 'blik' && blikCode.trim() ? blikCode.trim() : undefined,
      drawRoute,
    });
    setItemsList('');
    setAcceptedTerms(false);
    setBlikCode('');
  };

  const formBody = (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Mode selector */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setOrderKind('mini_shopping')}
          className={`py-2 px-3 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            orderKind === 'mini_shopping'
              ? 'mk-bronze-btn'
              : 'bg-[#FAF6F0] dark:bg-[#140E0A] text-[#5D4632] dark:text-[#D5C1A8] border-[#E2D3BC] dark:border-[#3E2F23]'
          }`}
        >
          <ShoppingBasket className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
          <span>Zakupy Mini</span>
        </button>
        <button
          type="button"
          onClick={() => setOrderKind('external_venue')}
          className={`py-2 px-3 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            orderKind === 'external_venue'
              ? 'mk-bronze-btn'
              : 'bg-[#FAF6F0] dark:bg-[#140E0A] text-[#5D4632] dark:text-[#D5C1A8] border-[#E2D3BC] dark:border-[#3E2F23]'
          }`}
        >
          <Store className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
          <span>Lokal poza siecią</span>
        </button>
      </div>

      <div
        className={
          mode === 'card'
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'
            : 'space-y-3.5'
        }
      >
        {/* Left: Pickup, list, delivery */}
        <div className={mode === 'card' ? 'lg:col-span-7 space-y-3' : 'space-y-3'}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#5D4632] dark:text-[#D5C1A8] mb-1">
                {orderKind === 'mini_shopping'
                  ? 'Sklep / apteka / piekarnia'
                  : 'Nazwa lokalu nieobsługiwanego'}
              </label>
              <input
                type="text"
                value={pickupName}
                onChange={(e) => setPickupName(e.target.value)}
                placeholder={
                  orderKind === 'mini_shopping'
                    ? 'np. Żabka, Apteka, Piekarnia...'
                    : 'np. Bistro przy parku, Cukiernia...'
                }
                className="w-full h-10 px-3 rounded-xl bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#E2D3BC] dark:border-[#423123] text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#5D4632] dark:text-[#D5C1A8] mb-1">
                Adres sklepu / odbioru
              </label>
              <PlaceAutocompleteInput
                value={pickupAddress}
                onChange={(val) => {
                  setPickupAddress(val);
                  setPickupLocation(undefined);
                }}
                onSelectPrediction={async (pred, reset) => {
                  const res = await onResolveAddress(pred, reset);
                  setPickupAddress(res.label);
                  setPickupLocation(res.location);
                }}
                placeholder="Wpisz adres odbioru..."
                ariaLabel="Adres odbioru zamówienia"
                locationBias={mapBounds}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#5D4632] dark:text-[#D5C1A8] mb-1">
              {orderKind === 'mini_shopping'
                ? 'Lista zakupów mini (produkty, ilości, uwagi)'
                : 'Opis dodatkowego zamówienia do odbioru'}
            </label>
            <textarea
              rows={2}
              value={itemsList}
              onChange={(e) => setItemsList(e.target.value)}
              placeholder={
                orderKind === 'mini_shopping'
                  ? 'np. 2× woda 1.5L, banany 1 kg, jogurt naturalny, plastry...'
                  : 'np. Odbiór zamówienia nr #42 na nazwisko Nowak lub zakup 2× ciastko + latte...'
              }
              className="w-full p-3 rounded-xl bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#E2D3BC] dark:border-[#423123] text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D] resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-[#5D4632] dark:text-[#D5C1A8]">
                Adres dostawy (lub miejsce Trening Plener)
              </label>
              <button
                type="button"
                onClick={onSearchTrainingSpots}
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline cursor-pointer"
              >
                <Footprints className="w-3 h-3" aria-hidden="true" />
                <span>Szukaj Trening Plener</span>
              </button>
            </div>

            {trainingSpots.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                {trainingSpots.slice(0, 4).map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      setDeliveryAddress(`${spot.name} — ${spot.address}`);
                      setDeliveryLocation(spot.location);
                    }}
                    className="px-2 py-1 rounded-lg bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B] text-[10.5px] font-medium text-[#3B281A] dark:text-[#E5D7C4] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {spot.name} ({formatDistance(spot.distanceMeters)})
                  </button>
                ))}
              </div>
            )}

            <PlaceAutocompleteInput
              value={deliveryAddress}
              onChange={(val) => {
                setDeliveryAddress(val);
                setDeliveryLocation(undefined);
              }}
              onSelectPrediction={async (pred, reset) => {
                const res = await onResolveAddress(pred, reset);
                setDeliveryAddress(res.label);
                setDeliveryLocation(res.location);
              }}
              placeholder="Dokąd dowieźć zakupy / zamówienie?"
              ariaLabel="Adres dostawy kuriera express"
              locationBias={mapBounds}
              trailingAction={
                <button
                  type="button"
                  onClick={onUseMyLocation}
                  disabled={isLocating}
                  title="Użyj mojej lokalizacji GPS"
                  aria-label="Użyj mojej lokalizacji GPS"
                  className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#8A7055] hover:text-[#9A6E2A] dark:hover:text-[#E2C17A] cursor-pointer"
                >
                  {isLocating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              }
            />
          </div>

          {/* Store price input + priority */}
          <div className="rounded-xl border border-[#E7DAC7] dark:border-[#3B2C20] bg-[#FAF6F0] dark:bg-[#140E0A] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`store-price-${mode}`}
                className="text-[11px] font-bold text-[#261A11] dark:text-[#F6ECDC]"
              >
                Szacowana cena sklepowa / paragonu (zł)
              </label>
              <div className="flex items-center gap-1">
                {QUICK_PRICES.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setStorePriceRaw(String(amt))}
                    className={`px-2 py-0.5 rounded-md font-mono tabular-nums text-[10.5px] font-semibold border cursor-pointer ${
                      storePricePln === amt
                        ? 'mk-gold-btn'
                        : 'bg-[#FFFDFA] dark:bg-[#1C140F] border-[#E2D3BC] dark:border-[#3E2F23] text-[#5D4632] dark:text-[#D5C1A8]'
                    }`}
                  >
                    {amt}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                id={`store-price-${mode}`}
                type="number"
                min={5}
                max={1000}
                step="0.5"
                value={storePriceRaw}
                onChange={(e) => setStorePriceRaw(e.target.value)}
                className="w-32 h-9 px-3 rounded-xl bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#E2D3BC] dark:border-[#423123] font-mono tabular-nums text-xs font-bold text-[#261A11] dark:text-[#F6ECDC] focus:outline-none focus:border-[#B8873D]"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5D4632] dark:text-[#D5C1A8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={priority}
                  onChange={(e) => setPriority(e.target.checked)}
                  className="accent-[#9A6E2A]"
                />
                <span>Priorytet &lt; 20 min (+{formatPln(PRIORITY_SURCHARGE_PLN)})</span>
              </label>
            </div>
            <p className="text-[10.5px] text-[#7D644B] dark:text-[#B49D83] leading-snug">
              Kurier dołącza zdjęcie paragonu — końcowe rozliczenie ceny sklepowej odbywa się dokładnie
              wg paragonu + zaakceptowana marża i kurs.
            </p>
          </div>
        </div>

        {/* Right: Transparent margin breakdown + Payment selector + Mandatory acceptance */}
        <div
          className={
            mode === 'card'
              ? 'lg:col-span-5 rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] bg-[#FAF6F0] dark:bg-[#140E0A] p-4 space-y-3'
              : 'rounded-2xl border border-[#E7DAC7] dark:border-[#3B2C20] bg-[#FAF6F0] dark:bg-[#140E0A] p-4 space-y-3'
          }
        >
          <div className="space-y-1.5 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83]">
              Kalkulacja opłat przed akceptacją
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>Cena sklepowa / w lokalu</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatPln(storePricePln)}
              </span>
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>
                Doliczona marża serwisowa ({MARGIN_PERCENT}%, min. 4 zł)
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                +{formatPln(serviceMarginPln)}
              </span>
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>
                Opłata kurierska ({CHANNEL_LABELS[courierChannel]})
                {distanceMeters !== null ? ` · ${formatDistance(distanceMeters)}` : ''}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                +{formatPln(courierFeePln)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[#E7DAC7] dark:border-[#3B2C20] font-bold text-[#261A11] dark:text-[#F6ECDC]">
              <span>Razem do zapłaty</span>
              <span className="font-mono tabular-nums text-base mk-gold-text font-extrabold">
                {formatPln(totalPln)}
              </span>
            </div>
          </div>

          <PaymentSelector
            courierChannel={courierChannel}
            onChangeCourierChannel={setCourierChannel}
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            blikCode={blikCode}
            onChangeBlikCode={setBlikCode}
            goodsAmountPln={storePricePln}
            courierFeePln={courierFeePln}
            serviceMarginPln={serviceMarginPln}
          />

          <label className="flex items-start gap-2 rounded-xl border border-[#DFC597] dark:border-[#5C4327] bg-[#F5EAD6]/70 dark:bg-[#2A1E14] p-2.5 text-[11px] text-[#3B281A] dark:text-[#F0E1C6] cursor-pointer leading-snug">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 accent-[#9A6E2A] shrink-0"
            />
            <span>
              Akceptuję doliczoną marżę{' '}
              <strong className="font-mono tabular-nums">{formatPln(serviceMarginPln)}</strong> do
              ceny sklepowej oraz opłatę kurierską{' '}
              <strong className="font-mono tabular-nums">{formatPln(courierFeePln)}</strong> (płatność:{' '}
              <strong>{PAYMENT_LABELS[paymentMethod]}</strong>
              {paymentMethod === 'courier_subaccount'
                ? `, rozliczenie lokalu z subkonta: ${formatPln(settlement.venueSharePln)}`
                : ''}
              ).
            </span>
          </label>

          <label className="inline-flex items-center gap-2 text-[11px] text-[#6E5640] dark:text-[#C5B097] cursor-pointer">
            <input
              type="checkbox"
              checked={drawRoute}
              onChange={(e) => setDrawRoute(e.target.checked)}
              className="accent-[#9A6E2A]"
            />
            Pokaż trasę kuriera na mapie po zleceniu
          </label>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-11 rounded-xl mk-gold-btn disabled:opacity-40 disabled:cursor-not-allowed text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {acceptedTerms
                ? `Zleć Kuriera Express · ${formatPln(totalPln)}`
                : 'Zaakceptuj marżę i opłatę kurierską'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );

  if (mode === 'panel') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto karto-scroll p-4 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl mk-bronze-btn flex items-center justify-center">
              <Bike className="w-4 h-4 text-[#F0CF89]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#261A11] dark:text-[#F6ECDC] leading-tight">
                Kurier Express &amp; Zakupy Mini
              </h2>
              <p className="text-[11px] text-[#6E5640] dark:text-[#C5B097]">
                Dowolny sklep lub lokal spoza sieci · przejrzysta marża i opłata
              </p>
            </div>
          </div>
        </div>
        {formBody}
      </div>
    );
  }

  return (
    <section
      id="kurier-express-sekcja"
      aria-label="Zamówienie Kuriera Express i Zakupy Mini"
      className="mk-card rounded-[22px] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl mk-gold-btn flex items-center justify-center shrink-0">
            <PackagePlus className="w-5 h-5 text-[#1F140C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[#261A11] dark:text-[#F6ECDC] leading-tight">
              Zamów Kuriera Express · Zakupy Mini i lokale spoza sieci
            </h2>
            <p className="text-xs text-[#6E5640] dark:text-[#C5B097] mt-0.5">
              Doliczona marża {MARGIN_PERCENT}% (min. 4 zł) + opłata kurierska od 7,99 zł · akceptowana przed kursem
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="self-start sm:self-auto h-9 px-4 rounded-full mk-bronze-btn text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {expanded ? 'Zwiń konfigurator' : 'Skonfiguruj zlecenie'}
        </button>
      </div>

      {expanded && (
        <div className="pt-3 border-t border-[#EFE5D7] dark:border-[#3A2B1F]">
          {formBody}
        </div>
      )}
    </section>
  );
}
