import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { Flame, GlassWater, Snowflake } from "lucide-react";
import { useRef, useState } from "react";
import type { LandingData } from "../types/storefront";
import { CROSSFADE_TRANSITION } from "../utils/motion";

interface BrewingTimelineProps {
  landing: LandingData;
}

const STAGE_ICONS = [Flame, Snowflake, GlassWater] as const;

export function BrewingTimeline({ landing }: BrewingTimelineProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(1);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 35%"],
  });

  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0.08, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (latest < 0.34) setActiveIndex(0);
    else if (latest < 0.72) setActiveIndex(1);
    else setActiveIndex(2);
  });

  const activeStage = landing.processStages[activeIndex] ?? landing.processStages[0];

  return (
    <section
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
      className="border-b border-[#E2D7C8] py-12 sm:py-16"
    >
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5">
            <h2
              id="process-heading"
              className="font-display text-[32px] sm:text-[40px] leading-[1.08] tracking-[-0.02em] font-medium text-[#1F1915] whitespace-pre-line"
            >
              {landing.processTitle}
            </h2>
          </div>

          {/* Horizontal scroll-filled timeline */}
          <div className="md:col-span-7">
            <div className="relative pt-2">
              <div className="relative h-px w-full bg-[#D9CEBF] top-6" aria-hidden="true">
                <motion.div
                  style={{ scaleX: lineScaleX }}
                  className="h-full w-full bg-[#1F1915] origin-left"
                />
              </div>

              <div className="relative grid grid-cols-3 gap-2">
                {landing.processStages.map((stage, idx) => {
                  const Icon = STAGE_ICONS[idx] ?? Snowflake;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-pressed={active}
                      className="group flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#464E39]"
                    >
                      <span
                        className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                          active
                            ? "bg-[#EAE0D0] border-[#1F1915] text-[#1F1915]"
                            : "bg-[#F5EFE6] border-[#D9CEBF] text-[#6D6259] group-hover:border-[#8C7E72]"
                        }`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span
                        className={`mt-2 w-1.5 h-1.5 rounded-full transition-opacity duration-200 ${
                          active ? "bg-[#C86D3B] opacity-100" : "opacity-0"
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`mt-1 text-xs sm:text-sm transition-colors duration-200 ${
                          active ? "font-semibold text-[#1F1915]" : "text-[#6D6259]"
                        }`}
                      >
                        {stage.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Crossfading stage photograph & caption in fixed dimensions */}
        {activeStage && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-2">
            <div className="md:col-span-7 overflow-hidden bg-[#EDE4D6] aspect-[3/2]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeStage.id}
                  src={activeStage.imageUrl}
                  alt={activeStage.label}
                  width={720}
                  height={480}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={CROSSFADE_TRANSITION}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>
            </div>
            <div className="md:col-span-5 min-h-[84px] flex flex-col justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={CROSSFADE_TRANSITION}
                  className="space-y-2"
                >
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6D6259] font-medium">
                    {activeStage.label}
                  </p>
                  <p className="text-sm text-[#4A4039] leading-relaxed">
                    {activeStage.caption}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
