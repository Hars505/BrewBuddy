import { Menu, ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";

export type NavSectionId = "hero" | "process" | "menu";

interface NavbarProps {
  activeSection: NavSectionId;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: { id: NavSectionId; label: string; href: string }[] = [
  { id: "hero", label: "The Brew", href: "#hero" },
  { id: "process", label: "Our Process", href: "#process" },
  { id: "menu", label: "Find Your Brew", href: "#menu" },
];

export function Navbar({ activeSection, cartCount, onOpenCart }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      className={`sticky top-0 z-30 border-b border-[#261E18]/12 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled ? "bg-[#F3EEE5]/95 backdrop-blur-sm" : "bg-[#F3EEE5]/82"
      }`}
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
        <a
          href="#hero"
          className="font-display text-xl sm:text-2xl text-[#261E18] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#40513D]"
          translate="no"
        >
          Daily Brew
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-sm">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`link-underline transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#40513D] ${
                  active ? "text-[#261E18] font-medium" : "text-[#75695D] hover:text-[#261E18]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <a
            href="#purchase"
            className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-medium bg-[#40513D] hover:bg-[#334130] text-[#F3EEE5] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#261E18]"
          >
            Shop Now
          </a>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart (${cartCount} items)`}
            className="relative p-2 text-[#261E18] hover:text-[#40513D] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#40513D] text-[#F3EEE5] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden p-2 -mr-2 text-[#261E18] hover:text-[#40513D] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#40513D]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#261E18]/10 bg-[#F3EEE5] px-4 py-4 flex flex-col gap-3 text-sm"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1 ${
                activeSection === item.id ? "text-[#261E18] font-medium" : "text-[#75695D]"
              }`}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#purchase"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-1 inline-flex justify-center py-2.5 px-4 bg-[#40513D] text-[#F3EEE5] text-xs font-medium"
          >
            Shop Now
          </a>
        </nav>
      )}
    </header>
  );
}
