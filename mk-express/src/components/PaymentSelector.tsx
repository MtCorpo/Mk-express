import {
  ArrowLeftRight,
  Banknote,
  Bike,
  CreditCard,
  Smartphone,
  Wallet,
} from 'lucide-react';
import type {
  CashSettlementBreakdown,
  CourierChannel,
  PaymentMethod,
} from '../types/maps';
import { formatPln } from '../utils/geo';

export const CHANNEL_LABELS: Record<CourierChannel, string> = {
  partner_pyszne: 'Pyszne.pl Express',
  partner_uber: 'Uber Direct Express',
  mk_home: 'Kurier domowy MK',
  pickup: 'Odbiór w lokalu',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  blik: 'BLIK (online)',
  express_transfer: 'Przelew ekspresowy',
  cod_cash: 'Przy odbiorze kurierowi',
  courier_subaccount: 'Gotówka · Subkonto kuriera',
};

export function computeCashSettlement(
  goodsAmountPln: number,
  courierFeePln: number,
  serviceMarginPln = 0
): CashSettlementBreakdown {
  const total = Number((goodsAmountPln + courierFeePln + serviceMarginPln).toFixed(2));
  const platformFee = Number((serviceMarginPln > 0 ? serviceMarginPln : goodsAmountPln * 0.08).toFixed(2));
  const venueShare = Number(Math.max(0, goodsAmountPln - (serviceMarginPln > 0 ? 0 : platformFee)).toFixed(2));
  const courierEarnings = Number(courierFeePln.toFixed(2));
  return {
    cashCollectedPln: total,
    venueSharePln: venueShare,
    courierEarningsPln: courierEarnings,
    platformFeePln: platformFee,
  };
}

interface PaymentSelectorProps {
  isPickup?: boolean;
  courierChannel: CourierChannel;
  onChangeCourierChannel: (next: CourierChannel) => void;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (next: PaymentMethod) => void;
  blikCode: string;
  onChangeBlikCode: (val: string) => void;
  goodsAmountPln: number;
  courierFeePln: number;
  serviceMarginPln?: number;
}

/**
 * Unified Courier Channel & Payment selector:
 * - External express couriers (Pyszne.pl / Uber): BLIK & Przelew ekspresowy (cashless online)
 * - Home delivery (Kurier własny MK): Cash on delivery to courier OR cash settlement via Courier Sub-account (Lokal ↔ Kurier), plus BLIK / Przelew
 */
