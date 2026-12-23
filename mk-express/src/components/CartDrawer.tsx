import { useEffect, useState } from 'react';
import {
  Bike,
  Crosshair,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, CourierChannel, PaymentMethod } from '../types/maps';
import { formatPln } from '../utils/geo';
import { PaymentSelector } from './PaymentSelector';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  sourceName: string;
  initialAddress: string;
  initialLocation?: google.maps.LatLngLiteral;
  mapBounds?: google.maps.LatLngBoundsLiteral;
  isLocating: boolean;
  onUpdateQty: (id: string, delta: number) => void;
  onClearCart: () => void;
  onResolveAddress: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => Promise<{ label: string; location?: google.maps.LatLngLiteral }>;
  onUseMyLocation: () => void;
  onPlaceOrder: (payload: {
    deliveryMode: 'express' | 'pickup';
    addressLabel: string;
    addressLocation?: google.maps.LatLngLiteral;
    drawRoute: boolean;
    courierChannel?: CourierChannel;
    paymentMethod?: PaymentMethod;
    blikCode?: string;
  }) => void;
}

const MIN_ORDER_PLN = 25;
const EXPRESS_FEE = 4.99;
const LOCAL_FEE = 2.99;

export function CartDrawer({
  open,
  onClose,
  cart,
  sourceName,
  initialAddress,
  initialLocation,
  mapBounds,
  isLocating,
  onUpdateQty,
  onClearCart,
  onResolveAddress,
  onUseMyLocation,
  onPlaceOrder,
}: CartDrawerProps) {
  const [deliveryMode, setDeliveryMode] = useState<'express' | 'pickup'>('express');
  const [addressLabel, setAddressLabel] = useState(initialAddress);
  const [addressLocation, setAddressLocation] = useState<google.maps.LatLngLiteral | undefined>(
    initialLocation
  );
  const [drawRoute, setDrawRoute] = useState(true);
  const [courierChannel, setCourierChannel] = useState<CourierChannel>('mk_home');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod_cash');
  const [blikCode, setBlikCode] = useState('');

  useEffect(() => {
    if (initialAddress) setAddressLabel(initialAddress);
    if (initialLocation) setAddressLocation(initialLocation);
  }, [initialAddress, initialLocation]);

  useEffect(() => {
    if (deliveryMode === 'pickup' && paymentMethod === 'courier_subaccount') {
      setPaymentMethod('blik');
    }
  }, [deliveryMode, paymentMethod]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPricePln * item.quantity, 0);
  const deliveryFee = subtotal === 0 ? 0 : deliveryMode === 'express' ? EXPRESS_FEE : LOCAL_FEE;
  const total = subtotal + deliveryFee;

  const canSubmit =
    cart.length > 0 &&
    subtotal >= MIN_ORDER_PLN &&
    (deliveryMode === 'pickup' || addressLabel.trim().length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Koszyk zamówienia"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md h-full bg-[#FFFDFA] dark:bg-[#18110C] border-l border-[#E7DAC7] dark:border-[#3A2B1F] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="h-14 px-5 border-b border-[#E7DAC7] dark:border-[#3A2B1F] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[#261A11] dark:text-[#F6ECDC]">
              Koszyk
            </h2>
            {cart.length > 0 && (
              <span className="font-mono tabular-nums text-xs font-bold text-[#9A6E2A] dark:text-[#E2C17A]">
                ({cart.reduce((s, i) => s + i.quantity, 0)})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
              >
                Wyczyść
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij koszyk"
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Twój koszyk jest pusty
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
              Dodaj kawę, herbatę, bułki odżywcze, pakiet śniadaniowy, produkty partnerskie albo
              jednorazową dostawę wody.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 px-4 py-2 text-xs font-semibold rounded-xl mk-bronze-btn cursor-pointer"
            >
              Wróć do oferty
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto karto-scroll divide-y divide-slate-200 dark:divide-slate-800">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 px-5">
                {cart.map((item) => (
                  <li key={item.id} className="py-3.5 flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-md object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                      <div className="font-mono tabular-nums text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                        {formatPln(item.unitPricePln * item.quantity)}
                      </div>
                    </div>
                    <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Usuń jedną sztukę: ${item.title}`}
                        className="w-7 h-7 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        )}
                      </button>
                      <span className="w-6 text-center font-mono tabular-nums text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Dodaj jedną sztukę: ${item.title}`}
                        className="w-7 h-7 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Delivery mode & address */}
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('express')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      deliveryMode === 'express'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Ekspres do ręki
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('pickup')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      deliveryMode === 'pickup'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Odbiór osobisty
                  </button>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Realizacja: <span className="font-medium text-slate-800 dark:text-slate-200">{sourceName}</span>
                </div>

                {deliveryMode === 'express' && (
                  <div className="space-y-2.5">
                    <PlaceAutocompleteInput
                      value={addressLabel}
                      onChange={(val) => {
                        setAddressLabel(val);
                        if (!val.trim()) setAddressLocation(undefined);
                      }}
                      onSelectPrediction={async (pred, reset) => {
                        const res = await onResolveAddress(pred, reset);
                        setAddressLabel(res.label);
                        setAddressLocation(res.location);
                      }}
                      placeholder="Adres dostawy (ulica, numer, miasto)..."
                      ariaLabel="Adres dostawy ekspresowej"
                      locationBias={mapBounds}
                      trailingAction={
                        <button
                          type="button"
                          onClick={onUseMyLocation}
                          disabled={isLocating}
                          title="Moja lokalizacja"
                          aria-label="Użyj mojej lokalizacji"
                          className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-700 cursor-pointer"
                        >
                          {isLocating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      }
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={drawRoute}
                        onChange={(e) => setDrawRoute(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-blue-700"
                      />
                      Wyznacz trasę kuriera na mapie Google po złożeniu
                    </label>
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
              </div>
            </div>

            {/* Footer totals */}
            <div className="p-5 border-t border-[#E7DAC7] dark:border-[#3A2B1F] bg-[#FAF6F0] dark:bg-[#140E0A] space-y-3 shrink-0">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Produkty</span>
                  <span className="font-mono tabular-nums">{formatPln(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>
                    {deliveryMode === 'pickup'
                      ? 'Opłata lokalowa MK (niska stawka)'
                      : 'Opłata kurierska Express'}
                  </span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                    {formatPln(deliveryFee)}
                  </span>
                </div>
                {subtotal < MIN_ORDER_PLN && (
                  <div className="text-[11px] bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 rounded-lg mt-1.5">
                    Dodaj produkty za min.{' '}
                    <strong className="font-mono tabular-nums">
                      {formatPln(Math.max(0, MIN_ORDER_PLN - subtotal))}
                    </strong>
                    , aby uruchomić dostawę Express (min. 25,00 zł).
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#261A11] dark:text-[#F6ECDC] pt-1.5 border-t border-[#E7DAC7] dark:border-[#3A2B1F]">
                  <span>Razem (Split-Payment)</span>
                  <span className="font-mono tabular-nums mk-gold-text font-extrabold">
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
                    addressLabel:
                      deliveryMode === 'pickup'
                        ? `Odbiór: ${sourceName}`
                        : addressLabel.trim(),
                    addressLocation,
                    drawRoute: deliveryMode === 'express' && drawRoute,
                    courierChannel: deliveryMode === 'pickup' ? 'pickup' : courierChannel,
                    paymentMethod,
                    blikCode:
                      paymentMethod === 'blik' && blikCode.trim() ? blikCode.trim() : undefined,
                  });
                  setBlikCode('');
                }}
                className="w-full h-11 px-4 rounded-xl mk-bronze-btn disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Bike className="w-4 h-4 text-[#E5C785]" aria-hidden="true" />
                {subtotal < MIN_ORDER_PLN
                  ? 'Minimum 25,00 zł'
                  : deliveryMode === 'pickup'
                    ? `Zamów w lokalu · ${formatPln(total)}`
                    : `Zamów Express · ${formatPln(total)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
