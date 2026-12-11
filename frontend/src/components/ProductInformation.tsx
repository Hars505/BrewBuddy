import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ProductData } from "../types/storefront";
import { EDITORIAL_EASE } from "../utils/motion";

interface ProductInformationProps {
  product: ProductData;
}

export function ProductInformation({ product }: ProductInformationProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const isHazelnut = product.id.includes("hazelnut");

  return (
    <section id="ingredients" className="border-b border-[#261E18]/12 py-16 sm:py-24">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Left: Essential Product Facts */}
        <div className="md:col-span-5 space-y-5">
          <h2 className="font-display text-3xl font-normal text-[#261E18]">
            Inside every bottle
          </h2>

          <ul className="space-y-2 text-sm text-[#261E18] border-t border-[#261E18]/12 pt-4">
            {product.ingredients.map((ing) => (
              <li key={ing}>{ing}.</li>
            ))}
            <li>Approx. {product.caffeinePerBottleMg} mg caffeine per bottle.</li>
            <li>0 g added sugar.</li>
          </ul>

          <div className="border-t border-[#261E18]/12 pt-4 space-y-2 text-xs text-[#75695D] leading-relaxed">
            {isHazelnut && (
              <p className="text-[#261E18]">
                Contains natural hazelnut flavouring. Avoid if allergic to tree nuts.
              </p>
            )}
            <p>Keep chilled at 2–6°C.</p>
          </div>
        </div>

        {/* Right: Accessible FAQ Accordion */}
        <div id="faq" className="md:col-span-7 space-y-4">
          <h2 className="font-display text-3xl font-normal text-[#261E18]">
            Questions & storage
          </h2>

          <div className="divide-y divide-[#261E18]/12 border-y border-[#261E18]/12">
            {product.faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 text-sm font-medium text-[#261E18] hover:text-[#40513D] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#75695D] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                      className="pb-4 text-xs sm:text-sm text-[#75695D] leading-relaxed"
                    >
                      {item.a}
                    </motion.p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
