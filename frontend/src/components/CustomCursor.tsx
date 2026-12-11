import { useEffect, useState } from "react";

export function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hovering, setHovering] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia?.("(pointer: fine)").matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;

    setEnabled(true);

    function onMove(e: MouseEvent) {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      setHovering(Boolean(target?.closest("a, button, [role='tab']")));
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-[90] rounded-full border transition-[width,height,margin,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        hovering
          ? "w-10 h-10 -ml-5 -mt-5 border-[#40513D]/60 bg-[#40513D]/10"
          : "w-6 h-6 -ml-3 -mt-3 border-[#261E18]/30 bg-transparent"
      }`}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
    />
  );
}
