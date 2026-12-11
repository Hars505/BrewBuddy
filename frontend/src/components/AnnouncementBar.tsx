import type { OfferConfig, RegionCode } from "../types/storefront";
import { isOfferActive } from "../utils/offerDate";

interface AnnouncementBarProps {
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
}

export function AnnouncementBar({ offer, effectiveDate, region }: AnnouncementBarProps) {
  if (region !== "IN" || !offer || !isOfferActive(offer, effectiveDate)) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Active promotional offer"
      className="bg-[#261E18] text-[#F3EEE5] px-4 py-2 text-center"
    >
      <p className="max-w-[1160px] mx-auto text-[11px] sm:text-xs leading-snug">
        {offer.bannerText}
        <span className="text-[#C9BEB2]"> · Orders above ₹{offer.minOrderInr ?? 499}</span>
      </p>
    </div>
  );
}
