import { AlertCircle, ArrowRight, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import type { ProductData } from "../types/storefront";

interface CustomerExperienceProps {
  headline: string;
  product: ProductData;
  onOpenChat: (initialQuestion?: string) => void;
}

/**
 * Minimal post-packaging customer reviews, ingredients/allergen facts,
 * accessible FAQ accordions, and direct Brew Buddy contact strip before footer.
 */
export function CustomerExperience({ headline, product, onOpenChat }: CustomerExperienceProps) {
  const [reviewIndex, setReviewIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const reviews = product.reviews;
  const currentReview = reviews[reviewIndex % reviews.length] ?? reviews[0];
  const isHazelnut = product.id.includes("hazelnut");

  return (
    <section
      id="faq"
      aria-label="Customer reviews, ingredients, and frequently asked questions"
      className="scroll-mt-28 bg-[#F3EBDD] pt-16 sm:pt-20 pb-20 sm:pb-28"
    >
      <div className="max-w-[1360px] 2xl:max-w-[1500px] mx-auto px-5 sm:px-8 md:px-10 xl:px-14 space-y-16">
        {/* Row 1: Editorial Single Customer Quote + Refrigeration / Ingredients */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 xl:gap-16 items-start pb-14 border-b border-[#261710]/12">
          <div className="md:col-span-6 lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#261710]">
                {headline}
              </h2>

              {reviews.length > 1 && (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous customer review"
                    onClick={() =>
                      setReviewIndex((i) => (i - 1 + reviews.length) % reviews.length)
                    }
                    className="w-8 h-8 rounded-full border border-[#261710]/20 flex items-center justify-center text-[#261710] hover:bg-[#261710] hover:text-[#F3EBDD] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#542F20] tabular-nums min-w-[3.5ch] text-center">
                    {reviewIndex + 1}/{reviews.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next customer review"
                    onClick={() => setReviewIndex((i) => (i + 1) % reviews.length)}
                    className="w-8 h-8 rounded-full border border-[#261710]/20 flex items-center justify-center text-[#261710] hover:bg-[#261710] hover:text-[#F3EBDD] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {currentReview && (
              <blockquote className="space-y-3 pt-2">
                <p className="font-display text-2xl sm:text-3xl leading-[1.25] text-[#261710]">
                  “{currentReview.comment}”
                </p>
                <footer className="text-xs text-[#542F20] tabular-nums">
                  {currentReview.author} · {currentReview.city} · {currentReview.rating}/5
                </footer>
              </blockquote>
            )}
          </div>

          <div className="md:col-span-6 lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-[#261710]/12 pt-8 lg:pt-0 lg:pl-10 text-xs sm:text-sm">
            <h3 className="font-display text-2xl text-[#261710]">Inside & Storage</h3>
            <dl className="divide-y divide-[#261710]/10 border-y border-[#261710]/10">
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-medium text-[#261710]">Ingredients</dt>
                <dd className="text-right text-[#542F20]">{product.ingredients.join(" · ")}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-medium text-[#261710]">Refrigeration</dt>
                <dd className="text-right text-[#542F20]">Keep chilled at 2–6°C</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="font-medium text-[#261710]">Notes</dt>
                <dd className="text-right text-[#542F20]">{product.nutritionNote}</dd>
              </div>
            </dl>

            {isHazelnut && (
              <div className="flex items-start gap-2.5 p-3 bg-[#9C6441]/12 border border-[#9C6441]/30 text-xs text-[#261710]">
                <AlertCircle className="w-4 h-4 text-[#9C6441] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Contains natural hazelnut flavouring. Avoid if allergic to tree nuts.</span>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Questions (FAQ Accordion) + Contact lead-in before curved footer */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-3">
            <h3 className="font-display text-3xl font-normal text-[#261710]">
              Common questions
            </h3>
            <p className="text-xs sm:text-sm text-[#542F20] leading-relaxed">
              Storage window, caffeine per bottle, allergens, or chilled delivery timelines.
            </p>
            <button
              type="button"
              onClick={() => onOpenChat()}
              className="inline-flex items-center gap-1.5 pt-2 text-xs sm:text-sm font-medium text-[#2B3B27] hover:text-[#261710] film-link"
            >
              <span>Still have a question? Contact Brew Buddy</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#261710]/14 border-y border-[#261710]/14">
            {product.faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 text-sm font-medium text-[#261710] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
                  >
                    <span>{item.q}</span>
                    <Plus
                      className={`w-4 h-4 shrink-0 text-[#542F20] transition-transform duration-300 ${
                        isOpen ? "rotate-45" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div className="faq-panel" data-open={isOpen}>
                    <div className="faq-panel-inner">
                      <p className="pb-4 text-xs sm:text-sm text-[#542F20] leading-relaxed pr-6">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
