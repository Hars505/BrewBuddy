import Lenis from "lenis";
import { useCallback, useEffect, useRef, useState } from "react";
import type { JourneyStage } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";
import { ChapterProgress } from "./ChapterProgress";
import { ChapterTransition } from "./ChapterTransition";
import { PinnedVisualStage } from "./PinnedVisualStage";

interface StorytellingContainerProps {
  stages: JourneyStage[];
  onChapterStateChange?: (state: { activeIndex: number; progress: number; inView: boolean }) => void;
  registerScrollToChapter?: (fn: (idx: number) => void) => void;
}

/**
 * Long-scroll storytelling container syncing Lenis + GSAP ScrollTrigger + capture-phase
 * single-scroll step progression across 5 borderless full-color WebGL chapters so particles
 * always complete their swirl and align flush onto the target photograph.
 */
export function StorytellingContainer({
  stages,
  onChapterStateChange,
  registerScrollToChapter,
}: StorytellingContainerProps) {
  const containerRef = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const progressRef = useRef(0);
  const targetStepRef = useRef(0);
  const stepLockUntilRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const idleSnapTimerRef = useRef<number | null>(null);
  const progressTweenRef = useRef<ReturnType<ReturnType<typeof ensureGsap>["gsap"]["to"]> | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [steepClock, setSteepClock] = useState("16:00 HOURS");
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const maxStep = Math.max(0, stages.length - 1);

  const goToStep = useCallback(
    (rawIdx: number, duration = 2.15, lockWheel = true) => {
      const idx = Math.max(0, Math.min(maxStep, rawIdx));
      const el = containerRef.current;
      const { gsap } = ensureGsap();

      targetStepRef.current = idx;
      if (lockWheel) {
        stepLockUntilRef.current = performance.now() + 1600;
      }
      setActiveIndex(idx);
      onChapterStateChange?.({ activeIndex: idx, progress: idx, inView: true });

      // Deterministically sweep 3D particle morph straight onto exact aligned integer step
      progressTweenRef.current?.kill();
      progressTweenRef.current = gsap.to(progressRef, {
        current: idx,
        duration,
        ease: "sine.inOut",
      });

      // Animate 00:00 -> 16:00 HOURS on Stage 03 Steep
      if (idx === 2) {
        const counter = { mins: 0 };
        gsap.to(counter, {
          mins: 16 * 60,
          duration: 1.65,
          ease: "power2.out",
          onUpdate: () => {
            const total = Math.round(counter.mins);
            const hh = String(Math.floor(total / 60)).padStart(2, "0");
            const mm = String(total % 60).padStart(2, "0");
            setSteepClock(`${hh}:${mm} HOURS`);
          },
        });
      }

      if (el) {
        const top = window.scrollY + el.getBoundingClientRect().top;
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const targetY = top + (maxStep > 0 ? idx / maxStep : 0) * scrollable;
        isProgrammaticScrollRef.current = true;

        if (lenisRef.current) {
          lenisRef.current.scrollTo(targetY, {
            duration: 1.8,
            onComplete: () => {
              isProgrammaticScrollRef.current = false;
            },
          });
          window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 1880);
        } else {
          window.scrollTo({ top: targetY, behavior: "smooth" });
          window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 720);
        }
      }
    },
    [maxStep, onChapterStateChange],
  );

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 992);
    check();
    window.addEventListener("resize", check);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);

    const { gsap, ScrollTrigger } = ensureGsap();

    let lenis: Lenis | null = null;
    let rafCb: ((time: number) => void) | null = null;

    if (!mq.matches) {
      lenis = new Lenis({
        duration: 1.0,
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
      onEnter: () => {
        if (isProgrammaticScrollRef.current) return;
        targetStepRef.current = 0;
        progressTweenRef.current?.kill();
        progressRef.current = 0;
        setActiveIndex(0);
        onChapterStateChange?.({ activeIndex: 0, progress: 0, inView: true });
      },
      onEnterBack: () => {
        if (isProgrammaticScrollRef.current) return;
        targetStepRef.current = maxStep;
        progressTweenRef.current?.kill();
        progressRef.current = maxStep;
        setActiveIndex(maxStep);
        onChapterStateChange?.({ activeIndex: maxStep, progress: maxStep, inView: true });
      },
      onLeave: () => onChapterStateChange?.({ activeIndex: maxStep, progress: maxStep, inView: false }),
      onLeaveBack: () => onChapterStateChange?.({ activeIndex: 0, progress: 0, inView: false }),
      onUpdate: (self) => {
        if (isProgrammaticScrollRef.current) return;
        const rawScaled = self.progress * maxStep;
        const nearestIdx = Math.min(maxStep, Math.max(0, Math.round(rawScaled)));
        if (nearestIdx !== targetStepRef.current) {
          targetStepRef.current = nearestIdx;
          setActiveIndex(nearestIdx);
          if (!mq.matches) {
            progressTweenRef.current?.kill();
            progressTweenRef.current = gsap.to(progressRef, {
              current: nearestIdx,
              duration: 0.78,
              ease: "sine.inOut",
            });
          } else {
            progressRef.current = nearestIdx;
          }
          onChapterStateChange?.({
            activeIndex: nearestIdx,
            progress: nearestIdx,
            inView: self.isActive,
          });
        }
        // Debounced snap after scrollbar drag so external scrolling always settles aligned
        if (idleSnapTimerRef.current !== null) {
          window.clearTimeout(idleSnapTimerRef.current);
        }
        if (self.isActive && !mq.matches && Math.abs(rawScaled - nearestIdx) > 0.08) {
          idleSnapTimerRef.current = window.setTimeout(() => {
            goToStep(nearestIdx, 0.65, false);
          }, 160);
        }
      },
    });

    // Ensure trigger bounds match post-mount layout height
    const refreshId = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    if (registerScrollToChapter) {
      registerScrollToChapter((idx: number) => goToStep(idx));
    }

    // Capture-phase wheel & touch interception runs BEFORE Lenis so 1 scroll steps cleanly by 1 chapter
    let touchStartY = 0;
    const isPinnedZone = () => {
      const el = containerRef.current;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.top <= 12 && r.bottom >= window.innerHeight - 12;
    };

    const onWheel = (e: WheelEvent) => {
      if (mq.matches || !isPinnedZone()) return;
      if (Math.abs(e.deltaY) < 12) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const cur = targetStepRef.current;
      // Seamless boundary exit upward from Stage 01 or downward past Stage 05
      if ((dir < 0 && cur <= 0) || (dir > 0 && cur >= maxStep)) return;

      e.preventDefault();
      e.stopPropagation();
      if (performance.now() < stepLockUntilRef.current) return;
      goToStep(cur + dir);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (mq.matches || !isPinnedZone()) return;
      const dy = touchStartY - (e.touches[0]?.clientY ?? touchStartY);
      if (Math.abs(dy) < 28) return;
      const dir = dy > 0 ? 1 : -1;
      const cur = targetStepRef.current;
      if ((dir < 0 && cur <= 0) || (dir > 0 && cur >= maxStep)) return;

      e.preventDefault();
      e.stopPropagation();
      if (performance.now() < stepLockUntilRef.current) return;
      goToStep(cur + dir);
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });

    return () => {
      window.cancelAnimationFrame(refreshId);
      if (idleSnapTimerRef.current !== null) window.clearTimeout(idleSnapTimerRef.current);
      window.removeEventListener("resize", check);
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("touchstart", onTouchStart, { capture: true });
      window.removeEventListener("touchmove", onTouchMove, { capture: true });
      progressTweenRef.current?.kill();
      st.kill();
      if (rafCb) gsap.ticker.remove(rafCb);
      delete (window as unknown as { __dailyBrewLenis?: Lenis }).__dailyBrewLenis;
      lenis?.destroy();
    };
  }, [stages.length, maxStep, goToStep]);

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
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-24 sm:pt-28 lg:pt-30 pb-20 lg:pb-10 h-full grid grid-cols-1 lg:grid-cols-[210px_minmax(0,0.9fr)_minmax(0,1.35fr)] gap-4 lg:gap-10 items-center">
          {/* Stationary borderless step progress bar */}
          <div className="order-1">
            <ChapterProgress
              stages={stages}
              activeIndex={activeIndex}
              onSelectChapter={(idx) => goToStep(idx)}
            />
          </div>

          {/* Borderless 3D full-color studio photography + particle morph stage */}
          <div className="order-2 lg:order-3 h-[33vh] sm:h-[38vh] lg:h-[72vh] w-full">
            <PinnedVisualStage
              stages={stages}
              activeStage={activeStage}
              progressRef={progressRef}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              steepClock={steepClock}
            />
          </div>

          {/* Independent typographic choreography */}
          <div className="order-3 lg:order-2 flex flex-col justify-between lg:h-[68vh]">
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
