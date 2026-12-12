import { useCallback, useEffect, useState } from "react";
import { BrewBuddyDrawer } from "./components/BrewBuddyDrawer";
import { BrewBuddyTrigger } from "./components/BrewBuddyTrigger";
import { CartDrawer } from "./components/CartDrawer";
import { CustomerExperience } from "./components/CustomerExperience";
import { FinalPour } from "./components/FinalPour";
import { Footer, type PolicyTopic } from "./components/Footer";
import { OpeningExperience } from "./components/OpeningExperience";
import { PersistentNavigation } from "./components/PersistentNavigation";
import { PolicyModal } from "./components/PolicyModal";
import { Preloader } from "./components/Preloader";
import { ProductSelector } from "./components/ProductSelector";
import { StorytellingContainer } from "./components/StorytellingContainer";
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
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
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

  const handleOpenChat = useCallback((initialQuestion?: string) => {
    if (initialQuestion) {
      setPendingQuestion(initialQuestion);
    }
    setBuddyOpen(true);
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
      <Preloader />
      <a
        href="#discovery"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#261710] focus:text-[#F3EBDD] focus:px-3 focus:py-2 text-xs"
      >
        Skip to brew selection
      </a>

      <PersistentNavigation
        offer={offer}
        effectiveDate={effectiveDate}
        region={region}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenChat={handleOpenChat}
      />

      <main>
        {landing && <OpeningExperience landing={landing} />}

        {landing && <StorytellingContainer stages={landing.stages} />}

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
            onOpenChat={handleOpenChat}
          />
        )}

        {activeProduct && (
          <CustomerExperience
            headline={landing?.reviewsHeadline ?? "Coffee worth coming back to."}
            product={activeProduct}
            onOpenChat={handleOpenChat}
          />
        )}
      </main>

      <Footer
        onOpenChat={() => handleOpenChat()}
        onOpenPolicy={(topic) => setPolicyTopic(topic)}
      />

      {!buddyOpen && !cartOpen && <BrewBuddyTrigger onOpenChat={handleOpenChat} />}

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

      <BrewBuddyDrawer
        open={buddyOpen}
        onOpenChange={setBuddyOpen}
        region={region}
        pendingQuestion={pendingQuestion}
        onClearPendingQuestion={() => setPendingQuestion(null)}
      />

      <PolicyModal topic={policyTopic} onClose={() => setPolicyTopic(null)} />
    </div>
  );
}
