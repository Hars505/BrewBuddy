import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { CartItem, OfferConfig, RegionCode } from "../types/storefront";
import { DRAWER_TRANSITION } from "../utils/motion";
import { computeOfferCheckout } from "../utils/offerDate";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  offer,
  effectiveDate,
  region,
}: CartDrawerProps) {
  const [checkedOut, setCheckedOut] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const symbol = region === "AE" ? "AED " : "₹";
  const rawSubtotal = items.reduce((sum, item) => {
    const ae = region === "AE" ? item.product.regionalPricing?.AE : undefined;
    const unit = ae ? ae.price : item.product.priceInr;
    return sum + unit * item.quantity;
  }, 0);

  const checkout =
    region === "IN"
      ? computeOfferCheckout(rawSubtotal, 1, offer, effectiveDate)
      : { subtotal: rawSubtotal, discountInr: 0, finalTotal: rawSubtotal, promoApplied: false, appliedCode: null };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={DRAWER_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 bg-[#1F1915]/25"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={DRAWER_TRANSITION}
            className="relative z-10 w-full max-w-[380px] h-full bg-[#F5EFE6] border-l border-[#E2D7C8] flex flex-col"
          >
            <header className="px-5 py-4 border-b border-[#E2D7C8] flex items-center justify-between">
              <h2 id="cart-title" className="font-display text-lg font-medium text-[#1F1915]">
                Your pack
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping cart"
                className="p-2 -mr-2 text-[#4A4039] hover:text-[#1F1915] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#464E39]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#E2D7C8]">
              {items.length === 0 ? (
                <p className="py-12 text-sm text-[#6D6259] text-center">
                  Your cart is empty. Select a 6-pack to begin.
                </p>
              ) : (
                items.map(({ product, quantity }) => {
                  const ae = region === "AE" ? product.regionalPricing?.AE : undefined;
                  const unit = ae ? ae.price : product.priceInr;
                  return (
                    <div key={product.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1F1915]">{product.name}</p>
                        <p className="text-xs text-[#6D6259] mt-0.5">{product.packSize}</p>
                        <div className="mt-3 inline-flex items-center border border-[#D9CEBF] bg-[#FAF6F0]">
                          <button
                            type="button"
                            aria-label={`Decrease ${product.name} quantity`}
                            onClick={() => onUpdateQty(product.id, -1)}
                            className="w-8 h-8 flex items-center justify-center text-[#1F1915] hover:bg-[#EDE4D6] transition-colors duration-200"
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
                            className="w-8 h-8 flex items-center justify-center text-[#1F1915] hover:bg-[#EDE4D6] transition-colors duration-200"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-2">
                        <p className="text-sm font-medium text-[#1F1915] tabular-nums">
                          {symbol}
                          {unit * quantity}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#6D6259] hover:text-[#1F1915] transition-colors duration-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <footer className="p-5 border-t border-[#E2D7C8] bg-[#FAF6F0] space-y-3">
                <div className="space-y-1 text-xs text-[#6D6259] tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>
                      {symbol}
                      {checkout.subtotal}
                    </span>
                  </div>
                  {checkout.promoApplied && checkout.appliedCode && (
                    <div className="flex justify-between text-[#464E39] font-medium">
                      <span>Promo ({checkout.appliedCode})</span>
                      <span>
                        −{symbol}
                        {checkout.discountInr}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-semibold text-[#1F1915] pt-1.5 border-t border-[#E2D7C8]">
                    <span>Total</span>
                    <span>
                      {symbol}
                      {checkout.finalTotal}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCheckedOut(true);
                    window.setTimeout(() => setCheckedOut(false), 2000);
                  }}
                  className="w-full min-h-[44px] bg-[#464E39] hover:bg-[#383F2D] text-[#FAF6F0] text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1915]"
                >
                  {checkedOut ? "Order summary ready" : `Continue · ${symbol}${checkout.finalTotal}`}
                </button>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
