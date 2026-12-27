import type { LatLng, LatLngBounds, AddressPrediction } from '../types/geo';
import { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  Crosshair,
  Footprints,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import { BREAKFAST_VENUES, HUBS } from '../data/network';
import { MkImage } from './MkImage';
import { OUTDOOR_TRAINING_FILTERS } from '../data/poi';
import type {
  CartItem,
  CourierChannel,
  OutdoorSpotFilter,
  PaymentMethod,
  TrainingSpot,
} from '../types/maps';
import { formatDistance, formatPln } from '../utils/geo';
import { PaymentSelector } from './PaymentSelector';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

interface InlineCartSectionProps {
  cart: CartItem[];
  deliveryMode: 'express' | 'pickup';
  onChangeDeliveryMode: (mode: 'express' | 'pickup') => void;
  selectedLocalId: string;
  onChangeSelectedLocalId: (id: string) => void;
  addressLabel: string;
  addressLocation?: LatLng;
  onChangeAddress: (label: string, location?: LatLng) => void;
  onResolveAddress: (
    prediction: AddressPrediction,
    resetSession: () => void
  ) => Promise<{ label: string; location?: LatLng }>;
  onUseMyLocation: () => void;
  isLocating: boolean;
  // Trening Plener real nearby spot search (Dom & Biuro removed)
  trainingSpots: TrainingSpot[];
  selectedTrainingSpotId: string | null;
  isSearchingTraining: boolean;
  trainingSearchError: string | null;
  trainingFilter: OutdoorSpotFilter;
  onSearchTrainingSpots: (filter?: OutdoorSpotFilter) => void;
  onSelectTrainingSpot: (spot: TrainingSpot) => void;
  mapBounds?: LatLngBounds;
  onUpdateQty: (id: string, delta: number) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    deliveryMode: 'express' | 'pickup';
    addressLabel: string;
    addressLocation?: LatLng;
    drawRoute: boolean;
    courierChannel?: CourierChannel;
    paymentMethod?: PaymentMethod;
    blikCode?: string;
  }) => void;
  activeOrdersCount: number;
  onOpenDeliveries: () => void;
}

const MIN_ORDER_PLN = 25;
const EXPRESS_FEE = 4.99;
const LOCAL_FEE = 2.99;

