import { forwardRef } from "react";
import type { JourneyStage } from "../types/storefront";

interface SteepStageProps {
  stage: JourneyStage;
  isMobile?: boolean;
  clockLabel?: string;
}

export const SteepStage = forwardRef<HTMLDivElement, SteepStageProps>(function SteepStage(
  { stage, isMobile = false, clockLabel },
  ref,
) {
  return (
    <div
      ref={ref}
      className={isMobile ? "relative overflow-hidden aspect-[4/3] bg-[#261710]" : "absolute inset-0 bg-[#261710]"}
    >
      <img
        src={stage.imageUrl}
        srcSet={`${stage.imageSmallUrl} 760w, ${stage.imageUrl} 1280w`}
        sizes={isMobile ? "100vw" : "68vw"}
        alt={stage.detail || "Coarse coffee grounds blooming inside chilled RO water in a glass vessel"}
        loading={isMobile ? "lazy" : "eager"}
        className="w-full h-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#261710] via-[#261710]/65 to-transparent"
      />
      {clockLabel && (
        <div className="absolute bottom-8 right-6 sm:bottom-12 sm:right-12 z-20 bg-[#261710]/85 backdrop-blur-sm border border-[#D7C1A5]/25 px-5 py-3.5 text-right">
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#D7C1A5]/80">
            Visual Extraction Cycle
          </p>
          <p className="font-display text-3xl sm:text-4xl text-[#F3EBDD] tabular-nums mt-0.5">
            {clockLabel}
          </p>
        </div>
      )}
    </div>
  );
});
