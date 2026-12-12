import { useEffect, useRef, useState } from "react";
import { ensureGsap } from "../utils/gsapSetup";

/**
 * Liquid-fill letterform & progress-bar preloader with curved bottom exit curtain,
 * matching the warm espresso & cream palette and automatically skipping under reduced motion.
 */
export function Preloader() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setDone(true);
      return;
    }

    const start = performance.now();
    const duration = 900;
    let rafId = 0;
    let dismissed = false;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      const el = wrapRef.current;
      if (!el) {
        setDone(true);
        return;
      }
      const { gsap } = ensureGsap();
      gsap.to(el, {
        yPercent: -122,
        duration: 0.65,
        ease: "power3.inOut",
        onComplete: () => setDone(true),
      });
    };

    function tick(now: number) {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      setPct(Math.round(p * 100));
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(dismiss, 140);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  if (done) return null;

  const fillY = 100 - (pct / 100) * 115;

  return (
    <div
      ref={wrapRef}
      role="status"
      aria-label="Loading Daily Brew"
      onClick={() => setDone(true)}
      className="fixed inset-0 z-[100] bg-[#261710] text-[#F3EBDD] grid place-items-center px-6 cursor-pointer select-none"
    >
      {/* Curved bottom curtain tail */}
      <div
        aria-hidden="true"
        className="absolute top-full -left-[10%] -right-[10%] h-[14vh] bg-[#261710] rounded-b-[50%]"
      />

      <div className="w-full max-w-[520px] space-y-6">
        <svg viewBox="0 0 600 120" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <mask id="daily-brew-wave-mask" maskUnits="userSpaceOnUse" x="0" y="-30" width="600" height="180">
              <g transform={`translate(0 ${fillY})`}>
                <path
                  className="preloader-wave"
                  d="M0 0 Q25 -12 50 0 T100 0 Q125 -12 150 0 T200 0 Q225 -12 250 0 T300 0 Q325 -12 350 0 T400 0 Q425 -12 450 0 T500 0 Q525 -12 550 0 T600 0 Q625 -12 650 0 T700 0 V200 H0 Z"
                  fill="#ffffff"
                />
              </g>
            </mask>
          </defs>

          <text
            x="300"
            y="88"
            textAnchor="middle"
            className="font-display"
            fontSize="82"
            fill="none"
            stroke="#F3EBDD"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          >
            Daily Brew
          </text>

          <text
            x="300"
            y="88"
            textAnchor="middle"
            className="font-display"
            fontSize="82"
            fill="#F3EBDD"
            mask="url(#daily-brew-wave-mask)"
          >
            Daily Brew
          </text>
        </svg>

        {/* Smooth filling progress bar */}
        <div className="max-w-[320px] mx-auto space-y-2">
          <div className="h-[4px] w-full bg-[#D7C1A5]/25 overflow-hidden rounded-full">
            <div
              style={{ transform: `scaleX(${pct / 100})` }}
              className="h-full w-full bg-gradient-to-r from-[#9C6441] to-[#D7C1A5] origin-left"
            />
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between text-xs text-[#D7C1A5]">
        <span className="font-mono tracking-[0.16em] uppercase">Chikmagalur · 16h Steep</span>
        <span className="font-display text-4xl sm:text-5xl text-[#F3EBDD] tabular-nums leading-none">
          {String(pct).padStart(2, "0")}%
        </span>
      </div>
    </div>
  );
}
