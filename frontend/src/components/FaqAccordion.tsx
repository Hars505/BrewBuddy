import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ProductFaq } from "../types/storefront";

interface FaqAccordionProps {
  faqs: ProductFaq[];
}

export function FaqAccordion({ faqs }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-heading" className="py-5 border-t border-[#E5D9CA]">
      <h2 id="faq-heading" className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1410] mb-3.5">
        Quick Answers
      </h2>
      <div className="space-y-2">
        {faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="rounded-xl bg-white border border-[#E5D9CA] overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3 text-sm font-semibold text-[#1C1410] hover:bg-[#FAF6F0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C86D3B]"
              >
                <span className="min-w-0 break-words">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#5C4D43] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-3.5 text-xs leading-relaxed text-[#453830] border-t border-[#F0E7DB] pt-2.5">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
