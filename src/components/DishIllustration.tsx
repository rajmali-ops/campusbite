'use client';

import React from 'react';

export function CanteenMascot({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M7 13L9 6L14 10H18L23 6L25 13C26.5 14.8 27 17 26.5 19.5C25.7 23.5 21.5 26 16 26C10.5 26 6.3 23.5 5.5 19.5C5 17 5.5 14.8 7 13Z"
        fill="#FFF7ED"
        stroke="#1B182E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12.5" cy="17.5" r="1.4" fill="#1B182E" />
      <circle cx="19.5" cy="17.5" r="1.4" fill="#1B182E" />
      <path d="M14.5 20.5C15.3 21.3 16.7 21.3 17.5 20.5" stroke="#F25C2A" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="19.5" r="1.4" fill="#FDBA74" />
      <circle cx="22" cy="19.5" r="1.4" fill="#FDBA74" />
    </svg>
  );
}

interface DishIllustrationProps {
  name: string;
  category?: string;
  size?: number;
}

/**
 * Renders a bespoke cel-shaded anime SVG dish illustration matched by dish name or category.
 */
export function DishIllustration({ name, category, size = 48 }: DishIllustrationProps) {
  const n = name.toLowerCase();

  // Vada Pav / Burger
  if (n.includes('vada') || n.includes('pav') || n.includes('burger')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g className="cb-steam">
          <path d="M22 14C20 11 24 8 22 5" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M36 13C34 10 38 7 36 4" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path d="M14 29C14 20 22 16 32 16C42 16 50 20 50 29H14Z" fill="#FBBF24" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="13" y="29" width="38" height="9" rx="4.5" fill="#EA580C" stroke="#1B182E" strokeWidth="2.2" />
        <path d="M17 33H47" stroke="#FDE68A" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
        <path d="M14 38H50V43C50 46 46 48 32 48C18 48 14 46 14 43V38Z" fill="#F59E0B" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M46 27C50 25 54 27 55 31C52 31 48 30 46 27Z" fill="#22C55E" stroke="#1B182E" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }

  // Samosa
  if (n.includes('samosa') || n.includes('kachori') || n.includes('puff')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M25 18L42 44H10L25 18Z" fill="#F59E0B" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M25 26L21 38" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M39 22L55 46H26L39 22Z" fill="#FBBF24" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M39 30L36 40" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="47" cy="49" rx="9" ry="4" fill="#22C55E" stroke="#1B182E" strokeWidth="2" />
      </svg>
    );
  }

  // Sandwich / Toast
  if (n.includes('sandwich') || n.includes('toast') || n.includes('bread')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M14 34L32 14L50 34H14Z" fill="#FDE68A" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 34H52V39H12V34Z" fill="#22C55E" stroke="#1B182E" strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 39H50V44C50 46 48 48 45 48H19C16 48 14 46 14 44V39Z" fill="#F59E0B" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M22 28L28 22" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        <path d="M34 28L40 22" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Frankie / Roll / Wrap
  if (n.includes('frankie') || n.includes('roll') || n.includes('wrap')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g transform="rotate(-22 32 32)">
          <rect x="21" y="14" width="22" height="36" rx="9" fill="#FDE68A" stroke="#1B182E" strokeWidth="2.2" />
          <rect x="21" y="30" width="22" height="20" rx="5" fill="#FFFFFF" stroke="#1B182E" strokeWidth="2.2" />
          <path d="M23 18C27 14 37 14 41 18" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
          <rect x="26" y="18" width="5" height="5" rx="1" fill="#EA580C" stroke="#1B182E" strokeWidth="1.5" />
          <rect x="33" y="20" width="5" height="5" rx="1" fill="#F97316" stroke="#1B182E" strokeWidth="1.5" />
          <path d="M25 38H39" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // Noodles / Maggi
  if (n.includes('noodle') || n.includes('maggi')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g className="cb-steam">
          <path d="M23 15C21 12 25 9 23 6" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M33 14C31 11 35 8 33 5" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path d="M36 22L54 12" stroke="#1B182E" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M39 25L56 17" stroke="#1B182E" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M13 28C15 21 49 21 51 28" fill="#FBBF24" stroke="#1B182E" strokeWidth="2.2" />
        <path d="M18 26C24 23 30 28 36 24C41 22 44 26 47 26" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 28H53C53 41 44 50 32 50C20 50 11 41 11 28Z" fill="#EF4444" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 35H46" stroke="#FEF2F2" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Rice / Bowl / Chole / Rajma / Platter
  if (n.includes('rice') || n.includes('rajma') || n.includes('chole') || n.includes('bowl') || n.includes('platter')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g className="cb-steam">
          <path d="M27 14C25 11 29 8 27 5" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M38 14C36 11 40 8 38 5" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path d="M12 31C12 22 52 22 52 31" fill="#FFFDF9" stroke="#1B182E" strokeWidth="2.2" />
        <path d="M31 25C43 24 51 27 51 31H31V25Z" fill="#EA580C" />
        <circle cx="38" cy="28" r="2" fill="#9A3412" />
        <circle cx="44" cy="29" r="1.8" fill="#9A3412" />
        <path d="M10 31H54C54 43 45 51 32 51C19 51 10 43 10 31Z" fill="#0F766E" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="21" cy="27" r="1.5" fill="#16A34A" />
      </svg>
    );
  }

  // Cold Coffee / Iced Tea / Shake
  if (n.includes('cold') || n.includes('iced') || n.includes('juice') || n.includes('shake')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M38 10L46 10L34 25" stroke="#F25C2A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 20H44L40 52H24L20 20Z" fill="#92400E" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M20 20H44L43 27H21L20 20Z" fill="#FDE68A" stroke="#1B182E" strokeWidth="1.8" />
        <rect x="25" y="30" width="6" height="6" rx="1.2" fill="#FFF7ED" stroke="#1B182E" strokeWidth="1.5" />
        <rect x="33" y="36" width="6" height="6" rx="1.2" fill="#FFF7ED" stroke="#1B182E" strokeWidth="1.5" />
      </svg>
    );
  }

  // Hot Chai / Coffee / Beverages fallback
  if (n.includes('chai') || n.includes('tea') || n.includes('coffee') || category === 'Beverages') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <g className="cb-steam">
          <path d="M25 17C23 13 28 10 25 6" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M36 16C34 12 39 9 36 5" stroke="#F25C2A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path d="M18 24H44L41 47C41 49 37 51 31 51C25 51 21 49 21 47L18 24Z" fill="#C2410C" stroke="#1B182E" strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="31" cy="24" rx="13" ry="4" fill="#FDBA74" stroke="#1B182E" strokeWidth="2" />
        <path d="M43 29H48C50.5 29 52 31 52 34C52 37 50.5 39 48 39H42" stroke="#1B182E" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="31" cy="52" rx="18" ry="3.5" fill="#E5DDD0" stroke="#1B182E" strokeWidth="2" />
      </svg>
    );
  }

  // Combos / Bento default
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="10" y="15" width="44" height="34" rx="7" fill="#1E1A33" stroke="#1B182E" strokeWidth="2.2" />
      <rect x="14" y="19" width="17" height="26" rx="4" fill="#FDE68A" stroke="#1B182E" strokeWidth="1.8" />
      <rect x="34" y="19" width="16" height="12" rx="3" fill="#FB923C" stroke="#1B182E" strokeWidth="1.8" />
      <rect x="34" y="34" width="16" height="11" rx="3" fill="#22C55E" stroke="#1B182E" strokeWidth="1.8" />
      <circle cx="22.5" cy="32" r="4.5" fill="#EF4444" stroke="#1B182E" strokeWidth="1.6" />
    </svg>
  );
}
