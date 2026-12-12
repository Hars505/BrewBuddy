import { ArrowRight } from "lucide-react";

export type PolicyTopic = "privacy" | "terms" | null;

interface FooterProps {
  onOpenChat: () => void;
  onOpenPolicy: (topic: Exclude<PolicyTopic, null>) => void;
}

/** Unique organic wave-cut dark footer culminating in the bold Brew Buddy wordmark. */
export function Footer({ onOpenChat, onOpenPolicy }: FooterProps) {
  return (
    <footer className="relative text-[#F3EBDD]">
      {/* Organic wave curve top transition from #F3EBDD cream into #1E251B forest dark */}
      <div className="bg-[#F3EBDD] overflow-hidden leading-none pointer-events-none" aria-hidden="true">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="w-full h-12 sm:h-20 block">
          <path
            d="M0,48 C280,92 540,12 880,44 C1120,66 1300,26 1440,36 L1440,90 L0,90 Z"
            fill="#1E251B"
          />
        </svg>
      </div>

      <div className="bg-[#1E251B]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-6 pb-12 space-y-10">
        {/* Upper contact + FAQ + Large Brew Buddy display block */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-0 items-center pb-10 border-b border-[#D7C1A5]/15">
          <div className="md:col-span-3 md:pr-8 space-y-2 md:border-r md:border-[#D7C1A5]/15">
            <h3 className="font-display text-2xl font-normal text-[#F3EBDD]">Get in Touch</h3>
            <p className="text-xs text-[#D7C1A5]/75">Have questions? We’re here.</p>
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex items-center gap-1.5 pt-2 text-xs text-[#F3EBDD] hover:text-[#D7C1A5] transition-colors"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="md:col-span-3 md:px-8 space-y-2 md:border-r md:border-[#D7C1A5]/15">
            <h3 className="font-display text-2xl font-normal text-[#F3EBDD]">FAQs</h3>
            <p className="text-xs text-[#D7C1A5]/75">Quick answers.</p>
            <a
              href="#faq"
              className="inline-flex items-center gap-1.5 pt-2 text-xs text-[#F3EBDD] hover:text-[#D7C1A5] transition-colors"
            >
              <span>View FAQs</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="md:col-span-6 md:pl-10 flex items-center md:justify-end">
            <button
              type="button"
              onClick={onOpenChat}
              className="group relative text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C6441]"
              aria-label="Open Brew Buddy AI assistant"
            >
              <span className="relative inline-block font-display text-[52px] sm:text-[68px] lg:text-[78px] leading-none tracking-[-0.02em] font-normal text-[#F3EBDD] group-hover:text-[#D7C1A5] transition-colors duration-200">
                Brew Buddy
                {/* Subtle caramel sparkle ticks matching the reference artwork */}
                <svg
                  viewBox="0 0 28 28"
                  className="w-5 h-5 text-[#9C6441] inline-block ml-1.5 -mt-2 align-top"
                  aria-hidden="true"
                >
                  <path d="M8 20 L14 6 M14 22 L24 14 M5 12 L10 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </span>
              <svg
                viewBox="0 0 280 18"
                className="w-56 sm:w-64 h-4 text-[#9C6441] mt-1"
                aria-hidden="true"
              >
                <path
                  d="M4 13 C85 4 195 3 272 10"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Bottom bar: Brand mark + Legal links + Socials */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#D7C1A5]/75">
          <div className="inline-flex items-center gap-2 text-[#F3EBDD]">
            <svg viewBox="0 0 28 28" className="w-5 h-5" aria-hidden="true">
              <circle cx="14" cy="14" r="13" fill="currentColor" />
              <ellipse cx="14" cy="14" rx="5.2" ry="7.8" transform="rotate(-18 14 14)" fill="#1E251B" />
              <path d="M12.2 7.5 C14.8 11.5 13.2 16.5 15.8 20.5" stroke="#F3EBDD" strokeWidth="1.5" fill="none" />
            </svg>
            <span className="font-display text-lg">Daily Brew</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenPolicy("privacy")}
              className="hover:text-[#F3EBDD] transition-colors"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => onOpenPolicy("terms")}
              className="hover:text-[#F3EBDD] transition-colors"
            >
              Terms of Service
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onOpenChat}
              className="hover:text-[#F3EBDD] transition-colors"
            >
              Contact
            </button>
          </div>

          <div className="flex items-center gap-4 text-[#D7C1A5]/80 pr-14 sm:pr-12">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Daily Brew on Instagram"
              className="hover:text-[#F3EBDD] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.75" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
              </svg>
            </a>
            <a
              href="https://x.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Daily Brew on X"
              className="hover:text-[#F3EBDD] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.75" aria-hidden="true">
                <path d="M4 4l16 16M20 4L4 20" strokeLinecap="round" />
              </svg>
            </a>
          </div>
        </div>
        </div>
      </div>
    </footer>
  );
}
