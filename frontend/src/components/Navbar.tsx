import { ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import type { RegionCode } from "../types/storefront";

interface NavbarProps {
  region: RegionCode;
  onRegionChange: (next: RegionCode) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenHelp: () => void;
}

export function Navbar({
  region,
  onRegionChange,
  cartCount,
  onOpenCart,
  onOpenHelp,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 border-b transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? "bg-[#F5EFE6]/95 border-[#E2D7C8] backdrop-blur-sm"
          : "bg-[#F5EFE6]/70 border-transparent"
      }`}
    >
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
        <a
          href="#top"
          className="font-display text-sm sm:text-base tracking-[0.16em] font-semibold text-[#1F1915] uppercase shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39]"
          translate="no"
        >
          DAILY BREW
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm text-[#4A4039]">
          <a
            href="#coffee"
            className="link-underline hover:text-[#1F1915] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39]"
          >
            Coffee
          </a>
          <a
            href="#process"
            className="link-underline hover:text-[#1F1915] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39] whitespace-nowrap"
          >
            Our process
          </a>
          <button
            type="button"
            onClick={onOpenHelp}
            className="link-underline hover:text-[#1F1915] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39]"
          >
            Help
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            role="group"
            aria-label="Currency region"
            className="hidden sm:inline-flex items-center text-[11px] font-medium text-[#6D6259] border border-[#E2D7C8] rounded-full px-1 py-0.5"
          >
            {(["IN", "AE"] as RegionCode[]).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={region === code}
                onClick={() => onRegionChange(code)}
                className={`px-2 py-0.5 rounded-full transition-colors duration-200 ${
                  region === code
                    ? "bg-[#1F1915] text-[#FAF6F0]"
                    : "hover:text-[#1F1915]"
                }`}
              >
                {code === "IN" ? "IN ₹" : "AE AED"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart (${cartCount} items)`}
            className="relative p-2 -mr-2 text-[#1F1915] hover:text-[#464E39] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#464E39] rounded-md"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#464E39] text-[#FAF6F0] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
