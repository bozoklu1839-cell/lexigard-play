import { useId } from 'react';

interface LexigardShieldProps {
  size?: number;
  className?: string;
}

// Faithful vector emblem matching the user's Lexigard shield brand mark
export function LexigardShield({ size = 36, className = '' }: LexigardShieldProps) {
  const uid = useId().replace(/:/g, '');
  const leftGradId = `lg-left-${uid}`;
  const rightGradId = `lg-right-${uid}`;
  const borderGradId = `lg-border-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leftGradId} x1="12" y1="12" x2="60" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="50%" stopColor="#6D4AFF" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id={rightGradId} x1="60" y1="8" x2="108" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C850F2" />
          <stop offset="52%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={borderGradId} x1="12" y1="10" x2="108" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
        </linearGradient>
      </defs>

      {/* Left Facet of Shield */}
      <path
        d="M60 6L12 25V63C12 94.5 32.5 117.5 60 126V6Z"
        fill={`url(#${leftGradId})`}
      />
      {/* Right Facet of Shield */}
      <path
        d="M60 6L108 25V63C108 94.5 87.5 117.5 60 126V6Z"
        fill={`url(#${rightGradId})`}
      />
      {/* Inner Crisp Faceted Shield Outline */}
      <path
        d="M60 14L19 30.2V62.5C19 89.6 36.6 109.7 60 117.4C83.4 109.7 101 89.6 101 62.5V30.2L60 14Z"
        stroke={`url(#${borderGradId})`}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Bold Geometric White L */}
      <path
        d="M42 36H56.5V77.5H81V91H42V36Z"
        fill="#FFFFFF"
      />
      {/* Upper-Right 4-Point Sparkle */}
      <path
        d="M79 31C79.8 39.2 82.8 42.2 91 43C82.8 43.8 79.8 46.8 79 55C78.2 46.8 75.2 43.8 67 43C75.2 42.2 78.2 39.2 79 31Z"
        fill="#FFFFFF"
      />
      {/* Companion Star Dot */}
      <circle cx="93.5" cy="31" r="2.7" fill="#FFFFFF" />
    </svg>
  );
}

interface LexigardBrandProps {
  iconSize?: number;
  textSizeClass?: string;
}

export function LexigardWordmark({
  iconSize = 32,
  textSizeClass = 'text-xl',
}: LexigardBrandProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <LexigardShield size={iconSize} className="shrink-0" />
      <span className={`font-display font-extrabold tracking-tight ${textSizeClass}`}>
        <span className="text-white">Lexi</span>
        <span className="bg-gradient-to-r from-[#EC4899] via-[#F45D7B] to-[#F59E0B] bg-clip-text text-transparent">
          gard
        </span>
        <span className="ml-1.5 font-semibold text-slate-200">Play</span>
      </span>
    </span>
  );
}