export function InlineCartSection({
  cart,
  deliveryMode,
  onChangeDeliveryMode,
  selectedLocalId,
  onChangeSelectedLocalId,
  addressLabel,
  addressLocation,
  onChangeAddress,
  onResolveAddress,
  onUseMyLocation,
  isLocating,
  trainingSpots,
  selectedTrainingSpotId,
  isSearchingTraining,
  trainingSearchError,
  trainingFilter,
  onSearchTrainingSpots,
  onSelectTrainingSpot,
  mapBounds,
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
  activeOrdersCount,
  onOpenDeliveries,
}: InlineCartSectionProps) {
  const [drawRoute, setDrawRoute] = useState(false);
  const [showOutdoorPicker, setShowOutdoorPicker] = useState(false);
  const [localInput, setLocalInput] = useState(addressLabel);
  const [courierChannel, setCourierChannel] = useState<CourierChannel>('mk_home');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod_cash');
  const [blikCode, setBlikCode] = useState('');

  useEffect(() => {
    setLocalInput(addressLabel);
  }, [addressLabel]);

  useEffect(() => {
    if (deliveryMode === 'pickup' && paymentMethod === 'courier_subaccount') {
      setPaymentMethod('blik');
    }
  }, [deliveryMode, paymentMethod]);

  const localOptions = useMemo(() => {
    const hubs = HUBS.slice(0, 8).map((h) => ({
      id: `hub:${h.id}`,
      label: `${h.name} · ${h.city} (odbiór ~5 min)`,
    }));
    const venues = BREAKFAST_VENUES.slice(0, 10).map((v) => ({
      id: `venue:${v.id}`,
      label: `${v.name} · ${v.district} (odbiór ~${v.prepMinutes} min)`,
    }));
    return [...hubs, ...venues];
  }, []);

  const totalCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.unitPricePln * i.quantity, 0);
  const deliveryFee =
    subtotal === 0 ? 0 : deliveryMode === 'express' ? EXPRESS_FEE : LOCAL_FEE;
  const total = subtotal + deliveryFee;
  const meetsMin = subtotal >= MIN_ORDER_PLN;
  const missing = Math.max(0, MIN_ORDER_PLN - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / MIN_ORDER_PLN) * 100));

  const canSubmit =
    cart.length > 0 &&
    meetsMin &&
    (deliveryMode === 'pickup' || localInput.trim().length > 0);

  return (
    <section
      id="koszyk-sekcja"
      aria-label="Koszyk i zamówienie"
      className="mk-card rounded-[22px] p-4 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#EFE5D7] dark:border-[#3A2B1F] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl mk-bronze-btn flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4 text-[#E5C785]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#261A11] dark:text-[#F6ECDC] leading-tight">
              Koszyk i zamówienie
              {totalCount > 0 && (
                <span className="ml-2 font-mono tabular-nums text-xs font-bold text-[#9A6E2A] dark:text-[#E2C17A]">
                  ({totalCount})
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6E5640] dark:text-[#C5B097]">
              Minimum zamówienia 25,00 zł · rozliczenie Split-Payment
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeOrdersCount > 0 && (
            <button
              type="button"
              onClick={onOpenDeliveries}
              className="text-xs font-semibold text-[#8C6222] dark:text-[#E2C17A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Aktywne ({activeOrdersCount})
            </button>
          )}
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8A7055] hover:text-rose-700 dark:hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Wyczyść</span>
            </button>
          )}
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="py-5 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#261A11] dark:text-[#F6ECDC]">
            Twój koszyk jest pusty
          </p>
          <p className="text-xs text-[#6E5640] dark:text-[#C5B097]">
            Dodaj produkty z oferty powyżej, aby złożyć zamówienie z dostawą lub odbiorem.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Item list */}
          <div className="lg:col-span-7 divide-y divide-[#F0E6D7] dark:divide-[#33251B] border border-[#E7DAC7] dark:border-[#3B2C20] rounded-2xl overflow-hidden">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 bg-[#FFFDFA] dark:bg-[#1C140F]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MkImage
                    src={item.image}
                    alt={item.title}
                    className="w-12 h-12 rounded-xl object-cover bg-[#EFE6D8] dark:bg-[#271C14] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate">
                      {item.subtitle} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatPln(item.unitPricePln)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1 rounded-xl border border-[#DFD0B8] dark:border-[#4A3728] p-0.5 bg-[#FAF6F0] dark:bg-[#140E0A]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      aria-label={`Usuń sztukę ${item.title}`}
                      className="w-6 h-6 rounded-lg inline-flex items-center justify-center text-[#4F3B2A] dark:text-[#E5D7C4] hover:bg-[#EFE5D7] dark:hover:bg-[#2A1E15] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <span className="font-mono tabular-nums text-xs font-bold w-5 text-center text-[#261A11] dark:text-[#F6ECDC]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      aria-label={`Dodaj sztukę ${item.title}`}
                      className="w-6 h-6 rounded-lg inline-flex items-center justify-center mk-gold-btn cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#261A11] dark:text-[#F0CF89] w-16 text-right">
                    {formatPln(item.unitPricePln * item.quantity)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Delivery options & submit */}
          <div className="lg:col-span-5 bg-[#FAF6F0] dark:bg-[#140E0A] border border-[#E7DAC7] dark:border-[#3B2C20] rounded-2xl p-4 space-y-3.5">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeDeliveryMode('express')}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                  deliveryMode === 'express'
                    ? 'mk-bronze-btn'
                    : 'bg-[#FFFDFA] dark:bg-[#1E1610] text-[#6A513B] dark:text-[#CBB69C] border-[#E2D3BC] dark:border-[#3E2F23]'
                }`}
              >
                <Bike className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Dostawa · 4,99 zł</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeDeliveryMode('pickup')}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border ${
                  deliveryMode === 'pickup'
                    ? 'mk-bronze-btn'
                    : 'bg-[#FFFDFA] dark:bg-[#1E1610] text-[#6A513B] dark:text-[#CBB69C] border-[#E2D3BC] dark:border-[#3E2F23]'
                }`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Odbiór · 2,99 zł</span>
              </button>
            </div>

            {deliveryMode === 'express' ? (
              <div className="space-y-2.5">
                {/* Single outdoor training spot finder button (Dom & Biuro removed) */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !showOutdoorPicker;
                    setShowOutdoorPicker(next);
                    if (next && trainingSpots.length === 0) {
                      onSearchTrainingSpots(trainingFilter);
                    }
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    showOutdoorPicker || trainingSpots.length > 0
                      ? 'bg-[#F3E7D2] dark:bg-[#2F2217] text-[#6E4914] dark:text-[#F0CF89] border-[#C89A4B]'
                      : 'bg-[#FFFDFA] dark:bg-[#1E1610] text-[#4F3B2A] dark:text-[#D5C1A8] border-[#E2D3BC] dark:border-[#3E2F23] hover:border-[#C89A4B]'
                  }`}
                >
                  {isSearchingTraining ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Footprints className="w-3.5 h-3.5 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
                  )}
                  <span>
                    Trening Plener — szukaj miejsc do biegania w okolicy
                  </span>
                </button>

                {showOutdoorPicker && (
                  <div className="rounded-xl border border-[#E2D3BC] dark:border-[#3E2F23] bg-[#FFFDFA] dark:bg-[#1C140F] p-2.5 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {OUTDOOR_TRAINING_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onSearchTrainingSpots(f.id)}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                            trainingFilter === f.id
                              ? 'mk-gold-btn'
                              : 'bg-[#FAF6F0] dark:bg-[#140E0A] text-[#5D4632] dark:text-[#D5C1A8] border-[#E2D3BC] dark:border-[#3E2F23]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {isSearchingTraining && (
                      <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] flex items-center gap-1.5 py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B8873D]" />
                        Szukam parków, tras biegowych i siłowni plenerowych...
                      </div>
                    )}

                    {trainingSearchError && !isSearchingTraining && (
                      <p className="text-[10.5px] text-amber-800 dark:text-amber-300">
                        {trainingSearchError}
                      </p>
                    )}

                    {trainingSpots.length > 0 && !isSearchingTraining && (
                      <div className="max-h-36 overflow-y-auto karto-scroll space-y-1">
                        {trainingSpots.map((spot) => {
                          const selected = selectedTrainingSpotId === spot.id;
                          return (
                            <button
                              key={spot.id}
                              type="button"
                              onClick={() => {
                                onSelectTrainingSpot(spot);
                                setLocalInput(`${spot.name} — ${spot.address}`);
                                setShowOutdoorPicker(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B]'
                                  : 'bg-[#FAF6F0] dark:bg-[#140E0A] border-transparent hover:border-[#DFD0B8]'
                              }`}
                            >
                              <div className="font-bold text-[#261A11] dark:text-[#F6ECDC] truncate">
                                {spot.name}
                              </div>
                              <div className="text-[10px] text-[#7D644B] dark:text-[#B49D83] flex items-center gap-1.5 truncate">
                                <span className="truncate">{spot.categoryLabel}</span>
                                <span>·</span>
                                <span className="font-mono tabular-nums font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                                  {formatDistance(spot.distanceMeters)}
                                </span>
                                {spot.rating !== undefined && (
                                  <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                                    <Star className="w-2.5 h-2.5 fill-[#C89A4B] text-[#C89A4B]" />
                                    {spot.rating.toFixed(1)}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <PlaceAutocompleteInput
                  value={localInput}
                  onChange={(val) => {
                    setLocalInput(val);
                    onChangeAddress(val, undefined);
                  }}
                  onSelectPrediction={async (pred, reset) => {
                    const resolved = await onResolveAddress(pred, reset);
                    setLocalInput(resolved.label);
                    onChangeAddress(resolved.label, resolved.location);
                  }}
                  placeholder="Adres dostawy lub miejsce treningu..."
                  ariaLabel="Adres dostawy zamówienia"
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

                <label className="inline-flex items-center gap-2 text-[11px] text-[#6E5640] dark:text-[#C5B097] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={drawRoute}
                    onChange={(e) => setDrawRoute(e.target.checked)}
                    className="rounded border-[#C8B294] accent-[#9A6E2A]"
                  />
                  Pokaż trasę kuriera na mapie po zamówieniu
                </label>
              </div>
            ) : (
              <select
                value={selectedLocalId}
                onChange={(e) => onChangeSelectedLocalId(e.target.value)}
                aria-label="Wybierz punkt odbioru"
                className="w-full h-10 bg-[#FFFDFA] dark:bg-[#1E1610] border border-[#E2D3BC] dark:border-[#3E2F23] rounded-xl px-3 text-xs text-[#261A11] dark:text-[#F6ECDC] focus:outline-none focus:border-[#B8873D]"
              >
                {localOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {!meetsMin && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#7A5219] dark:text-[#F0CF89] bg-[#F5EAD6] dark:bg-[#2E2115] border border-[#DFC597] dark:border-[#5C4327] rounded-lg px-2.5 py-1.5">
                  Brakuje{' '}
                  <strong className="font-mono tabular-nums">{formatPln(missing)}</strong> do
                  minimum 25,00 zł.
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#E9DEC9] dark:bg-[#2D2118] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#B38237] to-[#E2BE79] transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <PaymentSelector
              isPickup={deliveryMode === 'pickup'}
              courierChannel={deliveryMode === 'pickup' ? 'pickup' : courierChannel}
              onChangeCourierChannel={setCourierChannel}
              paymentMethod={paymentMethod}
              onChangePaymentMethod={setPaymentMethod}
              blikCode={blikCode}
              onChangeBlikCode={setBlikCode}
              goodsAmountPln={subtotal}
              courierFeePln={deliveryFee}
            />

            <div className="space-y-1 text-xs pt-2 border-t border-[#E7DAC7] dark:border-[#3B2C20]">
              <div className="flex justify-between text-[#6E5640] dark:text-[#C5B097]">
                <span>Produkty</span>
                <span className="font-mono tabular-nums">{formatPln(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6E5640] dark:text-[#C5B097]">
                <span>
                  {deliveryMode === 'express' ? 'Dostawa Express' : 'Opłata lokalowa'}
                </span>
                <span className="font-mono tabular-nums text-[#8C6222] dark:text-[#E2C17A] font-semibold">
                  {formatPln(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between items-baseline text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] pt-1.5">
                <span>Razem</span>
                <span className="font-mono tabular-nums text-base mk-gold-text font-extrabold">
                  {formatPln(total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                onPlaceOrder({
                  deliveryMode,
                  addressLabel: localInput.trim(),
                  addressLocation,
                  drawRoute: deliveryMode === 'express' && drawRoute,
                  courierChannel: deliveryMode === 'pickup' ? 'pickup' : courierChannel,
                  paymentMethod,
                  blikCode: paymentMethod === 'blik' && blikCode.trim() ? blikCode.trim() : undefined,
                });
                setBlikCode('');
              }}
              className="w-full h-11 rounded-xl mk-bronze-btn disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs transition-all cursor-pointer"
            >
              {meetsMin
                ? `Złóż zamówienie · ${formatPln(total)}`
                : `Dodaj za min. ${formatPln(missing)}`}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
