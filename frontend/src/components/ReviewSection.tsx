import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import type { ProductData } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";

interface ReviewSectionProps {
  headline: string;
  product: ProductData;
}

export function ReviewSection({ headline, product }: ReviewSectionProps) {
  const [index, setIndex] = useState(0);
  const reviews = product.reviews;
  const safeIndex = reviews.length > 0 ? index % reviews.length : 0;
  const current = reviews[safeIndex];

  if (!current) return null;

  return (
    <section
      aria-labelledby="reviews-heading"
      className="border-b border-[#261E18]/12 py-16 sm:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2
            id="reviews-heading"
            className="font-display text-[32px] sm:text-[42px] leading-[1.08] font-normal text-[#261E18]"
          >
            {headline}
          </h2>

          <div className="flex items-center gap-4 text-xs text-[#75695D]">
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + reviews.length) % reviews.length)}
              className="link-underline hover:text-[#261E18] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
            >
              Previous
            </button>
            <span className="tabular-nums">
              0{safeIndex + 1} / 0{reviews.length}
            </span>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % reviews.length)}
              className="link-underline hover:text-[#261E18] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
            >
              Next
            </button>
          </div>
        </div>

        <div className="border-t border-[#261E18]/12 pt-8 min-h-[130px] max-w-[780px]">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={`${product.id}-${safeIndex}`}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={CROSSFADE_TRANSITION}
              className="space-y-4"
            >
              <p className="font-display text-2xl sm:text-4xl leading-[1.2] text-[#261E18]">
                “{current.comment}”
              </p>
              <footer className="text-xs text-[#75695D] tabular-nums">
                {current.author} · {current.city} · {current.rating}/5
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
