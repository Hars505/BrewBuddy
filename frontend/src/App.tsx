import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { AnnouncementBar } from "./components/AnnouncementBar";
import { CustomCursor } from "./components/CustomCursor";
import { Preloader } from "./components/Preloader";
import { BrewBuddyDrawer } from "./components/BrewBuddyDrawer";
import { BrewingTimeline } from "./components/BrewingTimeline";
import { CartDrawer } from "./components/CartDrawer";
import { Footer } from "./components/Footer";
import { HeroSection } from "./components/HeroSection";
import { ManifestoSection } from "./components/ManifestoSection";
import { Navbar, type NavSectionId } from "./components/Navbar";
import { PolicyModal, type PolicyTopic } from "./components/PolicyModal";
import { ProductInformation } from "./components/ProductInformation";
import { ProductSelector } from "./components/ProductSelector";
import { PurchaseSection } from "./components/PurchaseSection";
import { ReviewSection } from "./components/ReviewSection";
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
  { id: "classic-cold-brew", label: "CLASSIC COLD BREW" },
  { id: "hazelnut-cold-brew", label: "HAZELNUT COLD BREW" },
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
  const [activeSection, setActiveSection] = useState<NavSectionId>("hero");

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
          setLoadError(err instanceof Error ? err.message : "Failed to load product catalog");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids: NavSectionId[] = ["hero", "process", "menu"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as NavSectionId);
          }
        }
      },
      { threshold: 0.35 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [landing]);

  function handleAddToCart(itemProduct: ProductData, quantity: number = 1) {
    setCartEntries((prev) => addCartEntry(prev, itemProduct.id, quantity));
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
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3EEE5] text-[#261E18]">
        <Preloader />
        <CustomCursor />
        <a
          href="#menu"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#261E18] focus:text-[#F3EEE5] focus:px-3 focus:py-2 text-xs"
        >
          Skip to coffee selection
        </a>

        <AnnouncementBar offer={offer} effectiveDate={effectiveDate} region={region} />

        <Navbar
          activeSection={activeSection}
          cartCount={totalCartCount}
          onOpenCart={() => setCartOpen(true)}
        />

        <main>
          {landing && (
            <HeroSection landing={landing} featuredProduct={activeProduct} region={region} />
          )}

          {landing && <ManifestoSection landing={landing} />}

          {landing && <BrewingTimeline landing={landing} />}

          {loadError && (
            <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-6 text-xs text-[#7D2B17]">
              {loadError}
            </div>
          )}

          <ProductSelector
            headline={landing?.menuHeadline ?? "Find your brew."}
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

          {activeProduct && <ProductInformation product={activeProduct} />}

          {activeProduct && (
            <ReviewSection
              headline={landing?.reviewsHeadline ?? "Coffee worth coming back to."}
              product={activeProduct}
            />
          )}

          <PurchaseSection
            headline={landing?.purchaseHeadline ?? "Make room for better coffee."}
            product={activeProduct}
            offer={offer}
            effectiveDate={effectiveDate}
            region={region}
            onAddToCart={handleAddToCart}
          />
        </main>

        <Footer
          onOpenContact={() => setBuddyOpen(true)}
          onOpenPolicy={(topic) => setPolicyTopic(topic)}
        />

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
    </MotionConfig>
  );
}
