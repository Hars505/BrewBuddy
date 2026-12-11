import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { EDITORIAL_EASE } from "../utils/motion";

export function Preloader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => !prefersReduced);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (prefersReduced) {
      setVisible(false);
      return;
    }

    const start = performance.now();
    const duration = 900;
    let rafId = 0;

    function tick(now: number) {
      const p = Math.min(1, (now - start) / duration);
      setPct(Math.round(p * 100));
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => setVisible(false), 160);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReduced]);

  const fillY = 120 - (pct / 100) * 135;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Loading Daily Brew"
          initial={{ y: 0 }}
          exit={{ y: "-122%" }}
          transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[100] bg-[#261E18] text-[#F3EEE5] grid place-items-center px-6 cursor-pointer select-none"
        >
          {/* Curved bottom curtain tail */}
          <div
            aria-hidden="true"
            className="absolute top-full -left-[10%] -right-[10%] h-[14vh] bg-[#261E18] rounded-b-[50%]"
          />

          <div className="w-full max-w-[520px]">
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
                stroke="#F3EEE5"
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
                fill="#F3EEE5"
                mask="url(#daily-brew-wave-mask)"
              >
                Daily Brew
              </text>
            </svg>
          </div>

          <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between text-xs text-[#C9BEB2]">
            <span className="tracking-[0.14em] uppercase">Chikmagalur · 16h Steep</span>
            <span className="font-display text-4xl sm:text-5xl text-[#F3EEE5] tabular-nums leading-none">
              {String(pct).padStart(2, "0")}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
