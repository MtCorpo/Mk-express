import type { LatLng, LatLngBounds, AddressPrediction } from '../types/geo';
import { useMemo, useState } from 'react';
import {
  Check,
  Droplets,
  Pause,
  Play,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  calculateWaterPricing,
  CATEGORY_IMAGES,
  DELIVERY_WINDOWS,
  WATER_CADENCES,
  WATER_KINDS,
  WATER_PACKAGINGS,
} from '../data/catalog';
import { HUBS, HUB_BY_ID } from '../data/network';
import type {
  DeliveryWindow,
  WaterCadence,
  WaterKind,
  WaterPackaging,
  WaterSubscription,
} from '../types/maps';
import { formatPln } from '../utils/geo';
import { PlaceAutocompleteInput } from './PlaceAutocompleteInput';

interface WaterPanelProps {
  defaultHubId: string;
  mapBounds?: LatLngBounds;
  subscriptions: WaterSubscription[];
  onResolveAddress: (
    prediction: AddressPrediction,
    resetSession: () => void
  ) => Promise<{ label: string; location?: LatLng; nearestHubId?: string }>;
  onCreateSubscription: (sub: Omit<WaterSubscription, 'id' | 'createdAt' | 'status'>) => void;
  onAddOneTimeWaterToCart: (payload: {
    title: string;
    subtitle: string;
    unitPricePln: number;
  }) => void;
  onToggleSubscriptionStatus: (id: string) => void;
  onDeleteSubscription: (id: string) => void;
}

