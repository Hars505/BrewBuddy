import { Check, Star } from "lucide-react";
import { useState } from "react";
import type { ProductData } from "../types/storefront";
import { ProductBottleSvg } from "./ProductBottleSvg";

interface ProductHeroProps {
  product: ProductData;
}

export function ProductHero({ product }: ProductHeroProps) {
  const [added, setAdded] = useState(false);
  const discountPct =
    product.mrpInr > product.priceInr
      ? Math.round(((product.mrpInr - product.priceInr) / product.mrpInr) * 100)
      : 0;

  function handleAddToPack() {
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <section aria-labelledby="product-title" className="pt-5 pb-6">
      <div className="rounded-2xl bg-[#F3ECE2] border border-[#E5D9CA] p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C4D43]">
          <span className="font-medium truncate">{product.brandLabel}</span>
          <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-[#1C1410] tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#C86D3B] text-[#C86D3B]" aria-hidden="true" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <div className="my-4">
          <ProductBottleSvg
            theme={product.visualTheme}
            imageUrl={product.imageUrl}
            alt={`${product.name} ${product.packSize}`}
          />
        </div>

        <div className="space-y-2.5">
          <div className="inline-flex items-center rounded-full bg-[#FAF6F0] border border-[#E5D9CA] px-2.5 py-1 text-[11px] font-semibold text-[#8A421D]">
            {product.badge}
          </div>

          <h1
            id="product-title"
            className="font-display text-[26px] leading-[1.15] tracking-[-0.025em] font-bold text-[#1C1410] text-balance"
          >
            {product.name}
          </h1>

          <p className="text-xs font-semibold text-[#5C4D43]">
            {product.packSize} · ~{product.caffeinePerBottleMg} mg caffeine/bottle
          </p>

          <p className="text-sm leading-relaxed text-[#453830]">
            {product.tagline}
          </p>

          <div className="pt-2 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-2xl font-bold text-[#1C1410]">
              ₹{product.priceInr}
            </span>
            {product.mrpInr > product.priceInr && (
              <>
                <span className="text-sm line-through text-[#6E5E53]">
                  MRP ₹{product.mrpInr}
                </span>
                <span className="text-xs font-semibold text-[#8A421D] bg-[#EED9CA] px-2 py-0.5 rounded-full">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          <div className="pt-3">
            <button
              type="button"
              onClick={handleAddToPack}
              className="w-full min-h-[46px] rounded-xl bg-[#1C1410] hover:bg-[#32241D] text-[#FAF6F0] text-sm font-semibold px-4 flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B]"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Added 6-Pack
                </>
              ) : (
                `Add 6-Pack — ₹${product.priceInr}`
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
