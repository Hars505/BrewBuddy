interface CoffeeCupLogoProps {
  className?: string;
}

/**
 * Steaming hot coffee cup emblem used cleanly across header, footer, and Brew Buddy concierge.
 */
export function CoffeeCupLogo({ className = "w-5 h-5" }: CoffeeCupLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Rising hot steam wisps */}
      <path d="M8.5 7.2c-.6-1.2.7-2.1 0-3.4" />
      <path d="M11.5 7c-.6-1.2.7-2.1 0-3.4" />
      <path d="M14.5 7.2c-.6-1.2.7-2.1 0-3.4" />
      {/* Coffee cup & handle */}
      <path d="M4.5 10.2h12v4.6a5.5 5.5 0 0 1-5.5 5.5H10a5.5 5.5 0 0 1-5.5-5.5v-4.6z" fill="currentColor" fillOpacity="0.16" />
      <path d="M16.5 11.4h1.6a2.3 2.3 0 0 1 0 4.6h-1.6" />
      {/* Resting saucer */}
      <path d="M3 21.5h16" />
    </svg>
  );
}
