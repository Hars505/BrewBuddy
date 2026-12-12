import { MessageSquare, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChatResponse, RegionCode } from "../types/storefront";
import { useDrawerKeyClose } from "../utils/useDrawerKeyClose";

interface BrewBuddyDrawerProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  region: RegionCode;
  pendingQuestion?: string | null;
  onClearPendingQuestion?: () => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  meta?: string;
  error?: boolean;
}

const SESSION_KEY = "dailybrew_chat_history_v1";

const WELCOME_MSG: ChatMessage = {
  role: "assistant",
  text: "Ask Brew Buddy about 16h extraction, storage, caffeine, allergens, offers, or enter an Order ID (e.g. DB10231).",
};

const SAMPLE_PROMPTS = [
  "How long does cold brew last?",
  "cold brew kitne din chalega?",
  "Where is my order?",
];

function loadSavedMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [WELCOME_MSG];
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return [WELCOME_MSG];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [WELCOME_MSG];
  } catch {
    return [WELCOME_MSG];
  }
}

export function BrewBuddyDrawer({
  open,
  onOpenChange,
  region,
  pendingQuestion,
  onClearPendingQuestion,
}: BrewBuddyDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(loadSavedMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useDrawerKeyClose(open, () => onOpenChange(false));

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages));
      } catch {
        // ignore quota limits
      }
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (open && pendingQuestion) {
      const q = pendingQuestion;
      onClearPendingQuestion?.();
      void sendQuestion(q);
    }
  }, [open, pendingQuestion]);

  if (!open) return null;

  function resetChat() {
    setMessages([WELCOME_MSG]);
  }

  async function sendQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const historySnapshot = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map(({ role, text }) => ({ role, text }));

    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, region, history: historySnapshot }),
      });
      const payload = (await resp.json()) as Partial<ChatResponse> & { error?: string };

      if (!resp.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: payload.error || "Unable to reach Brew Buddy right now.",
            error: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: payload.answer || "",
            meta: `${payload.route} · ${payload.provider}/${payload.model} · ${(payload.input_tokens ?? 0) + (payload.output_tokens ?? 0)} tok · ₹${(payload.cost_inr ?? 0).toFixed(4)}`,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error calling /api/chat. Start server.py cleanly to chat.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Brew Buddy assistant"
    >
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 bg-[#261710]/45 backdrop-blur-[1px]"
      />

      <aside className="relative z-10 w-full max-w-[420px] h-full bg-[#F3EBDD] border-l border-[#261710]/15 flex flex-col justify-between shadow-2xl">
        <div className="px-5 py-4 border-b border-[#261710]/12 bg-[#1E251B] text-[#F3EBDD] flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-[#9C6441]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl leading-none font-normal">Brew Buddy</h2>
              <p className="text-[10px] text-[#D7C1A5]/80 uppercase tracking-[0.14em] mt-1">
                Coffee Concierge · Region {region}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={resetChat}
              aria-label="Reset conversation"
              title="Reset conversation"
              className="p-2 text-[#D7C1A5] hover:text-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close Brew Buddy"
              className="p-2 text-[#D7C1A5] hover:text-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-[#9C6441]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 border-b border-[#261710]/10 bg-[#D7C1A5]/25 flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void sendQuestion(sample)}
              className="rounded-full px-3 py-1 text-[11px] bg-[#F3EBDD] border border-[#261710]/15 text-[#261710] hover:border-[#9C6441] transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.role}-${idx}`}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-[#261710] text-[#F3EBDD]"
                    : msg.error
                      ? "bg-[#9C6441]/15 border border-[#9C6441] text-[#261710]"
                      : "bg-[#FBF7F0] border border-[#261710]/12 text-[#261710]"
                }`}
              >
                {msg.text}
              </div>
              {msg.meta && (
                <span className="text-[10px] text-[#542F20]/75 mt-1 tabular-nums">{msg.meta}</span>
              )}
            </div>
          ))}
          {loading && <p className="text-xs text-[#542F20]">Brewing an answer…</p>}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="p-4 border-t border-[#261710]/12 bg-[#F3EBDD] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about storage, caffeine, or enter Order ID…"
            aria-label="Ask Brew Buddy"
            className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-[#FBF7F0] border border-[#261710]/20 text-[#261710] placeholder:text-[#542F20]/60 focus:outline-none focus:border-[#9C6441]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="w-10 h-10 rounded-full bg-[#2B3B27] hover:bg-[#1E251B] disabled:opacity-45 text-[#F3EBDD] flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
