import { ArrowDown, MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useScrollProgress } from "../hooks/useScrollProgress";
import type { LandingData, RegionCode } from "../types/storefront";
import { computeSteepHours } from "../utils/scrollProgress";

interface LandingExperienceProps {
  landing: LandingData | null;
  region: RegionCode;
  onRegionChange: (next: RegionCode) => void;
  onOpenBuddy: () => void;
}

const REGIONS: { code: RegionCode; label: string }[] = [
  { code: "IN", label: "IN ₹" },
  { code: "AE", label: "AE AED" },
];

export function LandingExperience({
  landing,
  region,
  onRegionChange,
  onOpenBuddy,
}: LandingExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useScrollProgress(sectionRef);
  const steepHours = computeSteepHours(progress);
  const [visibleMap, setVisibleMap] = useState<Record<string, boolean>>({});
  const [activeStage, setActiveStage] = useState<number>(0);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root || typeof IntersectionObserver === "undefined") {
      setVisibleMap({ hero: true, metrics: true, ritual: true, bridge: true });
      return;
    }

    const elements = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal-id]"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.getAttribute("data-reveal-id");
          if (id) {
            setVisibleMap((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
          }
          const stageAttr = entry.target.getAttribute("data-stage-idx");
          if (stageAttr !== null) {
            const idx = Number(stageAttr);
            if (!Number.isNaN(idx)) setActiveStage(idx);
          }
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [landing]);

  if (!landing) return null;

  const liquidScale = 0.28 + progress * 0.68;
  const carafeShiftY = (progress - 0.5) * -18;
  const glowScale = 0.92 + progress * 0.24;

  return (
    <section
      ref={sectionRef}
      aria-label="Daily Brew Cold Steep Story"
      className="relative bg-[#120B08] text-[#FAF6F0] overflow-x-clip"
    >
      {/* Top scroll-linked extraction progress gauge */}
      <div className="sticky top-0 z-30 bg-[#120B08]/90 backdrop-blur-sm border-b border-[#2C1D16]">
        <div className="max-w-[960px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-[#FAF6F0]" translate="no">
              Daily Brew
            </span>
            <span className="hidden sm:inline-block text-xs text-[#C7B3A3] tabular-nums">
              Cold Steep {String(steepHours).padStart(2, "0")}h / 16h
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#shop"
              className="text-xs font-semibold text-[#FAF6F0] hover:text-[#E69A6B] px-2.5 py-1.5 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#C86D3B]"
            >
              Shop
            </a>
            <div
              role="group"
              aria-label="Select store region"
              className="inline-flex rounded-full bg-[#241812] border border-[#3B281E] p-0.5"
            >
              {REGIONS.map((r) => {
                const active = r.code === region;
                return (
                  <button
                    key={r.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onRegionChange(r.code)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#C86D3B] ${
                      active
                        ? "bg-[#C86D3B] text-[#120B08]"
                        : "text-[#D9CBBF] hover:text-[#FAF6F0]"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="h-[2px] w-full bg-[#241812]">
          <div
            className="h-full bg-[#C86D3B] origin-left transition-transform duration-100"
            style={{ transform: `scaleX(${Math.max(0.06, progress)})` }}
          />
        </div>
      </div>

      {/* Hero Stage */}
      <div className="relative max-w-[960px] mx-auto px-4 pt-10 pb-14 md:pt-16 md:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[340px] h-[340px] md:w-[540px] md:h-[540px] rounded-full opacity-35 blur-3xl"
          style={{
            background: "radial-gradient(circle, #C86D3B 0%, rgba(18,11,8,0) 70%)",
            transform: `translate3d(-50%, 0, 0) scale(${glowScale})`,
          }}
        />

        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div
            data-reveal-id="hero"
            data-visible={visibleMap.hero !== false ? "true" : "false"}
            className="md:col-span-7 space-y-5 reveal-item"
          >
            <h1 className="font-display text-[36px] sm:text-[44px] md:text-[56px] leading-[1.04] tracking-[-0.03em] font-bold text-[#FAF6F0] text-balance">
              {landing.heroHeadline}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[#D9CBBF] max-w-[46ch]">
              {landing.heroBody}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="#shop"
                className="min-h-[48px] px-5 rounded-full bg-[#C86D3B] hover:bg-[#D97D49] text-[#120B08] text-sm font-bold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6F0]"
              >
                <span>{landing.primaryCta}</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenBuddy}
                className="min-h-[48px] px-4 rounded-full bg-[#241812] hover:bg-[#32221A] border border-[#4A3428] text-[#FAF6F0] text-sm font-semibold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B]"
              >
                <MessageCircle className="w-4 h-4 text-[#E69A6B]" aria-hidden="true" />
                <span>{landing.secondaryCta}</span>
              </button>
            </div>
          </div>

          {/* Scroll-driven Cold Steep Extraction Visual */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div
              className="relative w-full max-w-[300px] rounded-3xl bg-[#1C120D] border border-[#35241B] p-6 flex flex-col items-center"
              style={{ transform: `translate3d(0, ${carafeShiftY}px, 0)` }}
            >
              <svg
                viewBox="0 0 220 230"
                role="img"
                aria-label={`Cold brew steep animation at ${steepHours} hours`}
                className="w-44 h-48 select-none"
              >
                <defs>
                  <clipPath id="carafe-interior">
                    <rect x="58" y="48" width="104" height="148" rx="22" />
                  </clipPath>
                </defs>

                {/* Carafe glass outline */}
                <rect
                  x="56"
                  y="46"
                  width="108"
                  height="152"
                  rx="24"
                  fill="#120B08"
                  stroke="#5C4132"
                  strokeWidth="2.5"
                />
                <rect x="82" y="24" width="56" height="22" rx="6" fill="#2A1B14" stroke="#5C4132" strokeWidth="2" />

                {/* Scroll-driven rising cold-brew steep level */}
                <g clipPath="url(#carafe-interior)">
                  <rect
                    x="58"
                    y="48"
                    width="104"
                    height="148"
                    fill="#3A1F12"
                    style={{
                      transformOrigin: "110px 196px",
                      transform: `scaleY(${liquidScale})`,
                    }}
                  />
                  {/* Ice cubes floating near top */}
                  <rect
                    x="74"
                    y="76"
                    width="24"
                    height="24"
                    rx="6"
                    fill="#FAF6F0"
                    fillOpacity="0.16"
                    stroke="#FAF6F0"
                    strokeOpacity="0.28"
                    transform="rotate(-12 86 88)"
                  />
                  <rect
                    x="116"
                    y="92"
                    width="26"
                    height="26"
                    rx="6"
                    fill="#FAF6F0"
                    fillOpacity="0.14"
                    stroke="#FAF6F0"
                    strokeOpacity="0.25"
                    transform="rotate(14 129 105)"
                  />
                </g>

                {/* Steep hour dial pill */}
                <rect x="66" y="132" width="88" height="36" rx="10" fill="#120B08" fillOpacity="0.9" stroke="#C86D3B" strokeWidth="1.2" />
                <text x="110" y="148" textAnchor="middle" fill="#E69A6B" fontSize="8" fontWeight="700" letterSpacing="1.2">
                  COLD STEEP
                </text>
                <text x="110" y="162" textAnchor="middle" fill="#FAF6F0" fontSize="11" fontWeight="700">
                  {String(steepHours).padStart(2, "0")} / 16 HRS
                </text>
              </svg>
              <p className="mt-2 text-[11px] text-[#C7B3A3] text-center tabular-nums">
                Scroll to steep · {Math.round(progress * 100)}% extracted
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tasting Notes Marquee Strip */}
      <div className="border-y border-[#2C1D16] bg-[#18100C] py-3 overflow-hidden" aria-hidden="true">
        <div className="marquee-track gap-6 px-4 text-xs font-semibold text-[#D9CBBF]">
          {[...landing.tastingNotes, ...landing.tastingNotes].map((note, idx) => (
            <span key={`${note}-${idx}`} className="inline-flex items-center gap-3 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C86D3B]" />
              <span>{note}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Origin Metrics Strip */}
      <div className="max-w-[960px] mx-auto px-4 py-12">
        <dl
          data-reveal-id="metrics"
          data-visible={visibleMap.metrics ? "true" : "false"}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 reveal-item"
        >
          {landing.originMetrics.map((m) => (
            <div key={m.label} className="rounded-2xl bg-[#1C120D] border border-[#2F2018] p-4">
              <dt className="text-xs text-[#C7B3A3] leading-snug">{m.label}</dt>
              <dd className="font-display text-2xl font-bold text-[#FAF6F0] mt-1 tabular-nums">
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* 16-Hour Scroll-Choreographed Extraction Timeline */}
      <div className="max-w-[960px] mx-auto px-4 pb-16">
        <div
          data-reveal-id="ritual"
          data-visible={visibleMap.ritual ? "true" : "false"}
          className="mb-8 max-w-[52ch] reveal-item"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#FAF6F0] text-balance">
            {landing.ritualTitle}
          </h2>
          <p className="text-sm text-[#C7B3A3] mt-2 leading-relaxed">
            {landing.ritualSubtitle}
          </p>
        </div>

        <ol className="space-y-4">
          {landing.ritualStages.map((stage, idx) => {
            const highlighted = activeStage === idx;
            return (
              <li
                key={stage.hour}
                data-reveal-id={`stage-${idx}`}
                data-stage-idx={idx}
                data-visible={visibleMap[`stage-${idx}`] ? "true" : "false"}
                style={{ transitionDelay: `${idx * 70}ms` }}
                className={`reveal-item rounded-2xl border p-5 transition-colors duration-300 ${
                  highlighted
                    ? "bg-[#241710] border-[#C86D3B]"
                    : "bg-[#18100C] border-[#2C1D16]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5">
                  <span className="shrink-0 text-xs font-bold text-[#E69A6B] tabular-nums">
                    {stage.hour}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#FAF6F0]">{stage.title}</h3>
                    <p className="text-xs sm:text-sm text-[#D9CBBF] mt-1 leading-relaxed">
                      {stage.detail}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Smooth Editorial Bridge into Warm Cream #shop */}
      <div
        data-reveal-id="bridge"
        data-visible={visibleMap.bridge ? "true" : "false"}
        className="bg-[#FAF6F0] text-[#1C1410] rounded-t-[28px] pt-8 pb-2 px-4 reveal-item"
      >
        <div className="max-w-[430px] mx-auto text-center space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
            {landing.bridgeTitle}
          </h2>
          <p className="text-xs text-[#5C4D43] leading-relaxed">
            {landing.bridgeBody}
          </p>
        </div>
      </div>
    </section>
  );
}
