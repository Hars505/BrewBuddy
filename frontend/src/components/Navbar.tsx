import { ArrowRight, Menu, ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { OfferConfig, RegionCode } from "../types/storefront";
import { isOfferActive } from "../utils/offerDate";

interface NavbarProps {
  offer: OfferConfig | null;
  effectiveDate: string;
  region: RegionCode;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_LINKS = [
  { label: "The Brew", href: "#hero" },
  { label: "Our Process", href: "#process" },
  { label: "Find Your Brew", href: "#discovery" },
];

export function Navbar({ offer, effectiveDate, region, cartCount, onOpenCart }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const showOffer = region === "IN" && isOfferActive(offer, effectiveDate);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed top-0 inset-x-0 z-40">
      {showOffer && offer && (
        <div className="bg-[#261710] text-[#F3EBDD] text-[11px] sm:text-xs py-1.5 px-4 text-center tracking-wide">
          <span>{offer.bannerText}</span>
          {offer.subtext && <span className="text-[#D7C1A5] hidden sm:inline"> · {offer.subtext}</span>}
        </div>
      )}

      <header
        className={`transition-colors duration-300 border-b ${
          scrolled
            ? "bg-[#F3EBDD]/95 backdrop-blur-sm border-[#261710]/12"
            : "bg-[#F3EBDD]/75 backdrop-blur-[2px] border-[#261710]/8"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <a
            href="#hero"
            className="inline-flex items-center gap-2.5 text-[#261710] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
            translate="no"
          >
            <svg viewBox="0 0 28 28" className="w-6 h-6 text-[#261710]" aria-hidden="true">
              <circle cx="14" cy="14" r="13" fill="currentColor" />
              <ellipse cx="14" cy="14" rx="5.2" ry="7.8" transform="rotate(-18 14 14)" fill="#F3EBDD" />
              <path d="M12.2 7.5 C14.8 11.5 13.2 16.5 15.8 20.5" stroke="#261710" strokeWidth="1.5" fill="none" />
            </svg>
            <span className="font-display text-xl sm:text-2xl tracking-[-0.01em] font-medium">
              Daily Brew
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-xs sm:text-sm text-[#542F20]">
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

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="relative p-2 text-[#261710] hover:text-[#9C6441] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#9C6441]"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.65} aria-hidden="true" />
              <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#261710] text-[#F3EBDD] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            </button>

            <a
              href="#discovery"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 bg-[#2B3B27] hover:bg-[#1E251B] text-[#F3EBDD] text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261710]"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="md:hidden p-2 -mr-2 text-[#261710] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#261710]/10 bg-[#F3EBDD] px-4 py-4 flex flex-col gap-3 text-sm"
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
            <a
              href="#discovery"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-4 bg-[#2B3B27] text-[#F3EBDD] text-xs font-medium"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </nav>
        )}
      </header>
    </div>
  );
}
