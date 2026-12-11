import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ProductData } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";

interface EditorialDetailsSectionProps {
  product: ProductData;
}

export function EditorialDetailsSection({ product }: EditorialDetailsSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewIdx, setReviewIdx] = useState(0);

  const safeReviewIdx = reviewIdx % Math.max(1, product.reviews.length);
  const activeReview = product.reviews[safeReviewIdx];

  return (
    <section id="details" className="border-b border-[#E2D7C8] py-12 sm:py-16">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Ingredients & Serving */}
        <div id="ingredients" className="md:col-span-5 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#1F1915] mb-3">
              Ingredients & serving
            </h2>
            <ul className="space-y-1.5 text-sm text-[#4A4039] border-t border-[#E2D7C8] pt-3">
              {product.ingredients.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="text-xs text-[#6D6259] mt-3 leading-relaxed">
              {product.nutritionNote}
            </p>
          </div>

          <ol className="divide-y divide-[#E2D7C8] border-y border-[#E2D7C8]">
            {product.servingSteps.map((step, idx) => (
              <li key={step.step} className="py-3 flex gap-4 text-xs sm:text-sm">
                <span className="text-[#6D6259] tabular-nums shrink-0">0{idx + 1}</span>
                <div>
                  <p className="font-medium text-[#1F1915]">{step.step}</p>
                  <p className="text-[#6D6259] mt-0.5 leading-relaxed">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* FAQ & Reviews */}
        <div id="faq" className="md:col-span-7 space-y-10">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#1F1915] mb-3">
              Common questions
            </h2>
            <div className="divide-y divide-[#E2D7C8] border-y border-[#E2D7C8]">
              {product.faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full py-3.5 text-left flex items-center justify-between gap-4 text-sm font-medium text-[#1F1915] hover:text-[#464E39] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#464E39]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#6D6259] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="pb-4 text-xs sm:text-sm text-[#4A4039] leading-relaxed"
                      >
                        {item.a}
                      </motion.p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reviews crossfade */}
          {activeReview && (
            <div>
              <div className="flex items-center justify-between gap-4 mb-3">
                <h2 className="font-display text-2xl font-medium text-[#1F1915]">
                  Notes from drinkers
                </h2>
                <div className="flex items-center gap-3 text-xs text-[#6D6259]">
                  <button
                    type="button"
                    onClick={() =>
                      setReviewIdx(
                        (i) => (i - 1 + product.reviews.length) % product.reviews.length,
                      )
                    }
                    className="link-underline hover:text-[#1F1915] transition-colors duration-200"
                  >
                    Prev
                  </button>
                  <span className="tabular-nums">
                    {safeReviewIdx + 1}/{product.reviews.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReviewIdx((i) => (i + 1) % product.reviews.length)}
                    className="link-underline hover:text-[#1F1915] transition-colors duration-200"
                  >
                    Next
                  </button>
                </div>
              </div>

              <div className="border-t border-[#E2D7C8] pt-4 min-h-[88px]">
                <AnimatePresence mode="wait">
                  <motion.blockquote
                    key={`${activeReview.author}-${safeReviewIdx}`}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={CROSSFADE_TRANSITION}
                    className="space-y-1.5"
                  >
                    <p className="text-sm sm:text-base text-[#1F1915] leading-relaxed">
                      “{activeReview.comment}”
                    </p>
                    <footer className="text-xs text-[#6D6259]">
                      {activeReview.author} · {activeReview.city}
                    </footer>
                  </motion.blockquote>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
