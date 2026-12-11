import type { PolicyTopic } from "./PolicyModal";

interface FooterProps {
  onOpenContact: () => void;
  onOpenPolicy: (topic: Exclude<PolicyTopic, null>) => void;
}

export function Footer({ onOpenContact, onOpenPolicy }: FooterProps) {
  return (
    <footer className="bg-[#261E18] text-[#C9BEB2] border-t border-[#F3EEE5]/10 py-10 px-4 sm:px-8">
      <div className="max-w-[1160px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs">
        <span className="font-display text-xl text-[#F3EEE5]" translate="no">
          Daily Brew
        </span>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href="#menu" className="link-underline hover:text-[#F3EEE5] transition-colors duration-200">
            Product
          </a>
          <a href="#ingredients" className="link-underline hover:text-[#F3EEE5] transition-colors duration-200">
            Ingredients
          </a>
          <a href="#faq" className="link-underline hover:text-[#F3EEE5] transition-colors duration-200">
            FAQ
          </a>
          <button
            type="button"
            onClick={onOpenContact}
            className="link-underline hover:text-[#F3EEE5] transition-colors duration-200"
          >
            Contact
          </button>
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noreferrer"
            className="link-underline hover:text-[#F3EEE5] transition-colors duration-200"
          >
            Instagram
          </a>
          <button
            type="button"
            onClick={() => onOpenPolicy("privacy")}
            className="link-underline hover:text-[#F3EEE5] transition-colors duration-200"
          >
            Privacy policy
          </button>
          <button
            type="button"
            onClick={() => onOpenPolicy("terms")}
            className="link-underline hover:text-[#F3EEE5] transition-colors duration-200"
          >
            Terms
          </button>
        </nav>
      </div>
    </footer>
  );
}
