import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useMemo, useState } from "react";
import type { JourneyStage } from "../types/storefront";
import { PhotoParticleMorph } from "./PhotoParticleMorph";

interface PinnedVisualStageProps {
  stages: JourneyStage[];
  activeStage: JourneyStage;
  progressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  reducedMotion: boolean;
  steepClock?: string;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Borderless Three.js WebGL stage displaying real chapter photographs in 3D relief
 * that swirl cleanly in full-color particles between steps and settle aligned.
 */
export function PinnedVisualStage({
  stages,
  activeStage,
  progressRef,
  isMobile,
  reducedMotion,
  steepClock,
}: PinnedVisualStageProps) {
  const [canWebGL, setCanWebGL] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setCanWebGL(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch {
      setCanWebGL(false);
    }
  }, []);

  const imageUrls = useMemo(
    () => stages.map((s) => (isMobile ? s.imageSmallUrl : s.imageUrl)),
    [stages, isMobile],
  );

  const fallbackView = (
    <img
      src={isMobile ? activeStage.imageSmallUrl : activeStage.imageUrl}
      alt={activeStage.detail}
      className="w-full h-full object-cover mix-blend-lighten"
    />
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-transparent">
      {canWebGL && !reducedMotion ? (
        <WebGLErrorBoundary fallback={fallbackView}>
          <Canvas
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            camera={{ position: [0, 0, isMobile ? 4.85 : 4.25], fov: 40 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            className="w-full h-full"
          >
            <PhotoParticleMorph
              imageUrls={imageUrls}
              progressRef={progressRef}
              cols={isMobile ? 112 : 176}
              rows={isMobile ? 84 : 132}
              reducedMotion={reducedMotion}
            />
          </Canvas>
        </WebGLErrorBoundary>
      ) : (
        fallbackView
      )}

      {/* Quiet borderless caption / synced 16:00 HOURS readout */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 z-20 text-left pointer-events-none">
        {activeStage.id === "steep" && steepClock ? (
          <div className="drop-shadow-[0_2px_10px_rgba(29,17,11,0.9)]">
            <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#D7C1A5]/85">
              Visual Extraction Cycle
            </p>
            <p className="font-display text-2xl sm:text-3xl text-[#F3EBDD] tabular-nums mt-0.5">
              {steepClock}
            </p>
          </div>
        ) : (
          <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#F3EBDD]/80 drop-shadow-[0_2px_8px_rgba(29,17,11,0.9)]">
            {activeStage.number} · {activeStage.label}
          </span>
        )}
      </div>
    </div>
  );
}
