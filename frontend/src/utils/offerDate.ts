const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface OfferWindow {
  enabled: boolean;
  code?: string;
  discountPct?: number;
  minOrderInr?: number;
  startDate: string;
  endDate: string;
}

export interface CheckoutBreakdown {
  subtotal: number;
  discountInr: number;
  finalTotal: number;
  promoApplied: boolean;
  appliedCode: string | null;
}

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

function formatLocalIsoDate(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getEffectiveDateString(search: string, now: Date = new Date()): string {
  const params = new URLSearchParams(search);
  const preview = (params.get("previewDate") ?? "").trim();
  if (isValidIsoCalendarDate(preview)) {
    return preview;
  }
  return formatLocalIsoDate(now);
}

export function isOfferActive(offer: OfferWindow | null | undefined, dateStr: string): boolean {
  if (!offer || !offer.enabled) return false;
  if (!isValidIsoCalendarDate(offer.startDate) || !isValidIsoCalendarDate(offer.endDate)) {
    return false;
  }
  if (!isValidIsoCalendarDate(dateStr)) return false;
  return dateStr >= offer.startDate && dateStr <= offer.endDate;
}

export function computeOfferCheckout(
  unitPriceInr: number,
  quantity: number,
  offer: OfferWindow | null | undefined,
  dateStr: string,
): CheckoutBreakdown {
  const qty = Math.max(1, Math.floor(quantity));
  const subtotal = unitPriceInr * qty;
  const pct = offer?.discountPct ?? 0;
  const minOrder = offer?.minOrderInr ?? 0;

  if (!offer || !isOfferActive(offer, dateStr) || pct <= 0 || subtotal < minOrder) {
    return {
      subtotal,
      discountInr: 0,
      finalTotal: subtotal,
      promoApplied: false,
      appliedCode: null,
    };
  }

  const discountInr = Math.round(subtotal * (pct / 100));
  return {
    subtotal,
    discountInr,
    finalTotal: Math.max(0, subtotal - discountInr),
    promoApplied: true,
    appliedCode: offer.code ?? null,
  };
}
