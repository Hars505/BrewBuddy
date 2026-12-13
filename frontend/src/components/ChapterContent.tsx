import type { JourneyStage } from "../types/storefront";

interface ChapterContentProps {
  stage: JourneyStage;
  refs: {
    labelRef: React.RefObject<HTMLParagraphElement | null>;
    headingRef: React.RefObject<HTMLHeadingElement | null>;
    bodyRef: React.RefObject<HTMLParagraphElement | null>;
    metaRef: React.RefObject<HTMLDivElement | null>;
  };
}

/**
 * Borderless archival publication column:
 * tracked label -> bold 2-line serif heading -> concise copy ->
 * monospaced technical specs.
 */
export function ChapterContent({ stage, refs }: ChapterContentProps) {
  return (
    <div className="flex flex-col justify-between h-full py-1 lg:py-2">
      <div className="space-y-4">
        <p
          ref={refs.labelRef}
          className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#9C6441]"
        >
          {stage.chapterLabel}
        </p>

        <div className="overflow-hidden">
          <h2
            ref={refs.headingRef}
            className="font-display text-[30px] sm:text-[36px] md:text-[38px] lg:text-[46px] xl:text-[54px] 2xl:text-[58px] leading-[1.0] tracking-[-0.02em] font-semibold uppercase text-[#F3EBDD]"
          >
            <span className="block">{stage.headingLine1}</span>
            <span className="block text-[#D7C1A5]">{stage.headingLine2}</span>
          </h2>
        </div>

        <p
          ref={refs.bodyRef}
          className="text-xs sm:text-sm xl:text-[15px] text-[#D7C1A5]/82 leading-relaxed max-w-[38ch]"
        >
          {stage.detail}
        </p>
      </div>

      {/* Quiet monospaced metadata without boxed dividers */}
      <div ref={refs.metaRef} className="pt-5 lg:pt-8 space-y-2.5 font-mono text-[10px] sm:text-[11px] text-[#D7C1A5]/75">
        <div className="pt-2.5 flex items-center justify-between gap-4 border-t border-[#D7C1A5]/10">
          <span>{stage.metadata.row1Left}</span>
          <span className="text-right text-[#F3EBDD]">{stage.metadata.row1Right}</span>
        </div>
        <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#D7C1A5]/8">
          <span>{stage.metadata.row2Left}</span>
          <span className="text-right text-[#F3EBDD]">{stage.metadata.row2Right}</span>
        </div>
      </div>
    </div>
  );
}
