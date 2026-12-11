import type { OfferConfig, RegionCode } from "../types/storefront";
import { isOfferActive } from "../utils/offerDate";

interface OfferBannerProps {
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
}

export function OfferBanner({ offer, effectiveDate, region }: OfferBannerProps) {
  if (region !== "IN" || !offer || !isOfferActive(offer, effectiveDate)) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Active promotional offer"
      className="bg-[#1F1915] text-[#FAF6F0] px-4 py-2 text-center"
    >
      <p className="max-w-[1120px] mx-auto text-[11px] sm:text-xs tracking-[0.02em] leading-snug">
        {offer.bannerText}
        <span className="text-[#D4C7B9]"> · Orders above ₹{offer.minOrderInr ?? 499}</span>
      </p>
    </div>
  );
}
