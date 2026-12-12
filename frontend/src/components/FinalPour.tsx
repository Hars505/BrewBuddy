import { ArrowRight } from "lucide-react";
import type { LandingData, ProductData, RegionCode } from "../types/storefront";

interface FinalPourProps {
  landing: LandingData;
  featuredProduct: ProductData | null;
  region: RegionCode;
  onAddPack: (product: ProductData) => void;
}

/** Sunlit final payoff showing Daily Brew pouring into an iced glass. */
export function FinalPour({ landing, featuredProduct, region, onAddPack }: FinalPourProps) {
  const aePrice = region === "AE" ? featuredProduct?.regionalPricing?.AE : undefined;
  const priceText = aePrice
    ? `${aePrice.symbol}${aePrice.price}`
    : `₹${featuredProduct?.priceInr ?? 590}`;

  return (
    <section
      aria-labelledby="final-pour-heading"
      className="bg-[#F3EBDD] border-b border-[#261710]/12 py-14 sm:py-20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-7 overflow-hidden bg-[#D7C1A5]/35 aspect-[4/3]">
          <img
            src={landing.finalPourImageUrl}
            srcSet="/images/final-pour-760.webp 760w, /images/final-pour.webp 1280w"
            sizes="(max-width: 1024px) 100vw, 58vw"
            alt="Daily Brew amber glass bottle pouring dark cold brew over crystal ice cubes"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#9C6441]">
            From bottle to your glass
          </p>
          <h2
            id="final-pour-heading"
            className="font-display text-[38px] sm:text-[50px] leading-[1.06] font-normal text-[#261710]"
          >
            Cold-steeped <em className="italic text-[#9C6441]">clarity</em> over ice.
          </h2>
          <p className="text-sm text-[#542F20] leading-relaxed">{landing.finalPourSpec}</p>

          {featuredProduct && (
            <div className="pt-2 space-y-4">
              <div className="flex items-center gap-4 text-xs sm:text-sm text-[#261710] tabular-nums">
                <span className="font-medium">{featuredProduct.shortTabLabel}</span>
                <span className="text-[#542F20]/40">|</span>
                <span>{featuredProduct.packSize}</span>
                <span className="text-[#542F20]/40">|</span>
                <span className="font-semibold">{priceText}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onAddPack(featuredProduct)}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261710]"
                >
                  <span>{landing.heroCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#discovery"
                  className="text-xs sm:text-sm text-[#542F20] hover:text-[#261710] film-link"
                >
                  Compare Classic & Hazelnut
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
