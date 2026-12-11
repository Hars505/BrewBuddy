import { Check, Minus, Plus, Star, Tag } from "lucide-react";
import { useState } from "react";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import { computeOfferCheckout } from "../utils/offerDate";
import { ProductBottleSvg } from "./ProductBottleSvg";

interface ProductHeroProps {
  product: ProductData;
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
}

export function ProductHero({ product, offer, effectiveDate, region }: ProductHeroProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const aePricing = region === "AE" ? product.regionalPricing?.AE : undefined;
  const unitPrice = aePricing ? aePricing.price : product.priceInr;
  const unitMrp = aePricing ? aePricing.mrp : product.mrpInr;
  const symbol = aePricing ? aePricing.symbol : "₹";

  const checkout =
    region === "IN"
      ? computeOfferCheckout(unitPrice, quantity, offer, effectiveDate)
      : {
          subtotal: unitPrice * quantity,
          discountInr: 0,
          finalTotal: unitPrice * quantity,
          promoApplied: false,
          appliedCode: null,
        };

  const discountPct =
    unitMrp > unitPrice ? Math.round(((unitMrp - unitPrice) / unitMrp) * 100) : 0;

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

          <div className="pt-2 flex items-baseline gap-2.5 tabular-nums flex-wrap">
            <span className="text-2xl font-bold text-[#1C1410]">
              {symbol}{checkout.finalTotal}
            </span>
            {(checkout.promoApplied || unitMrp * quantity > unitPrice * quantity) && (
              <span className="text-sm line-through text-[#6E5E53]">
                {checkout.promoApplied
                  ? `${symbol}${checkout.subtotal}`
                  : `MRP ${symbol}${unitMrp * quantity}`}
              </span>
            )}
            {checkout.promoApplied && checkout.appliedCode ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F5132] bg-[#DCEFE2] px-2 py-0.5 rounded-full">
                <Tag className="w-3 h-3" aria-hidden="true" />
                {checkout.appliedCode} saved {symbol}{checkout.discountInr}
              </span>
            ) : (
              discountPct > 0 && (
                <span className="text-xs font-semibold text-[#8A421D] bg-[#EED9CA] px-2 py-0.5 rounded-full">
                  Save {discountPct}%
                </span>
              )
            )}
          </div>

          {aePricing && (
            <p className="text-[11px] text-[#5C4D43]">{aePricing.deliveryNote}</p>
          )}

          <div className="pt-3 flex items-center gap-2.5">
            <div
              className="inline-flex items-center rounded-xl bg-[#FAF6F0] border border-[#D8C8B6] h-[46px]"
              role="group"
              aria-label="Pack quantity"
            >
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-10 h-full flex items-center justify-center text-[#1C1410] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#C86D3B] rounded-l-xl"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="w-7 text-center text-sm font-bold tabular-nums text-[#1C1410]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(3, q + 1))}
                disabled={quantity >= 3}
                className="w-10 h-full flex items-center justify-center text-[#1C1410] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#C86D3B] rounded-r-xl"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToPack}
              className="flex-1 min-h-[46px] rounded-xl bg-[#1C1410] hover:bg-[#32241D] text-[#FAF6F0] text-sm font-semibold px-4 flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] tabular-nums"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Added {quantity} {quantity === 1 ? "Pack" : "Packs"}
                </>
              ) : (
                `Add ${quantity} ${quantity === 1 ? "Pack" : "Packs"} — ${symbol}${checkout.finalTotal}`
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
