import { motion, useReducedMotion } from "framer-motion";
import type { LandingData, ProductData, RegionCode } from "../types/storefront";
import { EDITORIAL_EASE, HERO_IMAGE_TRANSITION, REVEAL_TRANSITION } from "../utils/motion";

interface HeroSectionProps {
  landing: LandingData;
  featuredProduct: ProductData | null;
  region: RegionCode;
}

export function HeroSection({ landing, featuredProduct, region }: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const aePrice = region === "AE" ? featuredProduct?.regionalPricing?.AE : undefined;
  const priceLabel = aePrice
    ? `${aePrice.symbol}${aePrice.price}`
    : `₹${featuredProduct?.priceInr ?? 590}`;
  const packSize = featuredProduct?.packSize ?? "6 × 200 ml";

  return (
    <section id="hero" className="relative border-b border-[#261E18]/12">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-6 pb-12 sm:pt-10 sm:pb-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
          {/* ~45% left editorial area with masked baseline text reveal */}
          <div className="md:col-span-5 space-y-5">
            <h1 className="font-display text-[48px] sm:text-[62px] lg:text-[72px] leading-[1.02] tracking-[-0.02em] font-normal text-[#261E18]">
              {landing.heroHeadlineLines.map((line, idx) => (
                <span key={line} className="block overflow-hidden pb-1">
                  <motion.span
                    initial={prefersReduced ? false : { y: "105%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{
                      duration: 0.7,
                      ease: EDITORIAL_EASE,
                      delay: prefersReduced ? 0 : 0.12 + idx * 0.12,
                    }}
                    className="block"
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...REVEAL_TRANSITION,
                delay: prefersReduced ? 0 : 0.34,
              }}
              className="text-sm sm:text-base text-[#75695D] max-w-[34ch] leading-relaxed"
            >
              {landing.heroBody}
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                ...REVEAL_TRANSITION,
                delay: prefersReduced ? 0 : 0.44,
              }}
              className="pt-2 space-y-3"
            >
              <a
                href="#menu"
                className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 bg-[#40513D] hover:bg-[#334130] text-[#F3EEE5] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261E18]"
              >
                {landing.heroCta}
              </a>

              <p className="text-xs text-[#75695D] tabular-nums">
                {packSize} · {priceLabel}
              </p>
            </motion.div>
          </div>

          {/* ~55% right hero product photography — static bottle, 800ms fade-in */}
          <div className="md:col-span-7">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={prefersReduced ? { duration: 0 } : HERO_IMAGE_TRANSITION}
              className="overflow-hidden bg-[#EAE2D4] aspect-[880/760] w-full"
            >
              <img
                src={landing.heroImageUrl}
                alt="Daily Brew amber cold brew bottle and iced glass in warm daylight on limestone"
                width={880}
                height={760}
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>
        </div>

        {/* KVART-inspired drip scroll indicator */}
        <div className="hidden md:flex flex-col items-center gap-2 pt-8 text-[#75695D]" aria-hidden="true">
          <span className="text-[10px] tracking-[0.18em] uppercase">Scroll</span>
          <span className="hero-drip-line" />
        </div>
      </div>
    </section>
  );
}
