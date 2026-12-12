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
}

/** Sunlit bottle + forest-green 6-pack carton reveal with two-variant switcher. */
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
  const unitMrp = aePrice ? aePrice.mrp : (product?.mrpInr ?? 650);
  const symbol = aePrice ? aePrice.symbol : "₹";

  const promoCheck =
    region === "IN" && product
      ? computeOfferCheckout(unitPrice, 1, offer, effectiveDate)
      : null;

  return (
    <section
      id="discovery"
      aria-labelledby="discovery-heading"
      className="bg-[#F3EBDD] border-b border-[#261710]/12 py-16 sm:py-24"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Variant Toggle + Editorial Packaging Copy + Price + Add to Cart pill */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] text-[#542F20]">
              <span>{product?.shortTabLabel ?? landing.discoveryHeadline}</span>
              <span className="w-8 h-px bg-[#9C6441]" aria-hidden="true" />
            </span>

            <div className="inline-flex rounded-full border border-[#261710]/20 p-0.5 text-[11px]">
              {(["IN", "AE"] as RegionCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={region === code}
                  onClick={() => onRegionChange(code)}
                  className={`rounded-full px-2.5 py-0.5 transition-colors duration-200 ${
                    region === code
                      ? "bg-[#261710] text-[#F3EBDD]"
                      : "text-[#542F20] hover:text-[#261710]"
                  }`}
                >
                  {code === "IN" ? "India · ₹" : "Dubai · AED"}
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

          {/* Clean two-variant selector */}
          <div role="tablist" aria-label="Choose your brew variant" className="inline-flex border-b border-[#261710]/15 gap-6">
            {options.map((opt) => {
              const active = opt.id === selectedId;
              return (
                <button
                  key={opt.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onSelect(opt.id)}
                  className={`relative pb-2.5 text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441] ${
                    active ? "text-[#261710]" : "text-[#542F20]/60 hover:text-[#261710]"
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9C6441]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {product && (
            <div className="space-y-5">
              <p className="text-sm sm:text-base text-[#542F20] leading-relaxed max-w-[38ch] min-h-[48px]">
                {product.tagline}
              </p>

              <div className="flex flex-wrap items-baseline gap-3 text-sm sm:text-base text-[#261710] tabular-nums">
                <span>{product.packSize}</span>
                <span className="text-[#542F20]/35">|</span>
                <span className="text-2xl font-medium">
                  {symbol}
                  {unitPrice}
                </span>
                {unitMrp > unitPrice && (
                  <span className="text-xs line-through text-[#542F20]/60">
                    MRP {symbol}
                    {unitMrp}
                  </span>
                )}
                {promoCheck?.promoApplied && (
                  <span className="text-xs font-medium text-[#2B3B27] bg-[#D7C1A5]/45 px-2.5 py-0.5 rounded-full">
                    {promoCheck.appliedCode}: {symbol}
                    {promoCheck.finalTotal} in cart
                  </span>
                )}
              </div>

              {aePrice && <p className="text-xs text-[#542F20]">{aePrice.deliveryNote}</p>}

              <div className="pt-1 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onAddPack(product)}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261710]"
                >
                  <span>Add to Cart</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-xs text-[#542F20]/80 tabular-nums">
                  ~{product.caffeinePerBottleMg} mg caffeine · 0 g sugar
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Studio Six-Pack Box & Bottle Photograph */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden bg-[#D7C1A5]/30 aspect-[4/3]">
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
