import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import type { StoredCartEntry } from "../utils/cartStorage";
import { DRAWER_TRANSITION } from "../utils/motion";
import { computeOfferCheckout } from "../utils/offerDate";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  entries: StoredCartEntry[];
  productsById: Record<string, ProductData>;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
}

export function CartDrawer({
  open,
  onClose,
  entries,
  productsById,
  onUpdateQty,
  onRemove,
  offer,
  effectiveDate,
  region,
}: CartDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const resolved = entries
    .map((entry) => {
      const product = productsById[entry.productId];
      return product ? { product, quantity: entry.quantity } : null;
    })
    .filter((item): item is { product: ProductData; quantity: number } => item !== null);

  const symbol = region === "AE" ? "AED " : "₹";
  const rawSubtotal = resolved.reduce((sum, item) => {
    const ae = region === "AE" ? item.product.regionalPricing?.AE : undefined;
    const unit = ae ? ae.price : item.product.priceInr;
    return sum + unit * item.quantity;
  }, 0);

  const checkout =
    region === "IN"
      ? computeOfferCheckout(rawSubtotal, 1, offer, effectiveDate)
      : {
          subtotal: rawSubtotal,
          discountInr: 0,
          finalTotal: rawSubtotal,
          promoApplied: false,
          appliedCode: null,
        };

  const summaryLines = resolved.map(({ product, quantity }) => {
    const ae = region === "AE" ? product.regionalPricing?.AE : undefined;
    const unit = ae ? ae.price : product.priceInr;
    return `${quantity}x ${product.name} (${product.packSize}) — ${symbol}${unit * quantity}`;
  });
  const orderSummaryText = [
    "Daily Brew Order Inquiry",
    ...summaryLines,
    `Total: ${symbol}${checkout.finalTotal}${checkout.promoApplied && checkout.appliedCode ? ` (${checkout.appliedCode} applied)` : ""}`,
  ].join("\n");

  const mailtoHref = `mailto:${region === "AE" ? "dubai@dailybrew.ae" : "support@dailybrew.in"}?subject=${encodeURIComponent("Daily Brew Order Request")}&body=${encodeURIComponent(orderSummaryText)}`;

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(orderSummaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in headless/non-HTTPS contexts
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={DRAWER_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 bg-[#261E18]/28"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={DRAWER_TRANSITION}
            className="relative z-10 w-full max-w-[380px] h-full bg-[#F3EEE5] border-l border-[#261E18]/15 flex flex-col"
          >
            <header className="px-5 py-4 border-b border-[#261E18]/12 flex items-center justify-between">
              <h2 id="cart-title" className="font-display text-xl font-normal text-[#261E18]">
                Your pack
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping cart"
                className="p-2 -mr-2 text-[#75695D] hover:text-[#261E18] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#261E18]/12">
              {resolved.length === 0 ? (
                <p className="py-12 text-sm text-[#75695D] text-center">
                  Your cart is empty. Select a 6-pack to add.
                </p>
              ) : (
                resolved.map(({ product, quantity }) => {
                  const ae = region === "AE" ? product.regionalPricing?.AE : undefined;
                  const unit = ae ? ae.price : product.priceInr;
                  return (
                    <div key={product.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#261E18]">{product.name}</p>
                        <p className="text-xs text-[#75695D] mt-0.5">{product.packSize}</p>
                        <div className="mt-3 inline-flex items-center border border-[#261E18]/20 bg-[#F8F5EE]">
                          <button
                            type="button"
                            aria-label={`Decrease ${product.name} quantity`}
                            onClick={() => onUpdateQty(product.id, -1)}
                            className="w-8 h-8 flex items-center justify-center text-[#261E18] hover:bg-[#EAE2D4] transition-colors duration-200"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase ${product.name} quantity`}
                            onClick={() => onUpdateQty(product.id, 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#261E18] hover:bg-[#EAE2D4] transition-colors duration-200"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-2">
                        <p className="text-sm font-medium text-[#261E18] tabular-nums">
                          {symbol}
                          {unit * quantity}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#75695D] hover:text-[#261E18] transition-colors duration-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {resolved.length > 0 && (
              <footer className="p-5 border-t border-[#261E18]/12 bg-[#F8F5EE] space-y-3">
                <div className="space-y-1 text-xs text-[#75695D] tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>
                      {symbol}
                      {checkout.subtotal}
                    </span>
                  </div>
                  {checkout.promoApplied && checkout.appliedCode && (
                    <div className="flex justify-between text-[#40513D] font-medium">
                      <span>Promo ({checkout.appliedCode})</span>
                      <span>
                        −{symbol}
                        {checkout.discountInr}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-medium text-[#261E18] pt-2 border-t border-[#261E18]/12">
                    <span>Total</span>
                    <span>
                      {symbol}
                      {checkout.finalTotal}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <a
                    href={mailtoHref}
                    className="flex-1 min-h-[44px] px-4 bg-[#40513D] hover:bg-[#334130] text-[#F3EEE5] text-xs sm:text-sm font-medium flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261E18]"
                  >
                    Email Order Request
                  </a>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    aria-label="Copy order summary"
                    className="min-w-[44px] min-h-[44px] px-3 border border-[#261E18]/20 text-[#261E18] hover:bg-[#EAE2D4] flex items-center justify-center transition-colors duration-200"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
