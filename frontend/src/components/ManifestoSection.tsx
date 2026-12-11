import { motion, useReducedMotion } from "framer-motion";
import type { LandingData } from "../types/storefront";
import { EDITORIAL_EASE, REVEAL_TRANSITION } from "../utils/motion";

interface ManifestoSectionProps {
  landing: LandingData;
}

export function ManifestoSection({ landing }: ManifestoSectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      aria-labelledby="manifesto-heading"
      className="border-b border-[#261E18]/12 py-16 sm:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8">
        <div className="flex items-center gap-4 mb-8">
          <span className="text-xs text-[#75695D] tabular-nums">{landing.manifestoNumber}</span>
          <motion.span
            initial={prefersReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
            className="h-px flex-1 bg-[#261E18]/14 origin-left"
            aria-hidden="true"
          />
        </div>

        <div className="max-w-[760px] space-y-6">
          <h2 id="manifesto-heading" className="overflow-hidden">
            <motion.span
              initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
              whileInView={{ y: "0%", opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className="block font-display text-[36px] sm:text-[50px] md:text-[58px] leading-[1.06] tracking-[-0.02em] font-normal text-[#261E18]"
            >
              {landing.manifestoHeadline}
            </motion.span>
          </h2>
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ ...REVEAL_TRANSITION, delay: prefersReduced ? 0 : 0.12 }}
            className="text-sm sm:text-base text-[#75695D] max-w-[48ch] leading-relaxed"
          >
            {landing.manifestoBody}
          </motion.p>
        </div>
      </div>
    </section>
  );
}
