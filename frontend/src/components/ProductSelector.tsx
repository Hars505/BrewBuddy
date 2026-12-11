import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";
import { computeOfferCheckout } from "../utils/offerDate";

interface ProductOption {
  id: string;
  label: string;
}

interface ProductSelectorProps {
  headline: string;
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

export function ProductSelector({
  headline,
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
  const prefersReduced = useReducedMotion();
  const aePricing = region === "AE" ? product?.regionalPricing?.AE : undefined;
  const unitPrice = aePricing ? aePricing.price : (product?.priceInr ?? 590);
  const unitMrp = aePricing ? aePricing.mrp : (product?.mrpInr ?? 650);
  const symbol = aePricing ? aePricing.symbol : "₹";

  const promoCheck =
    region === "IN" && product
      ? computeOfferCheckout(unitPrice, 1, offer, effectiveDate)
      : null;

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="border-b border-[#261E18]/12 py-16 sm:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        {/* Left: Title + Tabbed Selector + Rotating Editorial Seal */}
        <div className="md:col-span-4 space-y-6">
          <h2
            id="menu-heading"
            className="font-display text-[34px] sm:text-[42px] leading-[1.08] tracking-[-0.02em] font-normal text-[#261E18]"
          >
            {headline}
          </h2>

          <div
            role="tablist"
            aria-label="Cold brew variants"
            className="flex flex-col items-start gap-3 border-t border-[#261E18]/12 pt-4"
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
                  className={`relative pb-1.5 text-xs sm:text-sm tracking-[0.06em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#40513D] ${
                    active ? "text-[#261E18] font-medium" : "text-[#75695D] hover:text-[#261E18]"
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#40513D]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2">
              {(["IN", "AE"] as RegionCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={region === code}
                  onClick={() => onRegionChange(code)}
                  className={`px-2.5 py-1 text-[11px] border transition-colors duration-200 ${
                    region === code
                      ? "bg-[#40513D] border-[#40513D] text-[#F3EEE5]"
                      : "border-[#261E18]/20 text-[#75695D] hover:text-[#261E18]"
                  }`}
                >
                  {code === "IN" ? "India · ₹" : "Dubai · AED"}
                </button>
              ))}
            </div>

            {/* KVART-inspired rotating circular stamp */}
            <svg
              viewBox="0 0 120 120"
              className="hidden md:block w-20 h-20 text-[#75695D] editorial-stamp shrink-0"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="stamp-circle"
                  d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                />
              </defs>
              <text fill="currentColor" fontSize="9.2" letterSpacing="2.4">
                <textPath href="#stamp-circle">
                  CHIKMAGALUR • 16H COLD STEEP •
                </textPath>
              </text>
              <circle cx="60" cy="60" r="3.5" fill="#B66D42" />
            </svg>
          </div>
        </div>

        {/* Center: 300ms crossfading bottle photo in fixed aspect frame */}
        <div className="md:col-span-4">
          <div className="overflow-hidden bg-[#EAE2D4] aspect-[560/680] max-w-[320px] mx-auto">
            <AnimatePresence mode="wait">
              {product?.imageUrl && (
                <motion.img
                  key={product.id}
                  src={product.imageUrl}
                  alt={`${product.name} ${product.packSize}`}
                  width={560}
                  height={680}
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={CROSSFADE_TRANSITION}
                  className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.02]"
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Variant Details & Immediate Price Update */}
        <div className="md:col-span-4 min-h-[240px] flex flex-col justify-center space-y-4">
          {product && (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={product.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                  transition={CROSSFADE_TRANSITION}
                  className="space-y-2"
                >
                  <h3 className="font-display text-3xl font-normal text-[#261E18]">
                    {product.name.replace(/^Daily Brew\s+/, "")}
                  </h3>
                  <p className="text-xs text-[#75695D] tabular-nums">
                    {product.packSize} · Approx. {product.caffeinePerBottleMg} mg caffeine · 0 g added sugar
                  </p>
                  <p className="text-sm text-[#4B4037] leading-relaxed min-h-[48px] pt-1">
                    {product.tagline}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-medium text-[#261E18]">
                  {symbol}
                  {unitPrice}
                </span>
                {unitMrp > unitPrice && (
                  <span className="text-xs line-through text-[#75695D]">
                    MRP {symbol}
                    {unitMrp}
                  </span>
                )}
                {promoCheck?.promoApplied && (
                  <span className="text-xs text-[#40513D] font-medium">
                    {promoCheck.appliedCode}: {symbol}
                    {promoCheck.finalTotal} in cart
                  </span>
                )}
              </div>

              {aePricing && (
                <p className="text-xs text-[#75695D]">{aePricing.deliveryNote}</p>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onAddPack(product)}
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#40513D] hover:bg-[#334130] text-[#F3EEE5] text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261E18]"
                >
                  Add 6-pack
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
