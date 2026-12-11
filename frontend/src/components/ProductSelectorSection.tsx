import { AnimatePresence, motion } from "framer-motion";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";
import { computeOfferCheckout } from "../utils/offerDate";

interface ProductOption {
  id: string;
  label: string;
}

interface ProductSelectorSectionProps {
  title: string;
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

export function ProductSelectorSection({
  title,
  options,
  selectedId,
  onSelect,
  product,
  offer,
  effectiveDate,
  region,
  onRegionChange,
  onAddPack,
}: ProductSelectorSectionProps) {
  const aePricing = region === "AE" ? product?.regionalPricing?.AE : undefined;
  const unitPrice = aePricing ? aePricing.price : (product?.priceInr ?? 540);
  const symbol = aePricing ? aePricing.symbol : "₹";

  const promoCheck =
    region === "IN" && product
      ? computeOfferCheckout(unitPrice, 1, offer, effectiveDate)
      : null;

  return (
    <section
      id="coffee"
      aria-labelledby="selector-heading"
      className="border-b border-[#E2D7C8] py-12 sm:py-16"
    >
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* Left: Section Title + Variant Selector */}
        <div className="md:col-span-4 space-y-5">
          <h2
            id="selector-heading"
            className="font-display text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.02em] font-medium text-[#1F1915]"
          >
            {title}
          </h2>

          <div
            role="tablist"
            aria-label="Choose brew variant"
            className="flex items-center gap-6 border-b border-[#E2D7C8]"
          >
            {options.map((opt) => {
              const active = opt.id === selectedId;
              return (
                <button
                  key={opt.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onSelect(opt.id)}
                  className={`relative pb-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39] ${
                    active ? "font-semibold text-[#1F1915]" : "text-[#6D6259] hover:text-[#1F1915]"
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-px h-[2px] bg-[#C86D3B]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex sm:hidden items-center gap-2 pt-1">
            {(["IN", "AE"] as RegionCode[]).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={region === code}
                onClick={() => onRegionChange(code)}
                className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors duration-200 ${
                  region === code
                    ? "bg-[#1F1915] border-[#1F1915] text-[#FAF6F0]"
                    : "border-[#D9CEBF] text-[#6D6259]"
                }`}
              >
                {code === "IN" ? "IN ₹" : "AE AED"}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Fixed-aspect bottle photo crossfading smoothly */}
        <div className="md:col-span-4">
          <div className="overflow-hidden bg-[#EDE4D6] aspect-[560/680] max-w-[300px] mx-auto">
            <AnimatePresence mode="wait">
              {product?.imageUrl && (
                <motion.img
                  key={product.id}
                  src={product.imageUrl}
                  alt={`${product.name} ${product.packSize}`}
                  width={560}
                  height={680}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={CROSSFADE_TRANSITION}
                  className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02]"
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Immediate price + smooth variant copy (dimension-stable) */}
        <div className="md:col-span-4 min-h-[210px] flex flex-col justify-center space-y-3">
          {product && (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={CROSSFADE_TRANSITION}
                  className="space-y-1.5"
                >
                  <h3 className="font-display text-2xl sm:text-[26px] leading-tight font-medium text-[#1F1915]">
                    {product.name.replace(/^Daily Brew\s+/, "")}
                  </h3>
                  <p className="text-xs text-[#6D6259]">
                    {product.packSize} · ~{product.caffeinePerBottleMg} mg caffeine
                  </p>
                  <p className="text-xs sm:text-sm text-[#4A4039] leading-relaxed pt-1 min-h-[44px]">
                    {product.tagline}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-baseline gap-2.5 tabular-nums pt-1">
                <span className="text-2xl font-medium text-[#1F1915]">
                  {symbol}
                  {unitPrice}
                </span>
                {promoCheck?.promoApplied && (
                  <span className="text-xs text-[#464E39] font-medium">
                    {promoCheck.appliedCode}: {symbol}
                    {promoCheck.finalTotal} in cart
                  </span>
                )}
              </div>

              {aePricing && (
                <p className="text-[11px] text-[#6D6259]">{aePricing.deliveryNote}</p>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onAddPack(product)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-[#464E39] hover:bg-[#383F2D] text-[#FAF6F0] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1915]"
                >
                  <span>Add 6-pack</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
