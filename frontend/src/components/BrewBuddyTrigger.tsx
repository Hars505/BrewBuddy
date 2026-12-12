import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BrewBuddyTriggerProps {
  onOpenChat: (initialQuestion?: string) => void;
}

const CURIOSITY_PROMPTS = [
  "Does Hazelnut have sugar or nuts?",
  "Track my order DB10231 live",
  "How much caffeine vs. instant?",
  "cold brew kitne din chalega?",
];

/**
 * Captivating bottom-right Brew Buddy AI concierge dock replacing the subtle white icon:
 * clearly signals AI capability and rotates real curiosity prompts visitors can click in 1 tap.
 */
export function BrewBuddyTrigger({ onOpenChat }: BrewBuddyTriggerProps) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [teaserDismissed, setTeaserDismissed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) return;

    const timer = window.setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % CURIOSITY_PROMPTS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const currentPrompt = CURIOSITY_PROMPTS[promptIndex] ?? CURIOSITY_PROMPTS[0];

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]">
      {!teaserDismissed && (
        <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#FBF7F0]/95 backdrop-blur-md border border-[#261710]/20 shadow-[0_10px_28px_rgba(38,23,16,0.18)] pl-3.5 pr-1.5 py-1.5">
          <button
            type="button"
            onClick={() => onOpenChat(currentPrompt)}
            className="inline-flex items-center gap-1.5 text-left text-[11px] sm:text-xs text-[#261710] hover:text-[#9C6441] transition-colors"
            title="Tap to ask Brew Buddy AI immediately"
          >
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#9C6441] shrink-0">
              Try AI
            </span>
            <span className={reducedMotion ? "truncate max-w-[200px]" : "truncate max-w-[215px] transition-opacity duration-300"}>
              “{currentPrompt}”
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9C6441] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setTeaserDismissed(true)}
            aria-label="Hide AI prompt teaser"
            className="p-1 rounded-full text-[#542F20]/60 hover:text-[#261710] hover:bg-[#D7C1A5]/30 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => onOpenChat()}
        aria-label="Ask Brew Buddy AI coffee assistant"
        className="group inline-flex items-center gap-2.5 rounded-full bg-[#261710] hover:bg-[#2B3B27] text-[#F3EBDD] border border-[#D7C1A5]/30 shadow-[0_12px_30px_rgba(38,23,16,0.3)] pl-3.5 pr-4 py-2.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9C6441]"
      >
        <span className="w-6 h-6 rounded-full bg-[#9C6441] text-[#F3EBDD] flex items-center justify-center shrink-0">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="text-left leading-none">
          <span className="flex items-center gap-1.5">
            <span className="text-xs font-medium tracking-[0.01em]">Ask Brew Buddy</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[#D7C1A5]/20 text-[#D7C1A5]">
              AI
            </span>
          </span>
          <span className="hidden sm:block text-[10px] text-[#D7C1A5]/80 mt-0.5">
            Brew guide · Orders · Allergens
          </span>
        </span>
      </button>
    </div>
  );
}
