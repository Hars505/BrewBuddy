import type { VisualTheme } from "../types/storefront";

interface ProductBottleSvgProps {
  theme: VisualTheme;
  imageUrl?: string;
  alt: string;
}

export function ProductBottleSvg({ theme, imageUrl, alt }: ProductBottleSvgProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        width={180}
        height={220}
        className="w-40 h-52 object-contain mx-auto"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 220 240"
      role="img"
      aria-label={alt}
      className="w-44 h-48 mx-auto select-none"
    >
      {/* Subtle 6-pack carton base */}
      <rect
        x="24"
        y="148"
        width="172"
        height="74"
        rx="14"
        fill={theme.labelBg}
        stroke="#D8C8B6"
        strokeWidth="2"
      />
      <rect x="34" y="162" width="152" height="22" rx="6" fill={theme.accent} opacity="0.16" />
      <text
        x="110"
        y="177"
        textAnchor="middle"
        fill={theme.capColor}
        fontSize="10"
        fontWeight="700"
        letterSpacing="1.4"
      >
        {theme.packSublabel}
      </text>
      <text
        x="110"
        y="204"
        textAnchor="middle"
        fill="#5C4D43"
        fontSize="9"
        fontWeight="600"
      >
        KEEP CHILLED 2–6°C
      </text>

      {/* Back bottles */}
      <rect x="42" y="54" width="38" height="102" rx="11" fill={theme.bottleFill} opacity="0.72" />
      <rect x="50" y="42" width="22" height="14" rx="4" fill={theme.capColor} opacity="0.82" />
      <rect x="140" y="54" width="38" height="102" rx="11" fill={theme.bottleFill} opacity="0.72" />
      <rect x="148" y="42" width="22" height="14" rx="4" fill={theme.capColor} opacity="0.82" />

      {/* Center hero bottle */}
      <rect x="74" y="34" width="72" height="132" rx="16" fill={theme.bottleFill} />
      <rect x="92" y="18" width="36" height="18" rx="5" fill={theme.capColor} />
      <rect x="97" y="14" width="26" height="6" rx="3" fill={theme.accent} />

      {/* Bottle label */}
      <rect x="81" y="64" width="58" height="74" rx="8" fill={theme.labelBg} />
      <rect x="81" y="64" width="58" height="12" rx="4" fill={theme.accent} />
      <text
        x="110"
        y="96"
        textAnchor="middle"
        fill={theme.capColor}
        fontSize="7.5"
        fontWeight="700"
        letterSpacing="0.8"
      >
        DAILY BREW
      </text>
      <text
        x="110"
        y="112"
        textAnchor="middle"
        fill={theme.accent}
        fontSize="8"
        fontWeight="700"
        letterSpacing="0.5"
      >
        {theme.flavorLabel}
      </text>
      <text
        x="110"
        y="126"
        textAnchor="middle"
        fill="#5C4D43"
        fontSize="7"
        fontWeight="600"
      >
        COLD BREW
      </text>
    </svg>
  );
}
