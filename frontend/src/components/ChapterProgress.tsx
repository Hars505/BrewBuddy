import type { JourneyStage } from "../types/storefront";

interface ChapterProgressProps {
  stages: JourneyStage[];
  activeIndex: number;
  /** Continuous scroll progress 0.0 -> 4.0 driven 1:1 by ScrollTrigger. */
  scrollProgress: number;
  onSelectChapter: (index: number) => void;
}

const STEP_HINTS = [
  "Small-batch drum roast",
  "Coarse burr grind",
  "16-hour cold steep",
  "Fine slow-drip filter",
  "UV amber bottling",
];

/**
 * Unconstrained continuous chapter progress rail:
 * - Desktop (>= 1024px): Stationary vertical track filling pixel-by-pixel top-to-bottom as you scroll.
 * - Tablet & Mobile (< 1024px): Horizontal step progression strip filling smoothly left-to-right as you scroll.
 */
export function ChapterProgress({
  stages,
  activeIndex,
  scrollProgress,
  onSelectChapter,
}: ChapterProgressProps) {
  if (stages.length === 0) return null;

  const maxStep = Math.max(1, stages.length - 1);
  const overallFill = Math.max(0, Math.min(1, scrollProgress / maxStep));

  return (
    <div aria-label="Brewing stages progress">
      {/* Mobile & Medium Tablet horizontal continuous progress bar (< 1024px) */}
      <div className="lg:hidden pb-2 sm:pb-3">
        <div className="relative flex items-center justify-between gap-2 md:gap-4 pb-2.5">
          {stages.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectChapter(idx)}
                aria-current={isActive ? "step" : undefined}
                className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#9C6441]"
              >
                <span
                  className={`block font-mono text-[9px] sm:text-[10px] md:text-[11px] tracking-[0.12em] uppercase transition-colors duration-150 ${
                    isActive
                      ? "text-[#F3EBDD]"
                      : isPast
                        ? "text-[#D7C1A5]/85"
                        : "text-[#D7C1A5]/45"
                  }`}
                >
                  {stage.number} {stage.label}
                </span>
              </button>
            );
          })}
          {/* Continuous scroll-linked horizontal track */}
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-[#D7C1A5]/15 overflow-hidden">
            <div
              style={{ transform: `scaleX(${Math.max(0.03, overallFill)})` }}
              className="h-full w-full bg-gradient-to-r from-[#9C6441] to-[#F3EBDD] origin-left"
            />
          </div>
        </div>
      </div>

      {/* Desktop stationary top-to-bottom continuous progress rail (>= 1024px) */}
      <nav className="hidden lg:block relative pl-7 py-2 select-none" aria-label="Process steps">
        {/* Continuous stationary vertical track filled 1:1 with scroll progress */}
        <div
          aria-hidden="true"
          className="absolute left-[11px] top-[18px] bottom-[18px] w-[1.5px] bg-[#D7C1A5]/16 overflow-hidden"
        >
          <div
            style={{ transform: `scaleY(${overallFill})` }}
            className="w-full h-full bg-gradient-to-b from-[#9C6441] via-[#D7C1A5] to-[#F3EBDD] origin-top"
          />
        </div>

        <ul className="space-y-6 xl:space-y-7">
          {stages.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const isCompleted = scrollProgress >= idx + 0.5;
            // Live horizontal bar fills smoothly from 0 -> 1 as scroll traverses this stage
            const stepLocalFill =
              scrollProgress >= idx
                ? 1
                : Math.max(0, Math.min(1, scrollProgress - (idx - 1)));

            return (
              <li key={stage.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] top-[7px] w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-150 ${
                    isActive
                      ? "bg-[#1D110B] ring-2 ring-[#9C6441] shadow-[0_0_12px_rgba(156,100,65,0.65)]"
                      : isCompleted
                        ? "bg-[#9C6441]"
                        : "bg-[#3A2419]"
                  }`}
                >
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#F3EBDD]" />}
                </span>

                <button
                  type="button"
                  onClick={() => onSelectChapter(idx)}
                  aria-current={isActive ? "step" : undefined}
                  className="group w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={`font-mono text-[10px] tracking-[0.16em] ${
                        isActive
                          ? "text-[#9C6441]"
                          : isCompleted
                            ? "text-[#D7C1A5]/80"
                            : "text-[#D7C1A5]/38 group-hover:text-[#D7C1A5]/70"
                      }`}
                    >
                      {stage.number}
                    </span>
                    <span
                      className={`font-display text-xl xl:text-2xl tracking-[-0.01em] ${
                        isActive
                          ? "text-[#F3EBDD]"
                          : isCompleted
                            ? "text-[#D7C1A5]/82"
                            : "text-[#D7C1A5]/44 group-hover:text-[#D7C1A5]/75"
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>

                  {/* Continuous live underline bar tied to scroll */}
                  <div className="mt-1.5 h-[1px] w-full max-w-[155px] bg-[#D7C1A5]/10 overflow-hidden">
                    <div
                      style={{ transform: `scaleX(${stepLocalFill})` }}
                      className={`h-full w-full origin-left ${
                        isActive ? "bg-[#9C6441]" : "bg-[#D7C1A5]/45"
                      }`}
                    />
                  </div>

                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      isActive ? "text-[#D7C1A5]/78" : "text-[#D7C1A5]/40"
                    }`}
                  >
                    {STEP_HINTS[idx] ?? stage.chapterLabel}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
