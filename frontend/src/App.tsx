import { useEffect, useState } from "react";
import { BenefitsGrid } from "./components/BenefitsGrid";
import { BrewBuddyDrawer } from "./components/BrewBuddyDrawer";
import { FaqAccordion } from "./components/FaqAccordion";
import { IngredientsAndPrep } from "./components/IngredientsAndPrep";
import { OfferBanner } from "./components/OfferBanner";
import { ProductHero } from "./components/ProductHero";
import { ProductSwitcher } from "./components/ProductSwitcher";
import { ReviewsSection } from "./components/ReviewsSection";
import type { OfferConfig, ProductData } from "./types/storefront";
import { getEffectiveDateString } from "./utils/offerDate";

const PRODUCT_OPTIONS = [
  { id: "classic-cold-brew", label: "Classic Cold Brew" },
  { id: "hazelnut-cold-brew", label: "Hazelnut Cold Brew" },
];

export default function App() {
  const [selectedId, setSelectedId] = useState<string>("classic-cold-brew");
  const [product, setProduct] = useState<ProductData | null>(null);
  const [offer, setOffer] = useState<OfferConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [buddyOpen, setBuddyOpen] = useState<boolean>(false);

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

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1410] pb-24">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#1C1410] focus:text-[#FAF6F0] focus:px-3 focus:py-2 focus:rounded-lg text-xs"
      >
        Skip to main content
      </a>

      <OfferBanner offer={offer} effectiveDate={effectiveDate} />

      <header className="max-w-[430px] mx-auto px-4 pt-4 pb-2 flex items-center justify-between gap-3">
        <span className="font-display text-lg font-bold tracking-tight text-[#1C1410]" translate="no">
          Daily Brew
        </span>
        <span className="text-[11px] font-medium text-[#5C4D43]">
          JSON Storefront
        </span>
      </header>

      <main id="main-content" className="max-w-[430px] mx-auto px-4">
        <ProductSwitcher
          options={PRODUCT_OPTIONS}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />

        {loadError && (
          <div className="mt-4 rounded-xl bg-[#FBEAE5] border border-[#E6B8AA] p-4 text-xs text-[#8B2E17]">
            {loadError}
          </div>
        )}

        {!product && !loadError && (
          <p className="py-12 text-center text-sm text-[#5C4D43]">Loading product…</p>
        )}

        {product && (
          <>
            <ProductHero product={product} />
            <BenefitsGrid benefits={product.benefits} />
            <IngredientsAndPrep
              ingredients={product.ingredients}
              nutritionNote={product.nutritionNote}
              servingSteps={product.servingSteps}
            />
            <FaqAccordion faqs={product.faqs} />
            <ReviewsSection
              reviews={product.reviews}
              rating={product.rating}
              reviewCount={product.reviewCount}
            />
          </>
        )}
      </main>

      <BrewBuddyDrawer open={buddyOpen} onOpenChange={setBuddyOpen} />
    </div>
  );
}
