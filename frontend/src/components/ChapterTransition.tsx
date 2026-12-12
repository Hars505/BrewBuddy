import { useEffect, useRef, useState } from "react";
import type { JourneyStage } from "../types/storefront";
import { ensureGsap } from "../utils/gsapSetup";
import { ChapterContent } from "./ChapterContent";

interface ChapterTransitionProps {
  stages: JourneyStage[];
  activeIndex: number;
  reducedMotion: boolean;
}

/**
 * Independent text choreography controller: fades/shifts out outgoing label ->
 * heading -> body cleanly, then enters incoming label -> vertical headline ->
 * description -> technical metadata last.
 */
export function ChapterTransition({ stages, activeIndex, reducedMotion }: ChapterTransitionProps) {
  const [displayedIndex, setDisplayedIndex] = useState(activeIndex);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      setDisplayedIndex(activeIndex);
      return;
    }

    if (reducedMotion) {
      setDisplayedIndex(activeIndex);
      return;
    }

    const { gsap } = ensureGsap();
    const els = [labelRef.current, headingRef.current, bodyRef.current, metaRef.current].filter(Boolean);
    gsap.killTweensOf(els);

    const tl = gsap.timeline();
    tl.to([labelRef.current, headingRef.current, bodyRef.current, metaRef.current], {
      autoAlpha: 0,
      y: -10,
      duration: 0.14,
      stagger: 0.025,
      ease: "power2.in",
      onComplete: () => {
        setDisplayedIndex(activeIndex);
      },
    })
      .set(labelRef.current, { y: 8, autoAlpha: 0 })
      .set(headingRef.current, { y: 26, autoAlpha: 0 })
      .set(bodyRef.current, { y: 10, autoAlpha: 0 })
      .set(metaRef.current, { y: 8, autoAlpha: 0 })
      .to(labelRef.current, { autoAlpha: 1, y: 0, duration: 0.22, ease: "power2.out" })
      .to(headingRef.current, { autoAlpha: 1, y: 0, duration: 0.28, ease: "power3.out" }, "-=0.14")
      .to(bodyRef.current, { autoAlpha: 1, y: 0, duration: 0.22, ease: "power2.out" }, "-=0.16")
      .to(metaRef.current, { autoAlpha: 1, y: 0, duration: 0.24, ease: "power2.out" }, "-=0.12");

    return () => {
      tl.kill();
    };
  }, [activeIndex, reducedMotion]);

  const stage = stages[displayedIndex] ?? stages[0];
  if (!stage) return null;

  return (
    <ChapterContent
      stage={stage}
      refs={{ labelRef, headingRef, bodyRef, metaRef }}
    />
  );
}
