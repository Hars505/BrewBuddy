import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { OfferConfig, ProductData, RegionCode } from "../types/storefront";
import type { StoredCartEntry } from "../utils/cartStorage";
import { computeOfferCheckout } from "../utils/offerDate";
import { useDrawerKeyClose } from "../utils/useDrawerKeyClose";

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
  const [handoffNotice, setHandoffNotice] = useState<string | null>(null);
  useDrawerKeyClose(open, onClose);

  if (!open) return null;

  const isDubai = region === "AE";
  const symbol = isDubai ? "AED " : "₹";

  let rawSubtotal = 0;
  const lineItems = entries
    .map((entry) => {
      const product = productsById[entry.productId];
      if (!product) return null;
      const aePricing = product.regionalPricing?.AE;
      const unitPrice = isDubai && aePricing ? aePricing.price : product.priceInr;
      const lineTotal = unitPrice * entry.quantity;
      rawSubtotal += lineTotal;
      return { product, quantity: entry.quantity, unitPrice, lineTotal };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const checkout = isDubai
    ? { subtotal: rawSubtotal, discountInr: 0, finalTotal: rawSubtotal, promoApplied: false, appliedCode: null }
    : computeOfferCheckout(rawSubtotal, 1, offer, effectiveDate);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#261710]/45 backdrop-blur-[1px]"
      />

      <aside className="relative z-10 w-full max-w-[400px] h-full bg-[#F3EBDD] border-l border-[#261710]/15 flex flex-col justify-between shadow-2xl">
        <div className="px-5 py-4 border-b border-[#261710]/12 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-[#261710]">
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-display text-2xl font-normal">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#542F20] hover:text-[#261710] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {lineItems.length === 0 ? (
            <div className="py-16 text-center space-y-3 text-[#542F20]">
              <p className="font-display text-2xl text-[#261710]">Your bag is empty</p>
              <p className="text-xs max-w-[26ch] mx-auto">
                Choose Classic or Hazelnut 6-packs chilled and ready for dispatch.
              </p>
            </div>
          ) : (
            lineItems.map(({ product, quantity, unitPrice, lineTotal }) => (
              <div
                key={product.id}
                className="flex gap-4 pb-4 border-b border-[#261710]/10 items-center"
              >
                {product.imageUrl && (
                  <img
                    src={product.imageUrl.replace(".webp", "-760.webp")}
                    alt={product.name}
                    className="w-16 h-16 object-cover bg-[#D7C1A5]/35 shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="font-display text-lg leading-tight text-[#261710] truncate">
                    {product.name.replace(/^Daily Brew\s+/, "")}
                  </p>
                  <p className="text-[11px] text-[#542F20] tabular-nums">
                    {product.packSize} · {symbol}
                    {unitPrice} each
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <div className="inline-flex items-center border border-[#261710]/20">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${product.name}`}
                        onClick={() => onUpdateQty(product.id, -1)}
                        className="w-7 h-7 flex items-center justify-center text-[#261710] hover:bg-[#D7C1A5]/40"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${product.name}`}
                        onClick={() => onUpdateQty(product.id, 1)}
                        className="w-7 h-7 flex items-center justify-center text-[#261710] hover:bg-[#D7C1A5]/40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${product.name} from bag`}
                      onClick={() => onRemove(product.id)}
                      className="p-1.5 text-[#542F20]/70 hover:text-[#261710]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#261710] tabular-nums">
                  {symbol}
                  {lineTotal}
                </p>
              </div>
            ))
          )}
        </div>

        {lineItems.length > 0 && (
          <div className="px-5 py-4 border-t border-[#261710]/12 bg-[#D7C1A5]/25 space-y-3">
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-[#542F20]">
                <span>Subtotal</span>
                <span>
                  {symbol}
                  {checkout.subtotal}
                </span>
              </div>
              {checkout.promoApplied && (
                <div className="flex justify-between text-[#2B3B27] font-medium">
                  <span>Offer ({checkout.appliedCode})</span>
                  <span>
                    −{symbol}
                    {checkout.discountInr}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-medium text-[#261710] pt-1">
                <span>Estimated total</span>
                <span>
                  {symbol}
                  {checkout.finalTotal}
                </span>
              </div>
            </div>

            {handoffNotice && (
              <p className="text-[11px] leading-relaxed p-2.5 bg-[#F3EBDD] border border-[#261710]/15 text-[#542F20]">
                {handoffNotice}
              </p>
            )}

            <button
              type="button"
              onClick={() =>
                setHandoffNotice(
                  "Online payment checkout is not enabled in this demo store. Orders are confirmed via care@dailybrew.in or Brew Buddy support.",
                )
              }
              className="w-full rounded-full py-3 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-xs sm:text-sm font-medium transition-colors"
            >
              Proceed to Checkout · {symbol}
              {checkout.finalTotal}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
