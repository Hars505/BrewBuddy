import { ArrowRight, Menu, ShoppingBag, Sparkles, X } from "lucide-react";
import { useState } from "react";
import type { OfferConfig, RegionCode } from "../types/storefront";
import { isOfferActive } from "../utils/offerDate";

interface PersistentNavigationProps {
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
  cartCount: number;
  onOpenCart: () => void;
  onOpenChat: (initialQuestion?: string) => void;
}

const NAV_LINKS = [
  { label: "The Brew", href: "#hero" },
  { label: "Archive", href: "#process" },
  { label: "Packaging", href: "#discovery" },
];

/** Fixed borderless archival navigation bar with clean spacing & AI discoverability. */
export function PersistentNavigation({
  offer,
  effectiveDate,
  region,
  cartCount,
  onOpenCart,
  onOpenChat,
}: PersistentNavigationProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const showOffer = region === "IN" && isOfferActive(offer, effectiveDate);

  return (
    <div className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-2 sm:pt-3 pointer-events-none">
      {showOffer && offer && (
        <div className="pointer-events-auto max-w-[1160px] mx-auto mb-1.5 rounded-full bg-[#261710] text-[#F3EBDD] text-[10px] sm:text-xs py-1 px-4 text-center tracking-wide">
          <span>{offer.bannerText}</span>
          {offer.subtext && <span className="text-[#D7C1A5] hidden sm:inline"> · {offer.subtext}</span>}
        </div>
      )}

      <header className="pointer-events-auto max-w-[1160px] mx-auto rounded-full bg-[#F3EBDD]/92 backdrop-blur-md shadow-[0_8px_28px_rgba(38,23,16,0.08)] px-4 sm:px-6 h-12 sm:h-13 flex items-center justify-between gap-3">
        <a
          href="#hero"
          className="inline-flex items-center gap-2 text-[#261710] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
          translate="no"
        >
          <svg viewBox="0 0 28 28" className="w-5 h-5 text-[#261710]" aria-hidden="true">
            <circle cx="14" cy="14" r="13" fill="currentColor" />
            <ellipse cx="14" cy="14" rx="5.2" ry="7.8" transform="rotate(-18 14 14)" fill="#F3EBDD" />
            <path d="M12.2 7.5 C14.8 11.5 13.2 16.5 15.8 20.5" stroke="#261710" strokeWidth="1.5" fill="none" />
          </svg>
          <span className="font-display text-lg sm:text-xl tracking-[-0.01em] font-medium">
            Daily Brew
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-xs text-[#542F20]">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="film-link hover:text-[#261710] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChat()}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-[#FBF7F0] hover:bg-[#D7C1A5]/45 text-[#261710] text-[11px] font-medium transition-colors"
            aria-label="Ask Brew Buddy AI coffee assistant"
          >
            <Sparkles className="w-3 h-3 text-[#9C6441]" aria-hidden="true" />
            <span>Ask Brew Buddy AI</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="relative p-1.5 text-[#261710] hover:text-[#9C6441] transition-colors focus-visible:outline-2 focus-visible:outline-[#9C6441]"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
            <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#261710] text-[#F3EBDD] text-[9px] font-medium flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>

          <a
            href="#discovery"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-[11px] font-medium transition-colors"
          >
            <span>Shop</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden p-1.5 text-[#261710] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto md:hidden max-w-[1160px] mx-auto mt-2 rounded-2xl bg-[#F3EBDD] px-5 py-4 flex flex-col gap-3 text-sm shadow-lg"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="py-1 text-[#542F20] hover:text-[#261710]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenChat();
            }}
            className="inline-flex items-center gap-2 py-2 px-3 rounded-full bg-[#FBF7F0] text-xs font-medium text-[#261710]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9C6441]" aria-hidden="true" />
            <span>Ask Brew Buddy AI</span>
          </button>
          <a
            href="#discovery"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full py-2 px-4 bg-[#2B3B27] text-[#F3EBDD] text-xs font-medium"
          >
            <span>Shop Now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </nav>
      )}
    </div>
  );
}
