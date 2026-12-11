import { motion } from "framer-motion";
import type { LandingData, ProductData, RegionCode } from "../types/storefront";
import { EDITORIAL_EASE, HERO_IMAGE_TRANSITION, REVEAL_TRANSITION } from "../utils/motion";

interface HeroSectionProps {
  landing: LandingData;
  featuredProduct: ProductData | null;
  region: RegionCode;
}

export function HeroSection({ landing, featuredProduct, region }: HeroSectionProps) {
  const aePrice = region === "AE" ? featuredProduct?.regionalPricing?.AE : undefined;
  const priceLabel = aePrice
    ? `${aePrice.symbol}${aePrice.price}`
    : `₹${featuredProduct?.priceInr ?? 540}`;

  return (
    <section id="top" className="border-b border-[#E2D7C8]">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 pt-6 pb-10 sm:pt-10 sm:pb-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
          {/* Left editorial typography */}
          <div className="md:col-span-6 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...REVEAL_TRANSITION, delay: 0.05 }}
              className="flex items-center gap-3"
            >
              <span className="w-7 h-px bg-[#8C7E72]" aria-hidden="true" />
              <p className="text-[11px] tracking-[0.14em] uppercase font-medium text-[#6D6259]">
                {landing.eyebrow}
              </p>
            </motion.div>

            <h1 className="font-display text-[44px] sm:text-[56px] md:text-[64px] leading-[1.02] tracking-[-0.025em] font-medium text-[#1F1915]">
              {landing.heroHeadlineLines.map((line, idx) => (
                <motion.span
                  key={line}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.65,
                    ease: EDITORIAL_EASE,
                    delay: 0.1 + idx * 0.1,
                  }}
                  className="block"
                >
                  {line}
                </motion.span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...REVEAL_TRANSITION, delay: 0.3 }}
              className="text-sm sm:text-base text-[#4A4039] max-w-[38ch] leading-relaxed"
            >
              {landing.heroBody}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...REVEAL_TRANSITION, delay: 0.42 }}
              className="pt-1"
            >
              <a
                href="#coffee"
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-[#464E39] hover:bg-[#383F2D] text-[#FAF6F0] text-xs sm:text-sm font-medium tracking-[0.01em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1915] tabular-nums"
              >
                <span>
                  {landing.heroCtaPrefix} · {priceLabel}
                </span>
                <span aria-hidden="true">→</span>
              </a>
            </motion.div>
          </div>

          {/* Right sunlit product composition — static bottle, 800ms fade-in */}
          <div className="md:col-span-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={HERO_IMAGE_TRANSITION}
              className="overflow-hidden bg-[#EDE4D6] aspect-square max-w-[460px] mx-auto md:ml-auto"
            >
              <img
                src={landing.heroImageUrl}
                alt="Daily Brew Cold Brew bottle and iced glass in warm morning sunlight"
                width={760}
                height={760}
                className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02]"
              />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Hairline-divided 3-stat strip */}
      <div className="border-t border-[#E2D7C8]">
        <dl className="max-w-[1120px] mx-auto px-4 sm:px-8 grid grid-cols-3 divide-x divide-[#E2D7C8]">
          {landing.heroStats.map((stat) => (
            <div key={stat.label} className="py-5 px-2 sm:px-6 text-center">
              <dd className="font-display text-lg sm:text-2xl font-medium text-[#1F1915] tabular-nums">
                {stat.value}
              </dd>
              <dt className="text-[11px] sm:text-xs text-[#6D6259] mt-0.5 leading-snug">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
