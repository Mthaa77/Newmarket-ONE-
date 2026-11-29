'use client';

import React, { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Compass } from 'lucide-react';
import { useAppStore, type OnboardingTrackId } from '@/lib/store';
import { cn } from '@/lib/utils';
import { AnimatedCounter, SurfaceCard } from './primitives';

export type HeroIllustrationKind =
  | 'tenants'
  | 'map'
  | 'maintenance'
  | 'campaigns'
  | 'notices'
  | 'exhibitions'
  | 'reporting'
  | 'leasing'
  | 'security'
  | 'documents'
  | 'settings';

export interface HeroMetricHighlight {
  label: string;
  value?: string | number;
  numericValue?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}

function HeroArchitecturalMotif({ kind }: { kind: HeroIllustrationKind }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[340px] h-auto text-[#102033] dark:text-[#F7F0E5]"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="360" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D2B17C" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#9E7438" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {/* Architectural Frame & Fine Datum Lines */}
      <rect
        x="8"
        y="12"
        width="344"
        height="166"
        rx="20"
        fill={`url(#${gradId})`}
        fillOpacity="0.22"
        stroke="#D2B17C"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
      <line x1="24" y1="152" x2="336" y2="152" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
      <line x1="24" y1="36" x2="128" y2="36" stroke="#D2B17C" strokeOpacity="0.45" strokeWidth="1.2" />

      {kind === 'tenants' && (
        <g>
          <rect x="40" y="54" width="84" height="84" rx="12" stroke="#D2B17C" strokeWidth="1.3" strokeOpacity="0.7" />
          <rect x="138" y="42" width="84" height="96" rx="12" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.4" />
          <rect x="236" y="64" width="84" height="74" rx="12" stroke="#2E8B6E" strokeWidth="1.3" strokeOpacity="0.75" />
          <path d="M56 76H108M56 92H92M154 64H206M154 80H194M252 84H304M252 100H286" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="96" cy="118" r="7" fill="#D2B17C" fillOpacity="0.7" />
          <circle cx="294" cy="120" r="7" fill="#2E8B6E" fillOpacity="0.7" />
        </g>
      )}

      {kind === 'map' && (
        <g>
          <rect x="40" y="44" width="280" height="98" rx="14" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          <path d="M104 44V142M256 44V142M40 93H320" stroke="#D2B17C" strokeOpacity="0.38" strokeDasharray="4 4" strokeWidth="1.1" />
          <ellipse cx="180" cy="93" rx="44" ry="26" fill="#D2B17C" fillOpacity="0.14" stroke="#D2B17C" strokeWidth="1.5" />
          <rect x="52" y="54" width="42" height="28" rx="5" fill="#2E8B6E" fillOpacity="0.25" stroke="#2E8B6E" strokeWidth="1.1" />
          <rect x="266" y="54" width="42" height="28" rx="5" fill="#D2B17C" fillOpacity="0.25" stroke="#D2B17C" strokeWidth="1.1" />
          <rect x="52" y="104" width="42" height="28" rx="5" fill="#3B82F6" fillOpacity="0.22" stroke="#3B82F6" strokeWidth="1.1" />
          <circle cx="180" cy="93" r="6" fill="#D2B17C" />
        </g>
      )}

      {kind === 'maintenance' && (
        <g>
          <path d="M46 130H314" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
          {[56, 132, 208, 284].map((cx, i) => (
            <g key={cx}>
              <circle
                cx={cx}
                cy="90"
                r="22"
                fill={i === 3 ? '#2E8B6E' : '#D2B17C'}
                fillOpacity={i === 3 ? '0.2' : '0.14'}
                stroke={i === 3 ? '#2E8B6E' : '#D2B17C'}
                strokeWidth="1.4"
              />
              {i < 3 && (
                <path d={`M${cx + 26} 90H${cx + 50}`} stroke="#D2B17C" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="3 3" />
              )}
            </g>
          ))}
          <path d="M276 90L282 96L293 84" stroke="#2E8B6E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'campaigns' && (
        <g>
          <rect x="44" y="48" width="128" height="92" rx="14" fill="#D2B17C" fillOpacity="0.16" stroke="#D2B17C" strokeWidth="1.4" />
          <rect x="188" y="48" width="128" height="42" rx="10" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" />
          <rect x="188" y="98" width="128" height="42" rx="10" stroke="#2E8B6E" strokeOpacity="0.6" strokeWidth="1.2" />
          <path d="M62 74H132M62 92H148M62 110H108" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
          <circle cx="152" cy="118" r="10" fill="#D2B17C" fillOpacity="0.65" />
        </g>
      )}

      {kind === 'notices' && (
        <g>
          <path d="M56 118C56 76 112 52 180 52C248 52 304 76 304 118" stroke="#D2B17C" strokeOpacity="0.38" strokeWidth="1.4" strokeDasharray="5 4" />
          <path d="M92 126C92 94 132 76 180 76C228 76 268 94 268 126" stroke="#D2B17C" strokeOpacity="0.65" strokeWidth="1.5" />
          <rect x="128" y="96" width="104" height="46" rx="11" fill="#102033" fillOpacity="0.15" stroke="#D2B17C" strokeWidth="1.5" />
          <path d="M148 114H212M148 126H192" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {kind === 'exhibitions' && (
        <g>
          <rect x="44" y="48" width="272" height="90" rx="12" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((row) => (
            <g key={row}>
              <line x1="44" y1={70 + row * 22} x2="316" y2={70 + row * 22} stroke="currentColor" strokeOpacity="0.12" />
            </g>
          ))}
          <rect x="76" y="54" width="96" height="14" rx="5" fill="#2E8B6E" fillOpacity="0.65" />
          <rect x="184" y="76" width="110" height="14" rx="5" fill="#D2B17C" fillOpacity="0.8" />
          <rect x="108" y="98" width="84" height="14" rx="5" fill="#F59E0B" fillOpacity="0.65" />
          <rect x="206" y="120" width="76" height="14" rx="5" fill="#3B82F6" fillOpacity="0.55" />
        </g>
      )}

      {kind === 'reporting' && (
        <g>
          <rect x="56" y="102" width="28" height="38" rx="6" fill="#D2B17C" fillOpacity="0.45" />
          <rect x="100" y="84" width="28" height="56" rx="6" fill="#D2B17C" fillOpacity="0.65" />
          <rect x="144" y="66" width="28" height="74" rx="6" fill="#D2B17C" fillOpacity="0.88" />
          <rect x="188" y="74" width="28" height="66" rx="6" fill="#2E8B6E" fillOpacity="0.65" />
          <rect x="232" y="54" width="28" height="86" rx="6" fill="#2E8B6E" fillOpacity="0.88" />
          <path d="M68 86L114 70L158 52L202 60L246 42L296 48" stroke="#D2B17C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="296" cy="48" r="5" fill="#2E8B6E" />
        </g>
      )}

      {kind === 'leasing' && (
        <g>
          <rect x="64" y="44" width="108" height="98" rx="12" stroke="#D2B17C" strokeWidth="1.4" strokeOpacity="0.7" />
          <rect x="188" y="56" width="108" height="86" rx="12" stroke="#2E8B6E" strokeWidth="1.4" strokeOpacity="0.7" />
          <path d="M84 68H152M84 86H140M84 104H126" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="242" cy="96" r="18" fill="#2E8B6E" fillOpacity="0.18" stroke="#2E8B6E" strokeWidth="1.6" />
          <path d="M234 96L240 102L252 90" stroke="#2E8B6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'security' && (
        <g>
          <path d="M180 42L236 62V96C236 124 210 140 180 148C150 140 124 124 124 96V62L180 42Z" fill="#D2B17C" fillOpacity="0.14" stroke="#D2B17C" strokeWidth="1.5" />
          <circle cx="180" cy="94" r="22" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="3 3" strokeWidth="1.2" />
          <path d="M171 94L177 100L191 86" stroke="#2E8B6E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="48" y1="94" x2="108" y2="94" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
          <line x1="252" y1="94" x2="312" y2="94" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
        </g>
      )}

      {kind === 'documents' && (
        <g>
          <rect x="64" y="48" width="96" height="92" rx="12" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2" />
          <rect x="132" y="40" width="96" height="100" rx="12" fill="#D2B17C" fillOpacity="0.12" stroke="#D2B17C" strokeWidth="1.4" />
          <rect x="200" y="54" width="96" height="86" rx="12" stroke="#2E8B6E" strokeOpacity="0.65" strokeWidth="1.3" />
          <path d="M150 68H210M150 84H198M150 100H184" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="248" cy="112" r="10" fill="#2E8B6E" fillOpacity="0.25" stroke="#2E8B6E" strokeWidth="1.4" />
        </g>
      )}

      {kind === 'settings' && (
        <g>
          <circle cx="140" cy="94" r="34" stroke="#D2B17C" strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="140" cy="94" r="14" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.45" />
          <circle cx="232" cy="94" r="24" stroke="#2E8B6E" strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="232" cy="94" r="9" fill="#2E8B6E" fillOpacity="0.4" />
          <path d="M174 94H208" stroke="#D2B17C" strokeDasharray="3 3" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

export function FeatureHero({
  kicker,
  title,
  description,
  illustration,
  highlights = [],
  actions,
  onboardingTrack = 'welcome',
  onboardingLabel = 'Upload & Submit Guide',
  className,
}: {
  kicker: string;
  title: string;
  description: string;
  illustration: HeroIllustrationKind;
  highlights?: HeroMetricHighlight[];
  actions?: React.ReactNode;
  onboardingTrack?: OnboardingTrackId;
  onboardingLabel?: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const { openOnboarding } = useAppStore();

  return (
    <SurfaceCard
      glass
      className={cn(
        'overflow-hidden p-5 sm:p-7 bg-gradient-to-br from-[#FFFFFF]/94 via-[#FBF7EE]/90 to-[#EAF2FC]/94 dark:from-[#0E1C2E]/94 dark:via-[#14253B]/92 dark:to-[#0A1422]/94 border-[#D5E0EC] dark:border-[#283E58]',
        className
      )}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-8 space-y-3.5 relative z-10 min-w-0"
        >
          <p className="text-xs font-medium text-[#9E7438] dark:text-[#D2B17C]">{kicker}</p>
          <h1 className="font-display text-2xl sm:text-[32px] leading-tight font-semibold text-[#102033] dark:text-[#F7F0E5] text-balance">
            {title}
          </h1>
          <p className="text-sm text-[#4A5B6E] dark:text-[#B8C7D8] max-w-2xl leading-relaxed">
            {description}
          </p>

          {highlights.length > 0 && (
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 py-2.5 sm:py-0 sm:gap-0 sm:inline-grid sm:grid-flow-col sm:auto-cols-fr border-y border-[#DAE2EB]/90 dark:border-[#22344A] sm:divide-x divide-[#DAE2EB]/90 dark:divide-[#22344A]">
              {highlights.map((item) => (
                <div
                  key={item.label}
                  className="sm:py-2.5 sm:px-5 first:sm:pl-0 last:sm:pr-0"
                >
                  <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] whitespace-nowrap">
                    {item.label}
                  </div>
                  <div className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5] tabular-nums leading-snug mt-0.5">
                    {typeof item.numericValue === 'number' ? (
                      <AnimatedCounter
                        value={item.numericValue}
                        decimals={item.decimals ?? 0}
                        prefix={item.prefix ?? ''}
                        suffix={item.suffix ?? ''}
                      />
                    ) : (
                      item.value
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
            {actions}
            <button
              type="button"
              onClick={() => openOnboarding(onboardingTrack)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{onboardingLabel}</span>
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-4 hidden sm:flex justify-end"
        >
          <HeroArchitecturalMotif kind={illustration} />
        </motion.div>
      </div>
    </SurfaceCard>
  );
}
