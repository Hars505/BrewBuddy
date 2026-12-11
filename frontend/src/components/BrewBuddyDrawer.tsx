import { Coffee, Send, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { ChatResponse, RegionCode } from "../types/storefront";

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
      text: "Hi! Ask Brew Buddy about storage, brewing, caffeine, offers, or order status.",
    },
  ]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const replyMetas = messages.flatMap((m) => (m.meta ? [m.meta] : []));
  const totalSpentInr = replyMetas.reduce((acc, m) => acc + m.cost_inr, 0);
  const baselineEstimateInr = replyMetas.length * BASELINE_AVG_COST_INR;
  const savedInr = Math.max(0, baselineEstimateInr - totalSpentInr);

  async function submitQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: question,
    };
    setMessages((prev) => [...prev, userMsg]);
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
          {
            id: `e-${Date.now()}`,
            role: "error",
            text: data.error || "Could not reach Brew Buddy right now. Try again.",
          },
        ]);
        return;
      }

      const chat = data as ChatResponse;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: chat.answer,
          meta: chat,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          text: "Network error reaching /api/chat. Start server.py on port 8000.",
        },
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
    <>
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Brew Buddy AI chat"
          className="fixed bottom-4 right-4 z-40 min-h-[48px] px-4 rounded-full bg-[#1C1410] hover:bg-[#32241D] text-[#FAF6F0] shadow-lg flex items-center gap-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B]"
        >
          <Coffee className="w-4 h-4 text-[#E69A6B]" aria-hidden="true" />
          <span>Brew Buddy</span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1410]/40 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brew-buddy-title"
        >
          <div className="w-full max-w-[430px] max-h-[82vh] bg-[#FAF6F0] border-t border-x border-[#E5D9CA] rounded-t-2xl shadow-2xl flex flex-col overscroll-contain">
            <header className="px-4 py-3 border-b border-[#E5D9CA] bg-[#F3ECE2] rounded-t-2xl flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4 shrink-0 text-[#C86D3B]" aria-hidden="true" />
                  <h2 id="brew-buddy-title" className="text-sm font-bold text-[#1C1410] truncate">
                    Brew Buddy ({region})
                  </h2>
                </div>
                {replyMetas.length > 0 && (
                  <p className="text-[10px] text-[#5C4D43] tabular-nums mt-0.5 truncate">
                    {replyMetas.length} {replyMetas.length === 1 ? "reply" : "replies"} · ₹{totalSpentInr.toFixed(4)} spent · ₹{savedInr.toFixed(3)} saved vs baseline
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close Brew Buddy drawer"
                className="w-9 h-9 shrink-0 rounded-full hover:bg-[#E5D9CA] flex items-center justify-center text-[#1C1410] focus-visible:outline-2 focus-visible:outline-[#C86D3B]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <div className="px-4 pt-2.5 pb-1 flex flex-wrap gap-1.5 border-b border-[#EFE6DA]">
              {SAMPLE_PROMPTS_BY_REGION[region].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void submitQuestion(q)}
                  disabled={loading}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-[#E5D9CA] text-[#453830] hover:border-[#C86D3B] disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            <div
              aria-live="polite"
              className="flex-1 overflow-y-auto px-4 py-3 space-y-3 overscroll-contain"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed break-words ${
                      m.role === "user"
                        ? "bg-[#1C1410] text-[#FAF6F0]"
                        : m.role === "error"
                        ? "bg-[#FBEAE5] text-[#8B2E17] border border-[#E6B8AA]"
                        : "bg-white text-[#1C1410] border border-[#E5D9CA]"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.meta && (
                    <p className="mt-1 px-1 text-[10px] text-[#5C4D43] tabular-nums break-words max-w-full">
                      {m.meta.route} · {m.meta.model} ·{" "}
                      {m.meta.input_tokens + m.meta.output_tokens} tok · ₹
                      {m.meta.cost_inr.toFixed(4)}
                    </p>
                  )}
                </div>
              ))}
              {loading && (
                <p className="text-xs text-[#5C4D43]">Brew Buddy is checking…</p>
              )}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-3 border-t border-[#E5D9CA] bg-white flex items-center gap-2"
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
                className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#FAF6F0] border border-[#D8C8B6] text-sm text-[#1C1410] placeholder:text-[#7A6A5E] focus-visible:outline-2 focus-visible:outline-[#C86D3B]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send question"
                className="min-w-[42px] min-h-[42px] rounded-xl bg-[#C86D3B] hover:bg-[#AE592B] disabled:opacity-50 text-white flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1410]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
