import { forwardRef } from "react";
import type { JourneyStage } from "../types/storefront";

interface FilterStageProps {
  stage: JourneyStage;
  isMobile?: boolean;
  
}

export const FilterStage = forwardRef<HTMLDivElement, FilterStageProps>(function FilterStage(
  { stage, isMobile = false },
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
        alt={stage.detail || "Slow cold brew droplets filtering through fine mesh into a clear glass decanter"}
        loading={isMobile ? "lazy" : "eager"}
        className="w-full h-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#261710] via-[#261710]/65 to-transparent"
      />

    </div>
  );
});
