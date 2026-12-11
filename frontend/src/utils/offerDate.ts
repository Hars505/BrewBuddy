const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface OfferWindow {
  enabled: boolean;
  startDate: string;
  endDate: string;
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
