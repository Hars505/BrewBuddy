import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { BrewBuddyDrawer } from "./components/BrewBuddyDrawer";
import { BrewingTimeline } from "./components/BrewingTimeline";
import { CartDrawer } from "./components/CartDrawer";
import { EditorialDetailsSection } from "./components/EditorialDetailsSection";
import { HeroSection } from "./components/HeroSection";
import { Navbar } from "./components/Navbar";
import { OfferBanner } from "./components/OfferBanner";
import { ProductSelectorSection } from "./components/ProductSelectorSection";
import type { CartItem, LandingData, OfferConfig, ProductData, RegionCode } from "./types/storefront";
import { getEffectiveDateString } from "./utils/offerDate";

const PRODUCT_OPTIONS = [
  { id: "classic-cold-brew", label: "Classic" },
  { id: "hazelnut-cold-brew", label: "Hazelnut" },
];

export default function App() {
  const [selectedId, setSelectedId] = useState<string>("classic-cold-brew");
  const [region, setRegion] = useState<RegionCode>("IN");
  const [landing, setLanding] = useState<LandingData | null>(null);
  const [product, setProduct] = useState<ProductData | null>(null);
  const [offer, setOffer] = useState<OfferConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [buddyOpen, setBuddyOpen] = useState(false);

  const effectiveDate = getEffectiveDateString(
    typeof window !== "undefined" ? window.location.search : "",
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/data/offer.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OfferConfig | null) => {
        if (!cancelled) setOffer(data);
      })
      .catch(() => {
        if (!cancelled) setOffer(null);
      });

    fetch("/data/landing.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LandingData | null) => {
        if (!cancelled) setLanding(data);
      })
      .catch(() => {
        if (!cancelled) setLanding(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    fetch(`/data/${selectedId}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load /data/${selectedId}.json`);
        return res.json();
      })
      .then((data: ProductData) => {
        if (!cancelled) setProduct(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load product data");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  function handleAddPack(itemProduct: ProductData) {
    setCartItems((prev) => {
      const existing = prev.find((p) => p.product.id === itemProduct.id);
      if (existing) {
        return prev.map((p) =>
          p.product.id === itemProduct.id ? { ...p, quantity: p.quantity + 1 } : p,
        );
      }
      return [...prev, { product: itemProduct, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function handleUpdateQty(productId: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function handleRemoveCart(productId: string) {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  }

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F5EFE6] text-[#1F1915]">
        <a
          href="#coffee"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#1F1915] focus:text-[#FAF6F0] focus:px-3 focus:py-2 text-xs"
        >
          Skip to coffee selection
        </a>

        <OfferBanner offer={offer} effectiveDate={effectiveDate} region={region} />

        <Navbar
          region={region}
          onRegionChange={setRegion}
          cartCount={totalCartCount}
          onOpenCart={() => setCartOpen(true)}
          onOpenHelp={() => setBuddyOpen(true)}
        />

        <main>
          {landing && (
            <HeroSection landing={landing} featuredProduct={product} region={region} />
          )}

          {landing && <BrewingTimeline landing={landing} />}

          {loadError && (
            <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-6 text-xs text-[#7D2B17]">
              {loadError}
            </div>
          )}

          <ProductSelectorSection
            title={landing?.selectorTitle ?? "Find your brew."}
            options={PRODUCT_OPTIONS}
            selectedId={selectedId}
            onSelect={setSelectedId}
            product={product}
            offer={offer}
            effectiveDate={effectiveDate}
            region={region}
            onRegionChange={setRegion}
            onAddPack={handleAddPack}
          />

          {product && <EditorialDetailsSection product={product} />}
        </main>

        <footer className="py-8 px-4 sm:px-8">
          <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6D6259]">
            <span className="font-display text-base font-medium text-[#1F1915]" translate="no">
              Daily Brew
            </span>
            <div className="flex items-center gap-5">
              <a href="#ingredients" className="link-underline hover:text-[#1F1915] transition-colors duration-200">
                Ingredients & serving
              </a>
              <a href="#faq" className="link-underline hover:text-[#1F1915] transition-colors duration-200">
                FAQ
              </a>
              <button
                type="button"
                onClick={() => setBuddyOpen(true)}
                className="link-underline hover:text-[#1F1915] transition-colors duration-200"
              >
                Ask Brew Buddy
              </button>
            </div>
          </div>
        </footer>

        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cartItems}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveCart}
          offer={offer}
          effectiveDate={effectiveDate}
          region={region}
        />

        <BrewBuddyDrawer open={buddyOpen} onOpenChange={setBuddyOpen} region={region} />
      </div>
    </MotionConfig>
  );
}
