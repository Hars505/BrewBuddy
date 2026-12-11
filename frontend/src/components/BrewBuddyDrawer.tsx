import { AnimatePresence, motion } from "framer-motion";
import { Send, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { ChatResponse, RegionCode } from "../types/storefront";
import { DRAWER_TRANSITION } from "../utils/motion";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  meta?: ChatResponse;
}

interface BrewBuddyDrawerProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  region: RegionCode;
}

const BASELINE_AVG_COST_INR = 0.1976;

const SAMPLE_PROMPTS_BY_REGION: Record<RegionCode, string[]> = {
  IN: [
    "How long does cold brew last?",
    "cold brew kitne din chalega?",
    "Where is my order?",
  ],
  AE: [
    "What is the price of Classic Cold Brew?",
    "Where is my order?",
    "How long does cold brew last?",
  ],
};

export function BrewBuddyDrawer({ open, onOpenChange, region }: BrewBuddyDrawerProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask Brew Buddy about storage, brewing, caffeine, offers, or order status.",
    },
  ]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const replyMetas = messages.flatMap((m) => (m.meta ? [m.meta] : []));
  const totalSpentInr = replyMetas.reduce((acc, m) => acc + m.cost_inr, 0);
  const savedInr = Math.max(0, replyMetas.length * BASELINE_AVG_COST_INR - totalSpentInr);

  async function submitQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, region }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: "error", text: data.error || "Could not reach Brew Buddy." },
        ]);
        return;
      }

      const chat = data as ChatResponse;
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: chat.answer, meta: chat },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "error", text: "Network error reaching /api/chat." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(input);
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brew-buddy-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={DRAWER_TRANSITION}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-[#1F1915]/25"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={DRAWER_TRANSITION}
            className="relative z-10 w-full max-w-[400px] h-full bg-[#F5EFE6] border-l border-[#E2D7C8] flex flex-col"
          >
            <header className="px-5 py-4 border-b border-[#E2D7C8] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 id="brew-buddy-title" className="font-display text-lg font-medium text-[#1F1915] truncate">
                  Brew Buddy ({region})
                </h2>
                {replyMetas.length > 0 && (
                  <p className="text-[11px] text-[#6D6259] tabular-nums mt-0.5 truncate">
                    {replyMetas.length} {replyMetas.length === 1 ? "reply" : "replies"} · ₹{totalSpentInr.toFixed(4)} spent · ₹{savedInr.toFixed(3)} saved vs baseline
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close Brew Buddy drawer"
                className="p-2 -mr-2 text-[#4A4039] hover:text-[#1F1915] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#464E39]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <div className="px-5 py-2.5 flex flex-wrap gap-1.5 border-b border-[#E2D7C8]">
              {SAMPLE_PROMPTS_BY_REGION[region].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void submitQuestion(q)}
                  disabled={loading}
                  className="text-[11px] px-2.5 py-1 border border-[#D9CEBF] bg-[#FAF6F0] text-[#4A4039] hover:border-[#1F1915] transition-colors duration-200 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            <div aria-live="polite" className="flex-1 overflow-y-auto px-5 py-4 space-y-3 overscroll-contain">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 text-xs leading-relaxed break-words ${
                      m.role === "user"
                        ? "bg-[#1F1915] text-[#FAF6F0]"
                        : m.role === "error"
                        ? "bg-[#F7E5DF] text-[#7D2B17] border border-[#DFB6AA]"
                        : "bg-[#FAF6F0] text-[#1F1915] border border-[#E2D7C8]"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.meta && (
                    <p className="mt-1 text-[10px] text-[#6D6259] tabular-nums break-words max-w-full">
                      {m.meta.route} · {m.meta.model} ·{" "}
                      {m.meta.input_tokens + m.meta.output_tokens} tok · ₹
                      {m.meta.cost_inr.toFixed(4)}
                    </p>
                  )}
                </div>
              ))}
              {loading && <p className="text-xs text-[#6D6259]">Checking…</p>}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-4 border-t border-[#E2D7C8] bg-[#FAF6F0] flex items-center gap-2"
            >
              <label htmlFor="brew-buddy-input" className="sr-only">
                Ask Brew Buddy
              </label>
              <input
                id="brew-buddy-input"
                name="question"
                type="text"
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about storage, brewing, orders…"
                className="flex-1 min-w-0 min-h-[42px] px-3 bg-[#F5EFE6] border border-[#D9CEBF] text-sm text-[#1F1915] placeholder:text-[#7A6E65] focus-visible:outline-2 focus-visible:outline-[#464E39]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send question"
                className="min-w-[42px] min-h-[42px] bg-[#464E39] hover:bg-[#383F2D] disabled:opacity-50 text-[#FAF6F0] flex items-center justify-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#1F1915]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
