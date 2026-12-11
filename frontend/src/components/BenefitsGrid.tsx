import { Sparkles } from "lucide-react";
import type { ProductBenefit } from "../types/storefront";

interface BenefitsGridProps {
  benefits: ProductBenefit[];
}

export function BenefitsGrid({ benefits }: BenefitsGridProps) {
  return (
    <section aria-labelledby="benefits-heading" className="py-5 border-t border-[#E5D9CA]">
      <h2 id="benefits-heading" className="font-display text-xl font-bold tracking-[-0.02em] text-[#1C1410] mb-3.5">
        Why It Drinks Cleaner
      </h2>
      <ul className="space-y-3">
        {benefits.map((item) => (
          <li
            key={item.title}
            className="rounded-xl bg-white border border-[#E5D9CA] p-4 flex items-start gap-3"
          >
            <Sparkles className="w-4 h-4 shrink-0 text-[#C86D3B] mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#1C1410]">{item.title}</h3>
              <p className="text-xs leading-relaxed text-[#5C4D43] mt-0.5">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
