import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import type { LandingData } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";

interface BrewingTimelineProps {
  landing: LandingData;
}

export function BrewingTimeline({ landing }: BrewingTimelineProps) {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 35%"],
  });

  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);
  const photoParallaxY = useTransform(scrollYProgress, [0, 1], [14, -14]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (latest < 0.35) setActiveIndex(0);
    else if (latest < 0.72) setActiveIndex(1);
    else setActiveIndex(2);
  });

  const activeStage = landing.processStages[activeIndex] ?? landing.processStages[0];

  return (
    <section
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
      className="border-b border-[#261E18]/12 py-16 sm:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2
            id="process-heading"
            className="font-display text-[34px] sm:text-[46px] leading-[1.08] tracking-[-0.02em] font-normal text-[#261E18]"
          >
            {landing.processHeadline}
          </h2>
          <span className="text-xs text-[#75695D] tabular-nums">03 · 16-hour journey</span>
        </div>

        {/* Desktop: Horizontal thin scroll-driven timeline */}
        <div className="hidden md:block space-y-8">
          <div className="relative h-px w-full bg-[#261E18]/15" aria-hidden="true">
            <motion.div
              style={{ scaleX: prefersReduced ? 1 : lineScaleX }}
              className="h-full w-full bg-[#40513D] origin-left"
            />
          </div>

          <div className="grid grid-cols-3 gap-8">
            {landing.processStages.map((stage, idx) => {
              const isActive = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-pressed={isActive}
                  className={`text-left transition-opacity duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#40513D] ${
                    isActive ? "opacity-100" : isPast ? "opacity-45 hover:opacity-75" : "opacity-65 hover:opacity-90"
                  }`}
                >
                  <p className="text-[11px] font-medium text-[#B66D42]">{stage.step}</p>
                  <p className="font-display text-2xl text-[#261E18] mt-1.5">{stage.title}</p>
                  <p className="text-xs text-[#75695D] mt-1.5 leading-relaxed">{stage.detail}</p>
                </button>
              );
            })}
          </div>

          {activeStage && (
            <div className="grid grid-cols-12 gap-8 items-center pt-4">
              <div className="col-span-7 overflow-hidden bg-[#EAE2D4] aspect-[3/2]">
                <motion.div
                  style={{ y: prefersReduced ? 0 : photoParallaxY }}
                  className="w-full h-full"
                >
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={activeStage.id}
                      src={activeStage.imageUrl}
                      alt={`${activeStage.step}: ${activeStage.title}`}
                      width={720}
                      height={480}
                      initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReduced ? undefined : { opacity: 0 }}
                      transition={CROSSFADE_TRANSITION}
                      className="w-full h-full object-cover"
                    />
                  </AnimatePresence>
                </motion.div>
              </div>
              <div className="col-span-5 min-h-[110px] flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStage.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                    transition={CROSSFADE_TRANSITION}
                    className="space-y-2"
                  >
                    <p className="text-xs font-medium text-[#40513D]">{activeStage.step}</p>
                    <p className="font-display text-3xl text-[#261E18] leading-snug">
                      {activeStage.title}
                    </p>
                    <p className="text-sm text-[#75695D] leading-relaxed">{activeStage.detail}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>

        {/* Mobile: Vertically arranged natural sequence */}
        <ol className="md:hidden space-y-10 border-l border-[#261E18]/15 pl-5">
          {landing.processStages.map((stage) => (
            <motion.li
              key={stage.id}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={CROSSFADE_TRANSITION}
              className="space-y-3"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-[#B66D42]">{stage.step}</p>
                <h3 className="font-display text-2xl text-[#261E18]">{stage.title}</h3>
                <p className="text-xs text-[#75695D] leading-relaxed">{stage.detail}</p>
              </div>
              <div className="overflow-hidden bg-[#EAE2D4] aspect-[3/2]">
                <img
                  src={stage.imageUrl}
                  alt={stage.title}
                  width={720}
                  height={480}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
