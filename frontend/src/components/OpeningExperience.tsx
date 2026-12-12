import { useEffect, useRef, useState } from "react";
import type { LandingData } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";

interface OpeningExperienceProps {
  landing: LandingData;
}

/**
 * Opening editorial sequence: starts purely with roasted beans on sunlit wood
 * (no obstructing hero copy), fades in "From bean to bottle." on initial scroll,
 * then dissolves smoothly as Chapter 01 begins.
 */
export function OpeningExperience({ landing }: OpeningExperienceProps) {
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

      gsap.set(textRef.current, { autoAlpha: 0, y: 24 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.45,
        },
      });

      tl.to(hintRef.current, { autoAlpha: 0, duration: 0.14 }, 0)
        .to(textRef.current, { autoAlpha: 1, y: 0, duration: 0.28, ease: "power2.out" }, 0.05)
        .to(imageWrapRef.current, { scale: 1.05, yPercent: 2, duration: 0.9, ease: "none" }, 0)
        .to(textRef.current, { autoAlpha: 0, y: -24, duration: 0.28, ease: "power2.in" }, 0.65);
    }, trackRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={trackRef}
      aria-label="Opening coffee beans showcase"
      className={reducedMotion ? "relative bg-[#F3EBDD]" : "relative h-[185vh] bg-[#F3EBDD]"}
    >
      <div
        className={
          reducedMotion
            ? "relative min-h-[86svh] flex flex-col justify-between overflow-hidden"
            : "sticky top-0 h-[100svh] w-full overflow-hidden"
        }
      >
        <div ref={imageWrapRef} className="absolute inset-0 will-change-transform origin-bottom">
          <img
            src={landing.heroImageUrl}
            srcSet="/images/hero-beans-760.webp 760w, /images/hero-beans.webp 1280w"
            sizes="100vw"
            alt="Sunlit wooden board piled with roasted single-origin Chikmagalur Arabica coffee beans"
            className="w-full h-full object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#1D110B]/45"
          />
        </div>

        {/* Minimal archival statement that emerges & vanishes strictly on scroll */}
        <div
          ref={textRef}
          style={reducedMotion ? undefined : { opacity: 0, visibility: "hidden" }}
          className="relative z-10 max-w-[900px] mx-auto px-4 sm:px-8 pt-24 sm:pt-28 text-center pointer-events-none"
        >
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-[#542F20] mb-3">
            ARCHIVE VOL. 01 // SINGLE-ORIGIN CHIKMAGALUR
          </p>
          <h1 className="font-display text-[48px] sm:text-[72px] lg:text-[86px] leading-[1.0] tracking-[-0.025em] font-normal text-[#261710]">
            {landing.heroHeadlineLead}{" "}
            <em className="italic font-normal text-[#9C6441]">{landing.heroHeadlineAccent}</em>{" "}
            {landing.heroHeadlineTail}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#542F20] tracking-[-0.01em]">
            {landing.heroSubline}
          </p>
        </div>

        {!reducedMotion && (
          <div
            ref={hintRef}
            aria-hidden="true"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-[#F3EBDD]/90"
          >
            <div className="w-5 h-8 rounded-full border border-[#F3EBDD]/70 flex items-start justify-center p-1 bg-[#261710]/35">
              <span className="w-1 h-1.5 rounded-full bg-[#F3EBDD]" />
            </div>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#F3EBDD]/85">
              Scroll to unfold chapters
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