export function PaymentSelector({
  isPickup = false,
  courierChannel,
  onChangeCourierChannel,
  paymentMethod,
  onChangePaymentMethod,
  blikCode,
  onChangeBlikCode,
  goodsAmountPln,
  courierFeePln,
  serviceMarginPln = 0,
}: PaymentSelectorProps) {
  const isExternalPartner =
    !isPickup && (courierChannel === 'partner_pyszne' || courierChannel === 'partner_uber');

  const handleSelectChannel = (next: CourierChannel) => {
    onChangeCourierChannel(next);
    if (next === 'partner_pyszne' || next === 'partner_uber') {
      if (paymentMethod === 'cod_cash' || paymentMethod === 'courier_subaccount') {
        onChangePaymentMethod('blik');
      }
    }
  };

  const settlement = computeCashSettlement(goodsAmountPln, courierFeePln, serviceMarginPln);

  const paymentOptions: Array<{
    id: PaymentMethod;
    label: string;
    hint: string;
    Icon: typeof Smartphone;
    disabled?: boolean;
  }> = isPickup
    ? [
        { id: 'blik', label: 'BLIK', hint: 'Natychmiastowo', Icon: Smartphone },
        {
          id: 'express_transfer',
          label: 'Przelew ekspres',
          hint: 'Online 24/7',
          Icon: CreditCard,
        },
        {
          id: 'cod_cash',
          label: 'W lokalu',
          hint: 'Gotówka / karta',
          Icon: Banknote,
        },
      ]
    : isExternalPartner
      ? [
          {
            id: 'blik',
            label: 'BLIK',
            hint: 'Wymagany dla Express',
            Icon: Smartphone,
          },
          {
            id: 'express_transfer',
            label: 'Przelew ekspresowy',
            hint: 'Natychmiastowy online',
            Icon: CreditCard,
          },
        ]
      : [
          {
            id: 'cod_cash',
            label: 'Przy odbiorze',
            hint: 'Kurierowi (got./karta)',
            Icon: Banknote,
          },
          {
            id: 'courier_subaccount',
            label: 'Subkonto kuriera',
            hint: 'Rozliczenie Lokal ↔ Kurier',
            Icon: ArrowLeftRight,
          },
          {
            id: 'blik',
            label: 'BLIK',
            hint: 'Online',
            Icon: Smartphone,
          },
          {
            id: 'express_transfer',
            label: 'Przelew ekspres',
            hint: 'Online',
            Icon: CreditCard,
          },
        ];

  return (
    <div className="space-y-2.5 pt-2 border-t border-[#E7DAC7] dark:border-[#3B2C20]">
      {!isPickup && (
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83] flex items-center gap-1.5">
            <Bike className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
            <span>Kurier realizujący dostawę</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: 'mk_home' as const, label: 'Domowa MK', sub: 'Gotówka / online' },
              { id: 'partner_pyszne' as const, label: 'Pyszne.pl', sub: 'BLIK / przelew' },
              { id: 'partner_uber' as const, label: 'Uber', sub: 'BLIK / przelew' },
            ].map((ch) => {
              const active = courierChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChannel(ch.id)}
                  className={`px-2 py-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'mk-gold-btn'
                      : 'bg-[#FFFDFA] dark:bg-[#1E1610] border-[#E2D3BC] dark:border-[#3E2F23] text-[#4F3B2A] dark:text-[#D5C1A8] hover:border-[#C89A4B]'
                  }`}
                >
                  <div className="text-[11px] font-bold leading-tight truncate">{ch.label}</div>
                  <div
                    className={`text-[9.5px] leading-tight mt-0.5 truncate ${
                      active ? 'text-[#2B1C10]/85 font-semibold' : 'text-[#8A7055] dark:text-[#A99278]'
                    }`}
                  >
                    {ch.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-wider text-[#8A7055] dark:text-[#B49D83]">
          <span className="inline-flex items-center gap-1.5">
            <Wallet className="w-3 h-3 text-[#9A6E2A] dark:text-[#E2C17A]" aria-hidden="true" />
            <span>Metoda płatności</span>
          </span>
          {isExternalPartner && (
            <span className="text-[9.5px] normal-case font-semibold text-[#9A6E2A] dark:text-[#E2C17A]">
              Tylko online (kurier partnerski)
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {paymentOptions.map(({ id, label, hint, Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangePaymentMethod(id)}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2 ${
                  active
                    ? 'bg-[#F3E7D2] dark:bg-[#2F2217] border-[#C89A4B] text-[#261A11] dark:text-[#F6ECDC]'
                    : 'bg-[#FFFDFA] dark:bg-[#1E1610] border-[#E2D3BC] dark:border-[#3E2F23] text-[#4F3B2A] dark:text-[#D5C1A8] hover:border-[#C89A4B]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                    active ? 'text-[#8C6222] dark:text-[#F0CF89]' : 'text-[#9A7F62]'
                  }`}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold leading-tight truncate">
                    {label}
                  </span>
                  <span className="block text-[9.5px] text-[#7D644B] dark:text-[#B49D83] leading-tight mt-0.5 truncate">
                    {hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {paymentMethod === 'blik' && (
          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={blikCode}
              onChange={(e) => onChangeBlikCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Kod BLIK (6 cyfr, opcjonalnie)"
              aria-label="Kod BLIK"
              className="flex-1 h-9 px-3 rounded-xl bg-[#FFFDFA] dark:bg-[#1C140F] border border-[#E2D3BC] dark:border-[#423123] font-mono tabular-nums tracking-widest text-xs text-[#261A11] dark:text-[#F6ECDC] placeholder:tracking-normal placeholder:font-sans placeholder:text-[#9A846B] focus:outline-none focus:border-[#B8873D]"
            />
          </div>
        )}

        {paymentMethod === 'courier_subaccount' && !isExternalPartner && !isPickup && (
          <div className="rounded-xl border border-[#DFC597] dark:border-[#5C4327] bg-[#F7EFE0] dark:bg-[#241A12] p-2.5 text-[10.5px] space-y-1">
            <div className="font-bold text-[#6E4914] dark:text-[#F0CF89] flex items-center justify-between">
              <span>Rozliczenie gotówki · Subkonto kuriera</span>
              <span className="font-mono tabular-nums">Lokal ↔ Kurier</span>
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>Gotówka pobrana od klienta</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatPln(settlement.cashCollectedPln)}
              </span>
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>Potrącenie z subkonta → Lokal</span>
              <span className="font-mono tabular-nums font-semibold text-[#8C6222] dark:text-[#E2C17A]">
                −{formatPln(settlement.venueSharePln)}
              </span>
            </div>
            <div className="flex justify-between text-[#5D4632] dark:text-[#D5C1A8]">
              <span>Kurs kuriera (zostaje w gotówce)</span>
              <span className="font-mono tabular-nums font-semibold">
                +{formatPln(settlement.courierEarningsPln)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
