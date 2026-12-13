import Lenis from "lenis";
import { useCallback, useEffect, useRef, useState } from "react";
import type { JourneyStage } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";
import { ChapterProgress } from "./ChapterProgress";
import { ChapterTransition } from "./ChapterTransition";
import { PinnedVisualStage } from "./PinnedVisualStage";

interface StorytellingContainerProps {
  stages: JourneyStage[];
}

function formatSteepClock(chapterProgress: number): string {
  const local = Math.max(0, Math.min(1, (chapterProgress - 1.55) / 0.7));
  const totalMinutes = Math.round(local * 16 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm} HOURS`;
}

/**
 * Unconstrained continuous Lenis + GSAP ScrollTrigger storytelling container:
 * scroll progress maps 1:1 to chapters, stationary vertical/horizontal progress bars,
 * and 3D WebGL particle motion without wheel locks or artificial snap gates.
 */
export function StorytellingContainer({ stages }: StorytellingContainerProps) {
  const containerRef = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const progressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [steepClock, setSteepClock] = useState("00:00 HOURS");
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const maxStep = Math.max(0, stages.length - 1);

  const scrollToStep = useCallback(
    (rawIdx: number) => {
      const idx = Math.max(0, Math.min(maxStep, rawIdx));
      const el = containerRef.current;
      if (!el) return;
      const top = window.scrollY + el.getBoundingClientRect().top;
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const targetY = top + (maxStep > 0 ? idx / maxStep : 0) * scrollable;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 0.75 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    },
    [maxStep],
  );

  useEffect(() => {
    // Phones < 768px use mobile image assets; medium tablets (768px+) & desktop render full textures
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);

    const { gsap, ScrollTrigger } = ensureGsap();

    let lenis: Lenis | null = null;
    let rafCb: ((time: number) => void) | null = null;

    if (!mq.matches) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        anchors: true,
      });
      (window as unknown as { __dailyBrewLenis?: Lenis }).__dailyBrewLenis = lenis;
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      rafCb = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCb);
      gsap.ticker.lagSmoothing(0);
    }

    const st = ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const scaled = self.progress * maxStep;
        progressRef.current = scaled;
        setScrollProgress(scaled);
        setActiveIndex(Math.min(maxStep, Math.max(0, Math.round(scaled))));
        setSteepClock(formatSteepClock(scaled));
      },
    });

    const refreshId = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(refreshId);
      window.removeEventListener("resize", check);
      st.kill();
      if (rafCb) gsap.ticker.remove(rafCb);
      delete (window as unknown as { __dailyBrewLenis?: Lenis }).__dailyBrewLenis;
      lenis?.destroy();
    };
  }, [maxStep]);

  const activeStage = stages[activeIndex] ?? stages[0];
  if (!activeStage) return null;

  return (
    <section
      id="process"
      ref={containerRef}
      aria-label="5-Chapter Coffee Extraction Process"
      className={reducedMotion ? "relative bg-[#1D110B] text-[#F3EBDD]" : "relative h-[460vh] lg:h-[500vh] bg-[#1D110B] text-[#F3EBDD]"}
    >
      <div
        className={
          reducedMotion
            ? "relative min-h-[80vh] py-12"
            : "sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-center"
        }
      >
        <div className="w-full max-w-[1360px] 2xl:max-w-[1500px] mx-auto px-5 sm:px-8 md:px-10 xl:px-14 pt-24 sm:pt-28 lg:pt-30 pb-24 sm:pb-16 lg:pb-10 h-full grid grid-cols-1 md:grid-cols-12 lg:grid-cols-[200px_minmax(0,0.9fr)_minmax(0,1.4fr)] xl:grid-cols-[225px_minmax(0,0.95fr)_minmax(0,1.45fr)] gap-4 md:gap-8 lg:gap-10 items-center content-center">
          {/* Top bar on phone & medium tablet; stationary left vertical rail on desktop */}
          <div className="order-1 md:col-span-12 lg:col-span-1">
            <ChapterProgress
              stages={stages}
              activeIndex={activeIndex}
              scrollProgress={scrollProgress}
              onSelectChapter={scrollToStep}
            />
          </div>

          {/* Borderless WebGL 3D photo + random particle dispersion stage */}
          <div className="order-2 md:order-3 md:col-span-6 lg:col-span-1 h-[32vh] sm:h-[36vh] md:h-[48vh] lg:h-[74vh] xl:h-[78vh] w-full">
            <PinnedVisualStage
              stages={stages}
              activeStage={activeStage}
              progressRef={progressRef}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              steepClock={steepClock}
            />
          </div>

          {/* Responsive archival typography & monospaced specs */}
          <div className="order-3 md:order-2 md:col-span-6 lg:col-span-1 flex flex-col justify-between md:h-[48vh] lg:h-[68vh] xl:h-[72vh]">
            <ChapterTransition
              stages={stages}
              activeIndex={activeIndex}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
