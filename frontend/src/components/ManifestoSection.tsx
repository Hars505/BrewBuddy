import { motion, useReducedMotion } from "framer-motion";
import type { LandingData } from "../types/storefront";
import { REVEAL_TRANSITION } from "../utils/motion";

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
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={prefersReduced ? { duration: 0 } : REVEAL_TRANSITION}
        className="max-w-[1160px] mx-auto px-4 sm:px-8"
      >
        <div className="flex items-center gap-4 mb-8">
          <span className="text-xs text-[#75695D] tabular-nums">{landing.manifestoNumber}</span>
          <span className="h-px flex-1 bg-[#261E18]/12" aria-hidden="true" />
        </div>

        <div className="max-w-[760px] space-y-6">
          <h2
            id="manifesto-heading"
            className="font-display text-[36px] sm:text-[50px] md:text-[58px] leading-[1.06] tracking-[-0.02em] font-normal text-[#261E18]"
          >
            {landing.manifestoHeadline}
          </h2>
          <p className="text-sm sm:text-base text-[#75695D] max-w-[48ch] leading-relaxed">
            {landing.manifestoBody}
          </p>
        </div>
      </motion.div>
    </section>
  );
}
