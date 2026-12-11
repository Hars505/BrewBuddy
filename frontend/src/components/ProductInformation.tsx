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

  const specRows: [string, string][] = [
    ["Ingredients", product.ingredients.join(" · ")],
    ["Caffeine", `Approx. ${product.caffeinePerBottleMg} mg per bottle`],
    ["Added sugar", "0 g"],
    ["Storage", "Keep chilled at 2–6°C"],
  ];
  if (isHazelnut) {
    specRows.push(["Allergen", "Contains natural hazelnut flavouring. Avoid if allergic to tree nuts."]);
  }

  return (
    <section id="ingredients" className="border-b border-[#261E18]/12 py-16 sm:py-24">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Left: KVART-style wipe-fill spec rows */}
        <div className="md:col-span-5 space-y-5">
          <h2 className="font-display text-3xl font-normal text-[#261E18]">
            Inside every bottle
          </h2>

          <ul className="divide-y divide-[#261E18]/12 border-y border-[#261E18]/12">
            {specRows.map(([label, detail]) => (
              <li key={label} className="kvart-row py-3.5 px-1 flex items-baseline justify-between gap-4 text-xs sm:text-sm">
                <span className="kvart-row-left font-medium shrink-0">{label}</span>
                <span className="kvart-row-right text-right text-[#75695D] min-w-0 break-words">
                  {detail}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Accessible FAQ Accordion with wipe-fill hover */}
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
                    className="kvart-row w-full py-4 px-1 text-left flex items-center justify-between gap-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#40513D]"
                  >
                    <span className="kvart-row-left">{item.q}</span>
                    <ChevronDown
                      className={`kvart-row-right w-4 h-4 shrink-0 text-[#75695D] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
                      className="pb-4 px-1 text-xs sm:text-sm text-[#75695D] leading-relaxed"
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
