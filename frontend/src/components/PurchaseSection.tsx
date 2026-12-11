import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import { computeOfferCheckout } from "../utils/offerDate";

interface PurchaseSectionProps {
  headline: string;
  product: ProductData | null;
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
  onAddToCart: (product: ProductData, quantity: number) => void;
}

export function PurchaseSection({
  headline,
  product,
  offer,
  effectiveDate,
  region,
  onAddToCart,
}: PurchaseSectionProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const aePricing = region === "AE" ? product.regionalPricing?.AE : undefined;
  const unitPrice = aePricing ? aePricing.price : product.priceInr;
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

  return (
    <section
      id="purchase"
      aria-labelledby="purchase-heading"
      className="bg-[#261E18] text-[#F3EEE5] py-16 sm:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 space-y-3">
          <h2
            id="purchase-heading"
            className="font-display text-[38px] sm:text-[50px] leading-[1.06] font-normal text-[#F3EEE5]"
          >
            {headline}
          </h2>
          <p className="text-sm text-[#C9BEB2]">
            {product.name} · {product.packSize}
          </p>
        </div>

        <div className="md:col-span-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-t sm:border-t-0 sm:border-l border-[#F3EEE5]/15 pt-6 sm:pt-0 sm:pl-10">
          <div className="space-y-2">
            <p className="text-xs text-[#C9BEB2]">Six-pack quantity</p>
            <div className="inline-flex items-center border border-[#F3EEE5]/25">
              <button
                type="button"
                aria-label="Decrease six-pack quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-10 h-10 flex items-center justify-center text-[#F3EEE5] hover:bg-[#F3EEE5]/10 disabled:opacity-40 transition-colors duration-200"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase six-pack quantity"
                onClick={() => setQuantity((q) => Math.min(6, q + 1))}
                disabled={quantity >= 6}
                className="w-10 h-10 flex items-center justify-center text-[#F3EEE5] hover:bg-[#F3EEE5]/10 disabled:opacity-40 transition-colors duration-200"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="font-display text-3xl text-[#F3EEE5]">
                {symbol}
                {checkout.finalTotal}
              </span>
              {checkout.promoApplied && (
                <span className="text-xs text-[#B66D42]">
                  {checkout.appliedCode} (−{symbol}
                  {checkout.discountInr})
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onAddToCart(product, quantity)}
              className="w-full sm:w-auto min-h-[46px] px-7 py-3 bg-[#40513D] hover:bg-[#4D6149] text-[#F3EEE5] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3EEE5]"
            >
              Add to cart
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
