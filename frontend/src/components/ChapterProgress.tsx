import type { JourneyStage } from "../types/storefront";

interface ChapterProgressProps {
  stages: JourneyStage[];
  activeIndex: number;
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
 * Stationary borderless step progress rail:
 * - Desktop: Vertical rail fixed on the left that fills smoothly top-to-bottom from
 *   01 Roast through 05 Bottle, with each active step filling a sleek horizontal bar.
 * - Mobile: Borderless horizontal step progression above the stage.
 */
export function ChapterProgress({
  stages,
  activeIndex,
  onSelectChapter,
}: ChapterProgressProps) {
  if (stages.length === 0) return null;

  const fillRatio = stages.length > 1 ? activeIndex / (stages.length - 1) : 0;

  return (
    <div aria-label="Brewing stages progress">
      {/* Mobile borderless top-bar strip */}
      <div className="lg:hidden pb-3">
        <div className="relative flex items-center justify-between gap-2 pb-2">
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
                  className={`block font-mono text-[9px] tracking-[0.14em] uppercase transition-colors duration-300 ${
                    isActive
                      ? "text-[#F3EBDD]"
                      : isPast
                        ? "text-[#D7C1A5]/80"
                        : "text-[#D7C1A5]/40"
                  }`}
                >
                  {stage.number} {stage.label}
                </span>
              </button>
            );
          })}
          {/* Stationary horizontal fill rail on mobile */}
          <div className="absolute bottom-0 inset-x-0 h-[1.5px] bg-[#D7C1A5]/15 overflow-hidden">
            <div
              style={{ transform: `scaleX(${Math.max(0.08, fillRatio)})` }}
              className="h-full w-full bg-gradient-to-r from-[#9C6441] to-[#F3EBDD] origin-left transition-transform duration-[1500ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </div>
        </div>
      </div>

      {/* Desktop stationary top-to-bottom progress rail */}
      <nav className="hidden lg:block relative pl-7 py-2 select-none" aria-label="Process steps">
        {/* Continuous stationary vertical track from step 01 dot center to step 05 dot center */}
        <div
          aria-hidden="true"
          className="absolute left-[11px] top-[18px] bottom-[18px] w-[1.5px] bg-[#D7C1A5]/16 overflow-hidden"
        >
          <div
            style={{ transform: `scaleY(${fillRatio})` }}
            className="w-full h-full bg-gradient-to-b from-[#9C6441] via-[#D7C1A5] to-[#F3EBDD] origin-top transition-transform duration-[1500ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        </div>

        <ul className="space-y-6">
          {stages.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const isCompleted = idx < activeIndex;
            const dotScale = isActive ? "scale-100" : isCompleted ? "scale-90" : "scale-75";

            return (
              <li key={stage.id} className="relative">
                {/* Node dot pinned directly onto the vertical rail */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] top-[7px] w-3 h-3 rounded-full flex items-center justify-center transition-all duration-500 ${dotScale} ${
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
                      className={`font-mono text-[10px] tracking-[0.16em] transition-colors duration-300 ${
                        isActive
                          ? "text-[#9C6441]"
                          : isCompleted
                            ? "text-[#D7C1A5]/75"
                            : "text-[#D7C1A5]/35 group-hover:text-[#D7C1A5]/70"
                      }`}
                    >
                      {stage.number}
                    </span>
                    <span
                      className={`font-display text-xl tracking-[-0.01em] transition-colors duration-300 ${
                        isActive
                          ? "text-[#F3EBDD]"
                          : isCompleted
                            ? "text-[#D7C1A5]/80"
                            : "text-[#D7C1A5]/42 group-hover:text-[#D7C1A5]/75"
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>

                  {/* Subtle horizontal fill underline per step */}
                  <div className="mt-1.5 h-[1px] w-full max-w-[140px] bg-[#D7C1A5]/10 overflow-hidden">
                    <div
                      style={{ transform: `scaleX(${isActive || isCompleted ? 1 : 0})` }}
                      className={`h-full w-full origin-left transition-transform duration-[1500ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive ? "bg-[#9C6441]" : "bg-[#D7C1A5]/45"
                      }`}
                    />
                  </div>

                  <p
                    className={`mt-1 text-[11px] leading-snug transition-all duration-300 ${
                      isActive ? "text-[#D7C1A5]/75 opacity-100" : "text-[#D7C1A5]/38 opacity-75"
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
