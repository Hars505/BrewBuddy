import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { BrewBuddyDrawer } from "./components/BrewBuddyDrawer";
import { CartDrawer } from "./components/CartDrawer";
import { CustomerExperience } from "./components/CustomerExperience";
import { FinalPour } from "./components/FinalPour";
import { Footer, type PolicyTopic } from "./components/Footer";
import { Hero } from "./components/Hero";
import { JourneyExperience } from "./components/JourneyExperience";
import { Navbar } from "./components/Navbar";
import { PolicyModal } from "./components/PolicyModal";
import { ProductSelector } from "./components/ProductSelector";
import type { LandingData, OfferConfig, ProductData, RegionCode } from "./types/storefront";
import {
  addCartEntry,
  loadCartEntries,
  removeCartEntry,
  saveCartEntries,
  updateCartEntryQty,
  type StoredCartEntry,
} from "./utils/cartStorage";
import { getEffectiveDateString } from "./utils/offerDate";

const PRODUCT_OPTIONS = [
  { id: "classic-cold-brew", label: "Classic Cold Brew" },
  { id: "hazelnut-cold-brew", label: "Hazelnut Cold Brew" },
];

export default function App() {
  const [selectedId, setSelectedId] = useState<string>("hazelnut-cold-brew");
  const [region, setRegion] = useState<RegionCode>("IN");
  const [landing, setLanding] = useState<LandingData | null>(null);
  const [productsById, setProductsById] = useState<Record<string, ProductData>>({});
  const [offer, setOffer] = useState<OfferConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cartEntries, setCartEntries] = useState<StoredCartEntry[]>(() =>
    typeof window !== "undefined" ? loadCartEntries(window.localStorage) : [],
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [policyTopic, setPolicyTopic] = useState<PolicyTopic>(null);

  const effectiveDate = getEffectiveDateString(
    typeof window !== "undefined" ? window.location.search : "",
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      saveCartEntries(window.localStorage, cartEntries);
    }
  }, [cartEntries]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/data/offer.json").then((r) => (r.ok ? r.json() : null)),
      fetch("/data/landing.json").then((r) => (r.ok ? r.json() : null)),
      fetch("/data/classic-cold-brew.json").then((r) => {
        if (!r.ok) throw new Error("Failed to load classic-cold-brew.json");
        return r.json();
      }),
      fetch("/data/hazelnut-cold-brew.json").then((r) => {
        if (!r.ok) throw new Error("Failed to load hazelnut-cold-brew.json");
        return r.json();
      }),
    ])
      .then(([offerData, landingData, classicData, hazelnutData]) => {
        if (cancelled) return;
        setOffer(offerData as OfferConfig | null);
        setLanding(landingData as LandingData | null);
        setProductsById({
          "classic-cold-brew": classicData as ProductData,
          "hazelnut-cold-brew": hazelnutData as ProductData,
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load catalog");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleAddToCart(product: ProductData, quantity: number = 1) {
    setCartEntries((prev) => addCartEntry(prev, product.id, quantity));
    setCartOpen(true);
  }

  function handleUpdateQty(productId: string, delta: number) {
    setCartEntries((prev) => updateCartEntryQty(prev, productId, delta));
  }

  function handleRemoveCart(productId: string) {
    setCartEntries((prev) => removeCartEntry(prev, productId));
  }

  const activeProduct = productsById[selectedId] ?? null;
  const totalCartCount = cartEntries.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F3EBDD] text-[#261710]">
      <a
        href="#discovery"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#261710] focus:text-[#F3EBDD] focus:px-3 focus:py-2 text-xs"
      >
        Skip to brew selection
      </a>

      <Navbar
        offer={offer}
        effectiveDate={effectiveDate}
        region={region}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        {landing && <Hero landing={landing} />}

        {landing && <JourneyExperience stages={landing.stages} />}

        {landing && (
          <FinalPour
            landing={landing}
            featuredProduct={activeProduct}
            region={region}
            onAddPack={(p) => handleAddToCart(p, 1)}
          />
        )}

        {loadError && (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 text-xs text-[#9C6441]">
            {loadError}
          </div>
        )}

        {landing && (
          <ProductSelector
            landing={landing}
            options={PRODUCT_OPTIONS}
            selectedId={selectedId}
            onSelect={setSelectedId}
            product={activeProduct}
            offer={offer}
            effectiveDate={effectiveDate}
            region={region}
            onRegionChange={setRegion}
            onAddPack={(p) => handleAddToCart(p, 1)}
          />
        )}

        {activeProduct && (
          <CustomerExperience
            headline={landing?.reviewsHeadline ?? "Coffee worth coming back to."}
            product={activeProduct}
            onOpenChat={() => setBuddyOpen(true)}
          />
        )}
      </main>

      <Footer
        onOpenChat={() => setBuddyOpen(true)}
        onOpenPolicy={(topic) => setPolicyTopic(topic)}
      />

      {/* Always-accessible small circular messaging agent button in bottom-right */}
      {!buddyOpen && !cartOpen && (
        <button
          type="button"
          onClick={() => setBuddyOpen(true)}
          aria-label="Open Brew Buddy assistant"
          title="Brew Buddy"
          className="fixed bottom-5 right-5 z-30 w-11 h-11 rounded-full bg-[#F3EBDD] hover:bg-[#D7C1A5] text-[#261710] border border-[#261710]/20 shadow-[0_6px_20px_rgba(38,23,16,0.22)] flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9C6441]"
        >
          <MessageCircle className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        entries={cartEntries}
        productsById={productsById}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCart}
        offer={offer}
        effectiveDate={effectiveDate}
        region={region}
      />

      <BrewBuddyDrawer open={buddyOpen} onOpenChange={setBuddyOpen} region={region} />

      <PolicyModal topic={policyTopic} onClose={() => setPolicyTopic(null)} />
    </div>
  );
}
