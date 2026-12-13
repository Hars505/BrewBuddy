import type { LandingData, ProductData, RegionCode } from "../types/storefront";

interface FinalPourProps {
  landing: LandingData;
  featuredProduct?: ProductData | null;
  region?: RegionCode;
  onAddPack?: (product: ProductData) => void;
}

/** Sunlit final pour visual payoff — minimal copy so photography leads cleanly. */
export function FinalPour({ landing }: FinalPourProps) {
  return (
    <section
      aria-labelledby="final-pour-heading"
      className="bg-[#F3EBDD] border-b border-[#261710]/10 py-14 sm:py-20"
    >
      <div className="max-w-[1360px] 2xl:max-w-[1500px] mx-auto px-5 sm:px-8 md:px-10 xl:px-14 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-14 items-center">
        <div className="md:col-span-6 lg:col-span-7 overflow-hidden bg-[#D7C1A5]/30 aspect-[4/3]">
          <img
            src={landing.finalPourImageUrl}
            srcSet="/images/final-pour-760.webp 760w, /images/final-pour.webp 1280w"
            sizes="(max-width: 1024px) 100vw, 58vw"
            alt="Daily Brew amber glass bottle pouring dark cold brew over crystal ice cubes"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="md:col-span-6 lg:col-span-5 space-y-4">
          <h2
            id="final-pour-heading"
            className="font-display text-[38px] sm:text-[52px] leading-[1.04] font-normal text-[#261710]"
          >
            Cold-steeped <em className="italic text-[#9C6441]">clarity</em> over ice.
          </h2>
          <p className="text-sm text-[#542F20] leading-relaxed max-w-[34ch]">
            {landing.finalPourSpec}
          </p>
        </div>
      </div>
    </section>
  );
}
