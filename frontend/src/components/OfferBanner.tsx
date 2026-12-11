import { Tag } from "lucide-react";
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
      className="bg-[#1C1410] text-[#FAF6F0] px-4 py-2.5 text-center border-b border-[#3A2B22]"
    >
      <div className="max-w-[430px] mx-auto flex items-center justify-center gap-2 text-xs leading-snug">
        <Tag className="w-3.5 h-3.5 shrink-0 text-[#E69A6B]" aria-hidden="true" />
        <p className="min-w-0 break-words">
          <span className="font-semibold tracking-tight">{offer.bannerText}</span>
          <span className="text-[#D9CBBF]"> · {offer.subtext}</span>
        </p>
      </div>
    </div>
  );
}
