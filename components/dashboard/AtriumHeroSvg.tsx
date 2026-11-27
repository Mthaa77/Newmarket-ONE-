'use client';

import React, { useId } from 'react';

export function AtriumHeroSvg({ className }: { className?: string }) {
  const uid = useId();
  const domeId = `${uid}-dome`;
  const strokeId = `${uid}-stroke`;
  const courtId = `${uid}-court`;

  return (
    <svg
      viewBox="0 0 640 240"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={domeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C89B54" stopOpacity="0.24" />
          <stop offset="55%" stopColor="#D2B17C" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#D2B17C" stopOpacity="0.01" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B88B4A" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#D2B17C" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#B88B4A" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={courtId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#C89B54" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#D2B17C" stopOpacity="0.02" />
        </radialGradient>
      </defs>

      {/* Architectural Elevation Grid Horizon */}
      <line x1="16" y1="202" x2="624" y2="202" stroke={`url(#${strokeId})`} strokeWidth="1.25" />
      <line x1="64" y1="166" x2="576" y2="166" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
      <line x1="130" y1="132" x2="510" y2="132" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />

      {/* Primary Vaulted Skylight Canopy */}
      <path
        d="M36 202 C142 36, 498 36, 604 202"
        stroke="#B88B4A"
        strokeOpacity="0.52"
        strokeWidth="1.4"
        fill={`url(#${domeId})`}
      />
      <path
        d="M84 202 C172 64, 468 64, 556 202"
        stroke="#B88B4A"
        strokeOpacity="0.34"
        strokeWidth="1.1"
      />
      <path
        d="M138 202 C210 92, 430 92, 502 202"
        stroke="#B88B4A"
        strokeOpacity="0.24"
        strokeWidth="1"
      />
      <path
        d="M196 202 C250 120, 390 120, 444 202"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="0.9"
      />

      {/* Structural Ribs & Mezzanine Columns */}
      <line x1="320" y1="40" x2="320" y2="202" stroke="#B88B4A" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="4 4" />
      <line x1="184" y1="84" x2="152" y2="202" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
      <line x1="456" y1="84" x2="488" y2="202" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
      <line x1="250" y1="62" x2="236" y2="202" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
      <line x1="390" y1="62" x2="404" y2="202" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />

      {/* Mezzanine Shopfront Frames */}
      <rect x="78" y="170" width="54" height="32" rx="3" stroke="currentColor" strokeOpacity="0.24" strokeWidth="0.9" />
      <rect x="508" y="170" width="54" height="32" rx="3" stroke="currentColor" strokeOpacity="0.24" strokeWidth="0.9" />

      {/* Central Atrium Exhibition Court Inlay */}
      <ellipse
        cx="320"
        cy="202"
        rx="142"
        ry="18"
        stroke="#B88B4A"
        strokeOpacity="0.55"
        strokeWidth="1.25"
        fill={`url(#${courtId})`}
      />
      <ellipse
        cx="320"
        cy="202"
        rx="88"
        ry="10"
        stroke="#B88B4A"
        strokeOpacity="0.35"
        strokeWidth="0.9"
        strokeDasharray="3 3"
      />

      {/* Skylight Apex Node */}
      <circle cx="320" cy="78" r="3.5" fill="#C89B54" fillOpacity="0.9" />
      <circle cx="320" cy="78" r="8" stroke="#C89B54" strokeOpacity="0.32" strokeWidth="1" />
    </svg>
  );
}

