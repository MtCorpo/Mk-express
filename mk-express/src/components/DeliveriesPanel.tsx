import type { LatLngBounds, AddressPrediction } from '../types/geo';
import { useState } from 'react';
import {
  ArrowRight,
  Bike,
  Building2,
  CheckCircle2,
  Coffee,
  Crosshair,
  Loader2,
  Navigation,
  Package,
  ShoppingBag,
} from 'lucide-react';
import type { DeliveryCoverageResult, ExpressOrder } from '../types/maps';
import { formatDistance, formatPln } from '../utils/geo';
import { CHANNEL_LABELS } from './PaymentSelector';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

interface DeliveriesPanelProps {
  mapBounds?: LatLngBounds;
  coverage: DeliveryCoverageResult | null;
  isLocating: boolean;
  onCheckPrediction: (
    prediction: AddressPrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onCheckMyLocation: () => void;
  onRouteCoverage: (coverage: DeliveryCoverageResult, from: 'venue' | 'hub') => void;
  onOrderForCoverage: (coverage: DeliveryCoverageResult) => void;
  orders: ExpressOrder[];
  onAdvanceOrderStatus: (id: string) => void;
  onShowOrderRoute: (order: ExpressOrder) => void;
  onGoToMenu: () => void;
}

const ORDER_STEPS: ExpressOrder['status'][] = [
  'Przyjęte',
  'W przygotowaniu',
  'Kurier w drodze',
  'Doręczone',
];

export function DeliveriesPanel({
  mapBounds,
  coverage,
  isLocating,
  onCheckPrediction,
  onCheckMyLocation,
  onRouteCoverage,
  onOrderForCoverage,
  orders,
  onAdvanceOrderStatus,
  onShowOrderRoute,
  onGoToMenu,
}: DeliveriesPanelProps) {
  const [addressQuery, setAddressQuery] = useState(coverage?.addressLabel ?? '');

  return (
    <div className="flex-1 min-h-0 overflow-y-auto karto-scroll divide-y divide-slate-200 dark:divide-slate-800">
      {/* Express zone address checker powered by Nominatim (OpenStreetMap) */}
      <section className="p-4 space-y-3">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Sprawdź zasięg dostawy ekspresowej
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Wpisz dowolny adres w Polsce — dopasujemy najbliższy hub, lokal śniadaniowy i wolnego
            kuriera w rejonie.
          </p>
        </div>

        <PlaceAutocompleteInput
          value={addressQuery}
          onChange={setAddressQuery}
          onSelectPrediction={async (pred, reset) => {
            setAddressQuery(pred.label);
            await onCheckPrediction(pred, reset);
          }}
          placeholder="np. Marszałkowska 104, Warszawa..."
          ariaLabel="Sprawdź adres dostawy ekspresowej"
          locationBias={mapBounds}
          trailingAction={
            <button
              type="button"
              onClick={onCheckMyLocation}
              disabled={isLocating}
              title="Użyj mojej lokalizacji"
              aria-label="Sprawdź zasięg dla mojej lokalizacji"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          }
        />

        {coverage && (
          <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    coverage.expressAvailable
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {coverage.expressAvailable
                    ? 'Strefa dostawy ekspresowej aktywna'
                    : 'Poza strefą ekspres — dostawa regionalna'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                  {coverage.addressLabel}
                </div>
              </div>
              <span className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
                ~{coverage.estimatedEtaMinutes} min
              </span>
            </div>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400 min-w-0">
                  <Coffee className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{coverage.nearestVenue.city} — {coverage.nearestVenue.district}</span>
                </dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                  {formatDistance(coverage.venueDistanceMeters)}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400 min-w-0">
                  <Building2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{coverage.nearestHub.code} · {coverage.nearestHub.city}</span>
                </dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                  {formatDistance(coverage.hubDistanceMeters)}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400 min-w-0">
                  <Bike className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {coverage.nearestCourier.code} ({coverage.nearestCourier.vehicle})
                  </span>
                </dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                  {formatDistance(coverage.courierDistanceMeters)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOrderForCoverage(coverage)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold mk-bronze-btn rounded-xl transition-all whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#E5C785]" aria-hidden="true" />
                Zamów tutaj
              </button>
              <button
                type="button"
                onClick={() => onRouteCoverage(coverage, coverage.inVenueZone ? 'venue' : 'hub')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                Trasa na mapie
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Active & recent express orders */}
      <section className="p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            Zamówienia ekspresowe
          </h3>
          <span className="font-mono tabular-nums text-slate-500">{orders.length}</span>
        </div>

        {orders.length === 0 ? (
          <div className="py-4 space-y-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
              <Package className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nie masz jeszcze złożonych zamówień. Dodaj kawę, bułki odżywcze, pakiet śniadaniowy
              lub wodę do koszyka, aby uruchomić ekspresową dostawę kurierem.
            </p>
            <button
              type="button"
              onClick={onGoToMenu}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Przejdź do menu
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {orders.map((order) => {
              const stepIdx = ORDER_STEPS.indexOf(order.status);
              const isDone = order.status === 'Doręczone';
              return (
                <li key={order.id} className="py-3.5 first:pt-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#261A11] dark:text-[#F6ECDC] font-mono tabular-nums">
                        <span>
                          {order.orderNumber} · {formatPln(order.totalPln)}
                        </span>
                        {order.orderKind === 'mini_shopping' && (
                          <span className="font-sans text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E7D2] dark:bg-[#2F2217] text-[#7A5219] dark:text-[#F0CF89]">
                            Zakupy Mini
                          </span>
                        )}
                        {order.orderKind === 'external_venue' && (
                          <span className="font-sans text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F3E7D2] dark:bg-[#2F2217] text-[#7A5219] dark:text-[#F0CF89]">
                            Lokal poza siecią
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#4F3B2A] dark:text-[#DECBAE] truncate mt-0.5">
                        {order.itemsSummary}
                      </div>
                      <div className="text-[11px] text-[#7D644B] dark:text-[#B49D83] truncate mt-0.5">
                        {order.sourceName} → {order.addressLabel}
                      </div>
                      {(order.courierChannel || order.paymentLabel) && (
                        <div className="text-[10.5px] text-[#6E5640] dark:text-[#C5B097] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          {order.courierChannel && (
                            <span className="font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                              {CHANNEL_LABELS[order.courierChannel]}
                            </span>
                          )}
                          {order.paymentLabel && <span>· {order.paymentLabel}</span>}
                        </div>
                      )}
                      {order.serviceMarginPln !== undefined && order.storePricePln !== undefined && (
                        <div className="text-[10px] font-mono tabular-nums text-[#7D644B] dark:text-[#B49D83] mt-0.5">
                          Sklep: {formatPln(order.storePricePln)} + Marża:{' '}
                          {formatPln(order.serviceMarginPln)} + Kurier:{' '}
                          {formatPln(order.courierFeePln ?? 0)}
                          {order.marginAccepted ? ' (zaakcept.)' : ''}
                        </div>
                      )}
                      {order.paymentMethod === 'courier_subaccount' && order.subaccountSettlement && (
                        <div className="mt-1.5 rounded-lg bg-[#F7EFE0] dark:bg-[#241A12] border border-[#DFC597] dark:border-[#5C4327] px-2 py-1 text-[10px] font-mono tabular-nums text-[#5D4632] dark:text-[#E5D7C4]">
                          Gotówka: {formatPln(order.subaccountSettlement.cashCollectedPln)} · Subkonto→Lokal:{' '}
                          −{formatPln(order.subaccountSettlement.venueSharePln)} · Kurier:{' '}
                          +{formatPln(order.subaccountSettlement.courierEarningsPln)}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isDone
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[#9A6E2A] dark:text-[#F0CF89]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Minimal segmented progress bar */}
                  <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                    {ORDER_STEPS.map((st, idx) => (
                      <div
                        key={st}
                        className={`h-1 rounded-full ${
                          idx <= stepIdx
                            ? isDone
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-gradient-to-r from-[#B38237] to-[#E2BE79]'
                            : 'bg-[#E9DEC9] dark:bg-[#2D2118]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {order.courierLabel ? `${order.courierLabel} · ` : ''}
                      {isDone
                        ? 'Zakończono'
                        : order.deliveryMode === 'pickup'
                          ? `Odbiór za ~${order.etaMinutes} min`
                          : `ETA ~${order.etaMinutes} min`}
                    </span>

                    <div className="flex items-center gap-3">
                      {order.deliveryMode === 'express' && order.addressLocation && (
                        <button
                          type="button"
                          onClick={() => onShowOrderRoute(order)}
                          className="font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Trasa
                        </button>
                      )}
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id)}
                          className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                        >
                          Następny etap
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
