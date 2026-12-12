import { useEffect, useRef, useState } from "react";
import type { JourneyStage } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";
import { BottleStage } from "./BottleStage";
import { FilterStage } from "./FilterStage";
import { GrindStage } from "./GrindStage";
import { RoastStage } from "./RoastStage";
import { SteepStage } from "./SteepStage";

interface JourneyExperienceProps {
  stages: JourneyStage[];
}

function formatSteepClock(ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const totalMinutes = Math.round(clamped * 16 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm} HOURS`;
}

/**
 * Scroll-choreographed dark espresso editorial film sequence.
 * Desktop (>=992px): sticky static step indicator on the left while each coffee
 * transformation stage plays sequentially on the right.
 * Mobile (<992px): lightweight vertical sequence without scroll pinning.
 */
export function JourneyExperience({ stages }: JourneyExperienceProps) {
  const desktopWrapRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [steepClock, setSteepClock] = useState("00:00 HOURS");

  useEffect(() => {
    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mqReduce.matches) return;

    const { gsap } = ensureGsap();
    const mm = gsap.matchMedia();

    mm.add("(min-width: 992px)", () => {
      const wrap = desktopWrapRef.current;
      const cards = stageRefs.current;
      if (!wrap || cards.length < 5) return;

      // Initial visual setup: Roast visible, subsequent stages ready off/clipped
      gsap.set(cards[0], { autoAlpha: 1, scale: 1.05 });
      gsap.set(cards[1], { autoAlpha: 0, clipPath: "inset(0% 0% 100% 0%)", y: -24 });
      gsap.set(cards[2], { autoAlpha: 0, scale: 1.03 });
      gsap.set(cards[3], { autoAlpha: 0, clipPath: "inset(0% 0% 100% 0%)", scale: 1.04 });
      gsap.set(cards[4], { autoAlpha: 0, y: 20, scale: 1.03 });
      if (progressBarRef.current) gsap.set(progressBarRef.current, { scaleY: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.55,
          onUpdate: (self) => {
            const p = self.progress;
            const idx = Math.min(stages.length - 1, Math.floor(p * stages.length));
            setActiveIndex(idx);
            // Map steep slice (0.36 -> 0.64) smoothly to 00:00 -> 16:00 HOURS
            const steepRatio = (p - 0.36) / 0.26;
            setSteepClock(formatSteepClock(steepRatio));
          },
        },
      });

      if (progressBarRef.current) {
        tl.to(progressBarRef.current, { scaleY: 1, duration: 1, ease: "none" }, 0);
      }

      // 0.00 -> 0.18: Stage 1 Roast settles cleanly
      tl.to(cards[0], { scale: 1, duration: 0.16, ease: "none" }, 0)
        // 0.18 -> 0.28: Transition Roast -> Grind (downward bean drop reveal)
        .to(cards[0], { autoAlpha: 0, duration: 0.08 }, 0.18)
        .to(
          cards[1],
          { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 0.12, ease: "power2.out" },
          0.2,
        )
        // 0.38 -> 0.48: Transition Grind -> Steep (16:00h extraction bloom)
        .to(cards[1], { autoAlpha: 0, duration: 0.08 }, 0.38)
        .to(cards[2], { autoAlpha: 1, scale: 1, duration: 0.12, ease: "power2.out" }, 0.4)
        // 0.60 -> 0.70: Transition Steep -> Filter (vertical drip reveal)
        .to(cards[2], { autoAlpha: 0, duration: 0.08 }, 0.6)
        .to(
          cards[3],
          { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 0.12, ease: "power2.out" },
          0.62,
        )
        // 0.80 -> 0.90: Transition Filter -> Bottle (velvet pour into bottle)
        .to(cards[3], { autoAlpha: 0, duration: 0.08 }, 0.8)
        .to(cards[4], { autoAlpha: 1, y: 0, scale: 1, duration: 0.12, ease: "power2.out" }, 0.82);
    });

    return () => mm.revert();
  }, [stages.length]);

  function scrollToStage(index: number) {
    const wrap = desktopWrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(0, wrap.offsetHeight - window.innerHeight);
    const targetRatio = stages.length > 1 ? index / (stages.length - 1) : 0;
    window.scrollTo({
      top: top + scrollable * Math.min(0.92, targetRatio * 0.9 + 0.02),
      behavior: "smooth",
    });
  }

  const activeStage = stages[activeIndex] ?? stages[0];

  return (
    <section
      id="process"
      aria-label="From bean to bottle 5-stage process"
      className="bg-[#261710] text-[#F3EBDD]"
    >
      {/* Desktop: Static sticky left rail + one-by-one pinned transformation theater */}
      <div ref={desktopWrapRef} className="hidden lg:block relative h-[460vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <div className="relative h-full max-w-[1280px] mx-auto px-8 grid grid-cols-12 items-center">
            {/* Static left step rail */}
            <div className="col-span-5 relative z-20 pr-8 py-12 flex flex-col justify-between h-[78vh]">
              <div className="relative pl-8">
                {/* Base thin rail track */}
                <span
                  aria-hidden="true"
                  className="absolute left-[11px] top-3 bottom-3 w-px bg-[#D7C1A5]/20"
                />
                {/* Scroll-scrubbed active caramel fill */}
                <div
                  ref={progressBarRef}
                  aria-hidden="true"
                  className="absolute left-[11px] top-3 bottom-3 w-[1.5px] bg-[#9C6441] origin-top"
                />

                <ol className="space-y-8">
                  {stages.map((stage, idx) => {
                    const isActive = idx === activeIndex;
                    const isPast = idx < activeIndex;
                    return (
                      <li key={stage.id} className="relative">
                        <button
                          type="button"
                          onClick={() => scrollToStage(idx)}
                          aria-current={isActive ? "step" : undefined}
                          className="group flex items-start gap-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
                        >
                          {/* Step node dot */}
                          <span
                            aria-hidden="true"
                            className={`absolute -left-8 top-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                              isActive
                                ? "bg-[#9C6441]/30 ring-1 ring-[#9C6441]"
                                : "bg-transparent"
                            }`}
                          >
                            <span
                              className={`rounded-full transition-all duration-300 ${
                                isActive
                                  ? "w-2.5 h-2.5 bg-[#F3EBDD]"
                                  : isPast
                                    ? "w-2 h-2 bg-[#9C6441]"
                                    : "w-2 h-2 bg-[#D7C1A5]/45 group-hover:bg-[#D7C1A5]"
                              }`}
                            />
                          </span>

                          <span className="text-xs font-medium tracking-[0.14em] tabular-nums pt-1 text-[#9C6441]">
                            {stage.number}
                          </span>

                          <div>
                            <p
                              className={`font-display text-3xl leading-none transition-colors duration-300 ${
                                isActive
                                  ? "text-[#F3EBDD]"
                                  : isPast
                                    ? "text-[#D7C1A5]/65"
                                    : "text-[#D7C1A5]/45 group-hover:text-[#D7C1A5]"
                              }`}
                            >
                              {stage.label}
                            </p>
                            <p
                              className={`mt-1 text-xs transition-colors duration-300 ${
                                isActive ? "text-[#D7C1A5]" : "text-[#D7C1A5]/40"
                              }`}
                            >
                              {stage.subtitle}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {activeStage && (
                <div className="pl-8 pt-6 border-t border-[#D7C1A5]/15 max-w-[38ch]">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9C6441]">
                    Stage {activeStage.number} · {activeStage.label}
                  </p>
                  <p className="mt-1.5 text-sm text-[#D7C1A5]/90 leading-relaxed">
                    {activeStage.detail}
                  </p>
                </div>
              )}
            </div>

            {/* Right film frame container */}
            <div className="col-span-7 relative h-full">
              <div className="absolute inset-y-8 left-0 right-0 overflow-hidden bg-[#261710]">
                {stages[0] && (
                  <RoastStage
                    ref={(el) => {
                      stageRefs.current[0] = el;
                    }}
                    stage={stages[0]}
                  />
                )}
                {stages[1] && (
                  <GrindStage
                    ref={(el) => {
                      stageRefs.current[1] = el;
                    }}
                    stage={stages[1]}
                  />
                )}
                {stages[2] && (
                  <SteepStage
                    ref={(el) => {
                      stageRefs.current[2] = el;
                    }}
                    stage={stages[2]}
                    clockLabel={steepClock}
                  />
                )}
                {stages[3] && (
                  <FilterStage
                    ref={(el) => {
                      stageRefs.current[3] = el;
                    }}
                    stage={stages[3]}
                  />
                )}
                {stages[4] && (
                  <BottleStage
                    ref={(el) => {
                      stageRefs.current[4] = el;
                    }}
                    stage={stages[4]}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile (<992px): Vertical lightweight sequence */}
      <div className="lg:hidden px-4 py-14 space-y-10 max-w-[680px] mx-auto">
        {stages.map((stage, idx) => (
          <article key={stage.id} className="space-y-4 border-b border-[#D7C1A5]/15 pb-10 last:border-b-0">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-[11px] tracking-[0.16em] uppercase text-[#9C6441]">
                  {stage.number} · {stage.label}
                </p>
                <h2 className="font-display text-3xl text-[#F3EBDD] mt-1">{stage.subtitle}</h2>
              </div>
              {stage.highlightClock && (
                <span className="text-[11px] px-2.5 py-1 border border-[#D7C1A5]/30 text-[#D7C1A5] tabular-nums shrink-0">
                  {stage.highlightClock}
                </span>
              )}
            </div>

            {idx === 0 && <RoastStage stage={stage} isMobile />}
            {idx === 1 && <GrindStage stage={stage} isMobile />}
            {idx === 2 && <SteepStage stage={stage} isMobile />}
            {idx === 3 && <FilterStage stage={stage} isMobile />}
            {idx === 4 && <BottleStage stage={stage} isMobile />}

            <p className="text-xs text-[#D7C1A5]/85 leading-relaxed">{stage.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
