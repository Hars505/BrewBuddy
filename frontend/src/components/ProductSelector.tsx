import { ArrowRight } from "lucide-react";
import type { LandingData, OfferConfig, ProductData, RegionCode } from "../types/storefront";
import { computeOfferCheckout } from "../utils/offerDate";

interface ProductOption {
  id: string;
  label: string;
}

interface ProductSelectorProps {
  landing: LandingData;
  options: ProductOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  product: ProductData | null;
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
  onRegionChange: (next: RegionCode) => void;
  onAddPack: (product: ProductData) => void;
  onOpenChat?: (initialQuestion?: string) => void;
}

/** Quiet, spacious packaging reveal matching the editorial composition. */
export function ProductSelector({
  landing,
  options,
  selectedId,
  onSelect,
  product,
  offer,
  effectiveDate,
  region,
  onRegionChange,
  onAddPack,
}: ProductSelectorProps) {
  const aePrice = region === "AE" ? product?.regionalPricing?.AE : undefined;
  const unitPrice = aePrice ? aePrice.price : (product?.priceInr ?? 590);
  const symbol = aePrice ? aePrice.symbol : "₹";

  const promoCheck =
    region === "IN" && product
      ? computeOfferCheckout(unitPrice, 1, offer, effectiveDate)
      : null;

  return (
    <section
      id="discovery"
      aria-labelledby="discovery-heading"
      className="scroll-mt-28 bg-[#F3EBDD] border-b border-[#261710]/10 py-16 sm:py-24"
    >
      <div className="max-w-[1360px] 2xl:max-w-[1500px] mx-auto px-5 sm:px-8 md:px-10 xl:px-14 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="md:col-span-6 lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div role="tablist" aria-label="Choose brew variant" className="inline-flex gap-6 border-b border-[#261710]/12">
              {options.map((opt) => {
                const active = opt.id === selectedId;
                return (
                  <button
                    key={opt.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => onSelect(opt.id)}
                    className={`relative pb-2 text-xs uppercase tracking-[0.12em] transition-colors ${
                      active ? "text-[#261710] font-medium" : "text-[#542F20]/55 hover:text-[#261710]"
                    }`}
                  >
                    {opt.label.replace(" Cold Brew", "")}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#9C6441]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex gap-2 text-[11px] text-[#542F20]/70">
              {(["IN", "AE"] as RegionCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={region === code}
                  onClick={() => onRegionChange(code)}
                  className={`px-2 py-0.5 rounded-full transition-colors ${
                    region === code
                      ? "bg-[#261710] text-[#F3EBDD]"
                      : "hover:text-[#261710]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <h2
            id="discovery-heading"
            className="font-display text-[44px] sm:text-[58px] leading-[1.03] tracking-[-0.02em] font-normal text-[#261710]"
          >
            {landing.packagingHeadlineLead}{" "}
            <em className="italic font-normal text-[#9C6441]">{landing.packagingHeadlineAccent}</em>{" "}
            {landing.packagingHeadlineTail}
          </h2>

          {product && (
            <div className="space-y-6">
              <p className="text-sm text-[#542F20] leading-relaxed max-w-[34ch]">
                {product.tagline}
              </p>

              <div className="flex items-baseline gap-3 text-sm text-[#261710] tabular-nums">
                <span>{product.packSize}</span>
                <span className="text-[#542F20]/35">|</span>
                <span className="text-2xl font-medium">
                  {symbol}
                  {unitPrice}
                </span>
                {promoCheck?.promoApplied && (
                  <span className="text-xs text-[#2B3B27]">
                    ({promoCheck.appliedCode}: {symbol}
                    {promoCheck.finalTotal})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onAddPack(product)}
                className="inline-flex items-center gap-2 rounded-full px-7 py-3 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261710]"
              >
                <span>Add to Cart</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-6 lg:col-span-7">
          <div className="overflow-hidden bg-[#D7C1A5]/30 aspect-[4/3]">
            {product?.imageUrl && (
              <img
                key={product.id}
                src={product.imageUrl}
                srcSet={`${product.imageUrl.replace(".webp", "-760.webp")} 760w, ${product.imageUrl} 1280w`}
                sizes="(max-width: 1024px) 100vw, 58vw"
                alt={`${product.name} bottle and six-pack carton on sunlit travertine`}
                loading="lazy"
                className="w-full h-full object-cover transition-opacity duration-300"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
