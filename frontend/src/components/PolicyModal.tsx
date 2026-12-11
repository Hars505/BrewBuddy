import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { DRAWER_TRANSITION } from "../utils/motion";

export type PolicyTopic = "privacy" | "terms" | null;

interface PolicyModalProps {
  topic: PolicyTopic;
  onClose: () => void;
}

const COPY: Record<Exclude<PolicyTopic, null>, { title: string; body: string }> = {
  privacy: {
    title: "Privacy Policy",
    body: "Daily Brew stores cart quantities locally in your browser via localStorage. Questions sent to Brew Buddy are routed to our assistant backend solely to answer product, storage, or order inquiries.",
  },
  terms: {
    title: "Terms & Conditions",
    body: "Cold brew packs ship chilled within 1–2 business days and require refrigeration at 2–6°C. Promotional codes such as BREW15 apply only during active campaign dates above the minimum order threshold.",
  },
};

export function PolicyModal({ topic, onClose }: PolicyModalProps) {
  useEffect(() => {
    if (!topic) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topic, onClose]);

  const entry = topic ? COPY[topic] : null;

  return (
    <AnimatePresence>
      {entry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={DRAWER_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 bg-[#261E18]/30"
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={DRAWER_TRANSITION}
            className="relative z-10 w-full max-w-[420px] bg-[#F3EEE5] border border-[#261E18]/15 p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 id="policy-title" className="font-display text-2xl text-[#261E18]">
                {entry.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 text-[#75695D] hover:text-[#261E18] transition-colors duration-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#75695D] leading-relaxed">{entry.body}</p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
