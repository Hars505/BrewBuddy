import { useEffect, useRef, useState } from "react";
import type { LandingData } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";

interface HeroProps {
  landing: LandingData;
}

/**
 * Opening cinema frame: loads as pure sunlit coffee beans on a wooden board with
 * no visible copy; scrolling reveals "From bean to bottle." then gently dissolves
 * it away before entering Stage 01 Roast.
 */
export function Hero({ landing }: HeroProps) {
  const trackRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) return;

    const { gsap } = ensureGsap();
    const ctx = gsap.context(() => {
      if (!trackRef.current || !textRef.current || !imageWrapRef.current) return;

      gsap.set(textRef.current, { autoAlpha: 0, y: 28 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.45,
        },
      });

      // 0 -> 32%: headline emerges cleanly above the wooden board of beans
      tl.to(hintRef.current, { autoAlpha: 0, duration: 0.14 }, 0)
        .to(textRef.current, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0.04)
        .to(imageWrapRef.current, { scale: 1.05, yPercent: 2, duration: 0.9, ease: "none" }, 0)
        // 60 -> 96%: headline vanishes as the story pushes down into roasting
        .to(textRef.current, { autoAlpha: 0, y: -26, duration: 0.3, ease: "power2.in" }, 0.64);
    }, trackRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={trackRef}
      aria-label="Opening coffee beans showcase"
      className={reducedMotion ? "relative bg-[#F3EBDD]" : "relative h-[195vh] bg-[#F3EBDD]"}
    >
      <div
        className={
          reducedMotion
            ? "relative min-h-[88svh] flex flex-col justify-between overflow-hidden"
            : "sticky top-0 h-[100svh] w-full overflow-hidden"
        }
      >
        {/* Full-viewport studio photograph: roasted Arabica beans on wooden board */}
        <div
          ref={imageWrapRef}
          className="absolute inset-0 will-change-transform origin-bottom"
        >
          <img
            src={landing.heroImageUrl}
            srcSet="/images/hero-beans-760.webp 760w, /images/hero-beans.webp 1280w"
            sizes="100vw"
            alt="Sunlit wooden board piled with dark-roasted single-origin Chikmagalur Arabica coffee beans"
            className="w-full h-full object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#261710]/35"
          />
        </div>

        {/* Overlay headline — invisible at scroll=0 under normal motion; reveals & vanishes on scroll */}
        <div
          ref={textRef}
          style={reducedMotion ? undefined : { opacity: 0, visibility: "hidden" }}
          className="relative z-10 max-w-[900px] mx-auto px-4 sm:px-8 pt-20 sm:pt-24 text-center pointer-events-none"
        >
          <h1 className="font-display text-[48px] sm:text-[72px] lg:text-[88px] leading-[1.0] tracking-[-0.025em] font-normal text-[#261710]">
            {landing.heroHeadlineLead}{" "}
            <em className="italic font-normal text-[#9C6441]">{landing.heroHeadlineAccent}</em>{" "}
            {landing.heroHeadlineTail}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-[#542F20] tracking-[-0.01em]">
            {landing.heroSubline}
          </p>
        </div>

        {/* Scroll pill cue at bottom center of wooden board */}
        {!reducedMotion && (
          <div
            ref={hintRef}
            aria-hidden="true"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-[#F3EBDD]/90"
          >
            <div className="w-5 h-8 rounded-full border border-[#F3EBDD]/70 flex items-start justify-center p-1 bg-[#261710]/35">
              <span className="w-1 h-1.5 rounded-full bg-[#F3EBDD] animate-bounce" />
            </div>
            <span className="text-[10px] tracking-[0.2em] uppercase text-[#F3EBDD]/85">
              Scroll to roast
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