export function WaterPanel({
  defaultHubId,
  mapBounds,
  subscriptions,
  onResolveAddress,
  onCreateSubscription,
  onAddOneTimeWaterToCart,
  onToggleSubscriptionStatus,
  onDeleteSubscription,
}: WaterPanelProps) {
  const [waterKind, setWaterKind] = useState<WaterKind>('niegazowana');
  const [packaging, setPackaging] = useState<WaterPackaging>('szklo_075');
  const [unitsPerDelivery, setUnitsPerDelivery] = useState<number>(24);
  const [cadence, setCadence] = useState<WaterCadence>('1x_tydzien');
  const [windowSlot, setWindowSlot] = useState<DeliveryWindow>('06:30–08:00');
  const [hubId, setHubId] = useState<string>(defaultHubId || HUBS[0].id);
  const [addressLabel, setAddressLabel] = useState('');
  const [addressLocation, setAddressLocation] = useState<LatLng | undefined>();
  const [handDelivery, setHandDelivery] = useState(true);
  const [returnEmptyBottles, setReturnEmptyBottles] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  const selectedPack = useMemo(
    () => WATER_PACKAGINGS.find((p) => p.id === packaging) ?? WATER_PACKAGINGS[0],
    [packaging]
  );

  const selectedCadence = useMemo(
    () => WATER_CADENCES.find((c) => c.id === cadence) ?? WATER_CADENCES[2],
    [cadence]
  );

  const selectedKind = useMemo(
    () => WATER_KINDS.find((k) => k.id === waterKind) ?? WATER_KINDS[0],
    [waterKind]
  );

  const activeHub = HUB_BY_ID[hubId] ?? HUB_BY_ID[defaultHubId] ?? HUBS[0];

  const pricing = useMemo(
    () => calculateWaterPricing(packaging, unitsPerDelivery, cadence),
    [packaging, unitsPerDelivery, cadence]
  );

  const handleSelectPackaging = (nextPack: WaterPackaging) => {
    setPackaging(nextPack);
    const packObj = WATER_PACKAGINGS.find((p) => p.id === nextPack);
    if (packObj && !packObj.quantities.includes(unitsPerDelivery)) {
      setUnitsPerDelivery(packObj.quantities[1] ?? packObj.quantities[0]);
    }
    if (packObj && !packObj.returnable) {
      setReturnEmptyBottles(false);
    }
  };

  const handleActivate = () => {
    onCreateSubscription({
      waterKind,
      packaging,
      unitsPerDelivery,
      cadence,
      window: windowSlot,
      addressLabel: addressLabel.trim() || `${activeHub.city} — rejon ${activeHub.zoneLabel}`,
      addressLocation: addressLocation ?? activeHub.location,
      hubId: activeHub.id,
      hubName: activeHub.name,
      pricePerDeliveryPln: pricing.pricePerDeliveryPln,
      monthlyEstimatePln: pricing.monthlyEstimatePln,
      discountPercent: pricing.discountPercent,
      handDelivery,
      returnEmptyBottles: selectedPack.returnable && returnEmptyBottles,
      nextDeliveryLabel: `${selectedCadence.nextLabel} (${windowSlot})`,
    });
  };

  const handleOneTimeAdd = () => {
    onAddOneTimeWaterToCart({
      title: `Woda ${selectedKind.label.toLowerCase()} (${unitsPerDelivery} ${selectedPack.unitLabel})`,
      subtitle: `${selectedPack.label} · dostawa do ręki z ${activeHub.code}`,
      unitPricePln: pricing.pricePerDeliveryPln,
    });
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto karto-scroll divide-y divide-slate-200 dark:divide-slate-800">
      {/* Header & studio photograph */}
      <section className="p-4 space-y-3">
        <div className="aspect-[16/9] w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
          {!imgFailed ? (
            <img
              src={CATEGORY_IMAGES.woda}
              alt="Skrzynka szklanych butelek zwrotnych wody źródlanej w abonamencie"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-blue-700/60">
              <Droplets className="w-8 h-8" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Woda w abonamencie — dostawa do ręki
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Stałe dostawy z najbliższego z 50 hubów prosto pod drzwi lub do biura, z wniesieniem i
            odbiorem pustych butelek zwrotnych.
          </p>
        </div>
      </section>

      {/* Configurator */}
      <section className="p-4 space-y-4">
        {/* Water type */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            01. Rodzaj wody
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WATER_KINDS.map((k) => {
              const active = waterKind === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setWaterKind(k.id)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-blue-800 dark:text-blue-300'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {k.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{k.hint}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Packaging */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            02. Opakowanie i ilość w dostawie
          </div>
          <div className="space-y-1.5">
            {WATER_PACKAGINGS.map((p) => {
              const active = packaging === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPackaging(p.id)}
                  className={`w-full px-3 py-2 rounded-lg border flex items-center justify-between text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span
                    className={`text-xs font-medium ${
                      active
                        ? 'text-blue-800 dark:text-blue-300'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {p.label}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    od {formatPln(p.baseUnitPrice * 0.78)} / {p.unitLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg mt-2">
            {selectedPack.quantities.map((q) => {
              const active = unitsPerDelivery === q;
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => setUnitsPerDelivery(q)}
                  className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {q} {selectedPack.unitLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cadence & time window */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            03. Częstotliwość i okno dostawy
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WATER_CADENCES.map((c) => {
              const active = cadence === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCadence(c.id)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/50'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`text-xs font-medium ${
                      active
                        ? 'text-blue-800 dark:text-blue-300'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {c.label}
                  </div>
                  <div className="font-mono tabular-nums text-[11px] text-emerald-700 dark:text-emerald-400">
                    −{c.discountPercent}% rabatu
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {DELIVERY_WINDOWS.map((slot) => {
              const active = windowSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setWindowSlot(slot)}
                  className={`py-1.5 px-2.5 text-[11px] font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        {/* Address & assigned hub */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            04. Adres i hub realizujący
          </div>
          <PlaceAutocompleteInput
            value={addressLabel}
            onChange={(val) => {
              setAddressLabel(val);
              if (!val.trim()) setAddressLocation(undefined);
            }}
            onSelectPrediction={async (pred, reset) => {
              const resolved = await onResolveAddress(pred, reset);
              setAddressLabel(resolved.label);
              setAddressLocation(resolved.location);
              if (resolved.nearestHubId) setHubId(resolved.nearestHubId);
            }}
            placeholder="Wpisz adres dostawy (dobierzemy najbliższy hub)..."
            ariaLabel="Adres dostawy wody w abonamencie"
            locationBias={mapBounds}
          />
          <label className="block">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Przypisany hub (zapas: {activeHub.waterStockCrates} skrzynek)
            </span>
            <select
              value={activeHub.id}
              onChange={(e) => setHubId(e.target.value)}
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              {HUBS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.code} · {h.city} ({h.voivodeshipName}) — {h.waterStockCrates} skrz.
                </option>
              ))}
            </select>
          </label>

          <div className="pt-1 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={handDelivery}
                onChange={(e) => setHandDelivery(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 text-blue-700"
              />
              Przekazanie bezpośrednio do ręki (wniesienie bez dopłaty)
            </label>
            {selectedPack.returnable && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={returnEmptyBottles}
                  onChange={(e) => setReturnEmptyBottles(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-700"
                />
                Odbiór pustych butelek / skrzynek zwrotnych przy dostawie
              </label>
            )}
          </div>
        </div>

        {/* Summary & CTA */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Jedna dostawa ({unitsPerDelivery} {selectedPack.unitLabel} · −{pricing.discountPercent}%)
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatPln(pricing.pricePerDeliveryPln)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Szacunkowo miesięcznie ({selectedCadence.deliveriesPerMonth} dostaw)
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-blue-700 dark:text-blue-400">
                {formatPln(pricing.monthlyEstimatePln)}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
              {formatPln(pricing.unitFinalPricePln)} / {selectedPack.unitLabel} · dostawa kurierem 0,00 zł
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleActivate}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Aktywuj abonament
            </button>
            <button
              type="button"
              onClick={handleOneTimeAdd}
              title="Dodaj pojedynczą dostawę do koszyka"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              Na próbę
            </button>
          </div>
        </div>
      </section>

      {/* Active subscriptions list */}
      {subscriptions.length > 0 && (
        <section className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Twoje abonamenty wody
            </h3>
            <span className="font-mono tabular-nums text-slate-500">{subscriptions.length}</span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {subscriptions.map((sub) => {
              const pack = WATER_PACKAGINGS.find((p) => p.id === sub.packaging);
              const kind = WATER_KINDS.find((k) => k.id === sub.waterKind);
              const cad = WATER_CADENCES.find((c) => c.id === sub.cadence);
              return (
                <li key={sub.id} className="py-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {kind?.label} · {sub.unitsPerDelivery} {pack?.unitLabel} ({pack?.label})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {cad?.label} · {sub.hubName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {sub.addressLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleSubscriptionStatus(sub.id)}
                        title={sub.status === 'Aktywny' ? 'Wstrzymaj' : 'Wznów'}
                        aria-label={sub.status === 'Aktywny' ? 'Wstrzymaj abonament' : 'Wznów abonament'}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {sub.status === 'Aktywny' ? (
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubscription(sub.id)}
                        title="Anuluj abonament"
                        aria-label="Anuluj abonament"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-0.5">
                    <span
                      className={
                        sub.status === 'Aktywny'
                          ? 'text-emerald-700 dark:text-emerald-400 font-sans font-medium'
                          : 'text-amber-700 dark:text-amber-400 font-sans font-medium'
                      }
                    >
                      {sub.status} · {sub.nextDeliveryLabel}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatPln(sub.pricePerDeliveryPln)} / dost.
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
