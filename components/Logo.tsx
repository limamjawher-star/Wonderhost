import React from 'react';

export function WonderHostMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 14.5L16 5.5L27 14.5V25.5C27 26.3284 26.3284 27 25.5 27H6.5C5.67157 27 5 26.3284 5 25.5V14.5Z"
        stroke="#172B4D"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="17.5" r="3.6" fill="#FF595E" />
    </svg>
  );
}

export function WonderHostLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <WonderHostMark className="w-6 h-6 shrink-0" />
      {!compact && (
        <span className="font-serif-display text-[23px] font-bold tracking-tight text-wh-navy leading-none">
          Wonder<span className="text-wh-coral">Host</span>
        </span>
      )}
    </span>
  );
}
