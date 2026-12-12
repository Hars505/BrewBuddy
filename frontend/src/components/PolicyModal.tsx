import { X } from "lucide-react";
import type { PolicyTopic } from "./Footer";
import { useDrawerKeyClose } from "../utils/useDrawerKeyClose";

interface PolicyModalProps {
  topic: PolicyTopic;
  onClose: () => void;
}

export function PolicyModal({ topic, onClose }: PolicyModalProps) {
  useDrawerKeyClose(topic !== null, onClose);
  if (!topic) return null;

  const isPrivacy = topic === "privacy";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? "Privacy policy" : "Terms of service"}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#261710]/50 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-[480px] bg-[#F3EBDD] border border-[#261710]/15 p-6 sm:p-8 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#261710]/12 pb-3">
          <h2 className="font-display text-2xl font-normal text-[#261710]">
            {isPrivacy ? "Privacy Policy" : "Terms of Service"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy dialog"
            className="p-1.5 text-[#542F20] hover:text-[#261710]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#542F20] leading-relaxed">
          {isPrivacy
            ? "Shopping bag selections are stored solely in your browser localStorage. Brew Buddy questions are processed transiently for coffee support and never sold."
            : "Daily Brew 200 ml bottles are small-batch cold-steeped without preservatives and must stay refrigerated at 2–6°C. For delivery inquiries, reach care@dailybrew.in."}
        </p>
      </div>
    </div>
  );
}
