'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatSqm } from '@/lib/domain';
import { NEWMARKET_PROPERTY_FACTS } from '@/lib/newmarket-dossier';
import type { PropertyKPIs } from '@/lib/domain';
import type { SlaAlertSummaryItem } from '@/lib/maintenance-alerts';
import type { RoleId, Unit } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AtriumHeroSvg } from '@/components/dashboard/AtriumHeroSvg';

export type HeroLensId = 'command' | 'twin' | 'sla' | 'store';

interface SchematicZone {
  id: string;
  shop: string;
  name: string;
  category: string;
  area: string;
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
}

const SCHEMATIC_ZONES: SchematicZone[] = [
  {
    id: 'checkers',
    shop: 'Shop 11',
    name: 'Checkers Hyper',
    category: 'Grocery Anchor · Includes Medirite',
    area: '9,850 m²',
    x: 34,
    y: 42,
    w: 150,
    h: 108,
    accent: '#2E8B6E',
  },
  {
    id: 'dischem',
    shop: 'Shop 9',
    name: 'Dis-Chem',
    category: 'Health, Pharmacy & Clinic',
    area: '2,180 m²',
    x: 192,
    y: 42,
    w: 84,
    h: 74,
    accent: '#D2B17C',
  },
  {
    id: 'flm',
    shop: 'Shop 8',
    name: "Food Lover's",
    category: 'Fresh Produce & Speciality Market',
    area: '2,650 m²',
    x: 284,
    y: 42,
    w: 94,
    h: 74,
    accent: '#2E8B6E',
  },
  {
    id: 'builders',
    shop: 'Shop 2',
    name: 'Builders Warehouse',
    category: 'Home Improvement & DIY Anchor',
    area: '10,400 m²',
    x: 386,
    y: 42,
    w: 156,
    h: 108,
    accent: '#D2B17C',
  },
  {
    id: 'virgin',
    shop: 'Shop 1',
    name: 'Virgin Active',
    category: 'East Wing Health & Fitness',
    area: '3,120 m²',
    x: 550,
    y: 48,
    w: 84,
    h: 96,
    accent: '#3B82F6',
  },
  {
    id: 'dining',
    shop: 'Shops 28–43',
    name: 'Atrium & Dining',
    category: 'Mugg & Bean · Spur · RocoMamas · Wimpy',
    area: '4,890 m²',
    x: 192,
    y: 126,
    w: 186,
    h: 76,
    accent: '#D2B17C',
  },
  {
    id: 'outdoor',
    shop: 'Shop 25',
    name: 'Outdoor Warehouse',
    category: 'West Wing Camping & Adventure',
    area: '1,640 m²',
    x: 34,
    y: 160,
    w: 150,
    h: 52,
    accent: '#3B82F6',
  },
  {
    id: 'mrphome',
    shop: 'Shop 59',
    name: 'Mr Price Home',
    category: 'South Pad Homeware & Décor',
    area: '2,036 m²',
    x: 428,
    y: 212,
    w: 132,
    h: 46,
    accent: '#D2B17C',
  },
];

function InteractiveSchematicPreview() {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('checkers');
  const activeZone =
    SCHEMATIC_ZONES.find((z) => z.id === selectedZoneId) ?? SCHEMATIC_ZONES[0];

  return (
    <div className="relative h-full w-full bg-[#08101C] flex flex-col justify-between p-4 sm:p-5 select-none">
      {/* Subtle Blueprint Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(210,177,124,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(210,177,124,0.18) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] text-[#9CB0C6]">
        <span className="font-mono text-[#E6C995]">
          INTERACTIVE PRECINCT SCHEMATIC · 66 BAYS
        </span>
        <span className="hidden sm:inline text-[#9CB0C6]">
          Select an anchor wing to inspect
        </span>
      </div>

      <svg
        viewBox="0 0 660 294"
        className="relative z-10 w-full h-auto max-h-[214px] my-1"
        role="img"
        aria-label="Interactive schematic floorplan of Mall at Newmarket anchor zones"
      >
        {/* Access Roads */}
        <path
          d="M16 30 H644 M18 30 L18 264 M642 30 L642 264"
          stroke="#22344A"
          strokeWidth="2"
          strokeDasharray="5 5"
          fill="none"
        />
        <text x="26" y="20" fill="#64748B" fontSize="9" fontFamily="monospace">
          HEIDELBERG RD / RING RD EAST
        </text>
        <text x="26" y="280" fill="#64748B" fontSize="9" fontFamily="monospace">
          1,803 FREE PARKING BAYS · VOORTREKKER ACCESS
        </text>

        {/* Parking Field Grid Lines */}
        <rect
          x="192"
          y="214"
          width="222"
          height="38"
          rx="6"
          fill="#0F1C2D"
          stroke="#1E3046"
          strokeWidth="1"
        />
        <text
          x="303"
          y="237"
          textAnchor="middle"
          fill="#64748B"
          fontSize="9.5"
          fontFamily="monospace"
        >
          CENTRAL ATRIUM PARKING APRON
        </text>

        {/* Clickable Anchor Polygons */}
        {SCHEMATIC_ZONES.map((zone) => {
          const isSelected = zone.id === activeZone.id;
          return (
            <g
              key={zone.id}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${zone.name} (${zone.shop})`}
              onClick={() => setSelectedZoneId(zone.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedZoneId(zone.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={zone.x}
                y={zone.y}
                width={zone.w}
                height={zone.h}
                rx="8"
                fill={isSelected ? zone.accent : '#122033'}
                fillOpacity={isSelected ? 0.28 : 0.9}
                stroke={isSelected ? zone.accent : '#2B415C'}
                strokeWidth={isSelected ? 2 : 1}
              />
              <text
                x={zone.x + 9}
                y={zone.y + 19}
                fill={isSelected ? '#E6C995' : '#8DA2BA'}
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="600"
              >
                {zone.shop}
              </text>
              <text
                x={zone.x + 9}
                y={zone.y + 34}
                fill="#F7F0E5"
                fontSize={zone.w < 100 ? '9.5' : '10.5'}
                fontWeight="600"
              >
                {zone.name}
              </text>
              {zone.h >= 70 && (
                <text
                  x={zone.x + 9}
                  y={zone.y + 50}
                  fill="#9CB0C6"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {zone.area}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Selected Zone Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 pt-2.5 border-t border-[#1E3046] text-xs">
        <div className="min-w-0">
          <span className="font-mono text-[#E6C995] mr-2">{activeZone.shop}</span>
          <span className="font-semibold text-[#F7F0E5]">{activeZone.name}</span>
          <span className="text-[#9CB0C6] hidden sm:inline"> · {activeZone.category}</span>
        </div>
        <span className="font-mono tabular-nums text-[#E6C995] shrink-0">
          {activeZone.area}
        </span>
      </div>
    </div>
  );
}

interface LandingHeroStageProps {
  kpis: PropertyKPIs;
  slaAlerts: SlaAlertSummaryItem[];
  units: Unit[];
  onLaunchRole: (role: RoleId) => void;
}

export function LandingHeroStage({
  kpis,
  slaAlerts,
  units,
  onLaunchRole,
}: LandingHeroStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeLens, setActiveLens] = useState<HeroLensId>('command');

  const lenses = useMemo(() => {
    const topAlert = slaAlerts[0] ?? null;
    const storeUnit = units.find((u) => u.unitCode === 'NM-035');
    return {
      command: {
        id: 'command' as const,
        tabLabel: '01 · Atrium',
        imageSrc: '/images/newmarket-atrium-hero.jpg',
        imageAlt: 'Mall at Newmarket sunlit architectural glass atrium concourse',
        eyebrow: `${NEWMARKET_PROPERTY_FACTS.officialName} · ${formatSqm(NEWMARKET_PROPERTY_FACTS.publishedGlaSqm)} GLA`,
        headline: 'Alberton Flagship & Live Operations',
        primaryMetricLabel: 'Unit Occupancy',
        primaryMetricValue: `${kpis.unitOccupancyPct ?? 0}%`,
        secondaryMetricLabel: 'Mapped Precinct Scale',
        secondaryMetricValue: `${NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} Bays · ${kpis.occupiedUnits}/${kpis.totalRentableUnits} Units`,
        summary:
          'Anchored by Checkers Hyper, Builders Warehouse, Food Lover’s Market, Dis-Chem, Virgin Active, and Mr Price Home.',
        ctaLabel: 'Open Centre Manager',
        ctaRole: 'centre_manager' as RoleId,
      },
      twin: {
        id: 'twin' as const,
        tabLabel: '02 · 66-Unit Map',
        imageSrc: '',
        imageAlt: '',
        eyebrow: 'Interactive 2D & 3D Digital Twin',
        headline: 'Every Bay, Anchor & Exhibition Court Mapped',
        primaryMetricLabel: 'Published Store Mix',
        primaryMetricValue: `${NEWMARKET_PROPERTY_FACTS.directoryEntriesCount} Stores`,
        secondaryMetricLabel: 'Vacant / Fit-Out GLA',
        secondaryMetricValue: `${kpis.vacantUnits} Bays Ready to Lease`,
        summary:
          'Click through live occupancy overlays, open maintenance flags, and Atrium exhibition courts EX-01 through EX-04.',
        ctaLabel: 'Inspect Leasing & Map',
        ctaRole: 'leasing_officer' as RoleId,
      },
      sla: {
        id: 'sla' as const,
        tabLabel: '03 · SLA Radar',
        imageSrc: '/images/newmarket-concourse-dusk.jpg',
        imageAlt: 'Mall at Newmarket evening promenade and technical maintenance corridors',
        eyebrow: 'Automated SLA Monitor · 12h Lead Threshold',
        headline: topAlert
          ? `${topAlert.ticket.ticketNumber} · ${topAlert.ticket.title}`
          : `${kpis.openTicketsCount} Active Work Orders Monitored`,
        primaryMetricLabel: 'Escalated Alerts',
        primaryMetricValue: `${slaAlerts.length} Active`,
        secondaryMetricLabel: topAlert ? 'Nearest Deadline' : 'Overdue Queue',
        secondaryMetricValue: topAlert
          ? `${topAlert.evaluation.countdownLabel} · ${topAlert.ticket.locationLabel}`
          : `${kpis.overdueTicketsCount} Overdue`,
        summary:
          'Continuous sweeps compare work-order deadlines against configurable lead windows, dispatching alerts before SLA breach.',
        ctaLabel: 'Inspect Facilities Queue',
        ctaRole: 'facilities_lead' as RoleId,
      },
      store: {
        id: 'store' as const,
        tabLabel: '04 · Store Loop',
        imageSrc: '/images/newmarket-court-activation.jpg',
        imageAlt: 'Mall at Newmarket promotional exhibition court and dining terrace',
        eyebrow: 'Tenant Mobile Loop · Mugg & Bean (Shop 36 · NM-035)',
        headline: 'Store Submissions, Notices & ZAR Returns',
        primaryMetricLabel: 'Mapped Bay',
        primaryMetricValue: storeUnit ? `${storeUnit.unitCode} · ${formatSqm(storeUnit.areaSqm)}` : 'NM-035',
        secondaryMetricLabel: 'Reporting Integrity',
        secondaryMetricValue: `${kpis.reportingCompletionPct ?? 0}% Approved Ex-VAT`,
        summary:
          'Store teams at Shop 36 log fault photos, monthly ex-VAT ZAR sales, compliance certificates, and bulletin acknowledgements.',
        ctaLabel: 'Launch Store Portal',
        ctaRole: 'store_manager' as RoleId,
      },
    };
  }, [kpis, slaAlerts, units]);

  const currentLens = lenses[activeLens];

  return (
    <div className="h-full flex flex-col rounded-[24px] border border-[#D5E0EC] dark:border-[#243952] bg-white/92 dark:bg-[#0D1624]/92 backdrop-blur-2xl shadow-[0_28px_70px_-24px_rgba(16,32,51,0.22)] dark:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.75)] overflow-hidden">
      {/* Interactive Lens Tabs */}
      <div
        role="tablist"
        aria-label="Live precinct preview lenses"
        className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#D5E0EC] dark:border-[#1E3046] bg-[#F1F5FA]/90 dark:bg-[#08101C]/95 p-1.5 gap-1"
      >
        {(['command', 'twin', 'sla', 'store'] as const).map((lensId) => {
          const lens = lenses[lensId];
          const selected = activeLens === lensId;
          return (
            <button
              key={lensId}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveLens(lensId)}
              className={cn(
                'rounded-[10px] px-2.5 py-2 text-[11px] font-semibold transition-all cursor-pointer text-center whitespace-nowrap shrink-0',
                selected
                  ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E] shadow-xs'
                  : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
              )}
            >
              {lens.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Visual Stage: Either Photography or Interactive Schematic */}
      <div className="relative aspect-16/10 sm:aspect-16/9 w-full overflow-hidden bg-[#08101C]">
        <AnimatePresence mode="wait">
          {currentLens.id === 'twin' ? (
            <motion.div
              key="twin-schematic"
              initial={prefersReducedMotion ? false : { opacity: 0.35 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.35 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0"
            >
              <InteractiveSchematicPreview />
            </motion.div>
          ) : (
            <motion.div
              key={currentLens.id}
              initial={prefersReducedMotion ? false : { opacity: 0.35, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.35 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <Image
                src={currentLens.imageSrc}
                alt={currentLens.imageAlt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 680px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070E18]/92 via-[#070E18]/35 to-[#070E18]/10" />
              <AtriumHeroSvg className="absolute inset-0 w-full h-full opacity-20 text-[#F7F0E5] pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col gap-1 text-[#F7F0E5]">
                <div className="text-[11px] font-medium tracking-wide text-[#E6C792]">
                  {currentLens.eyebrow}
                </div>
                <div className="font-display text-lg sm:text-xl font-semibold leading-snug">
                  {currentLens.headline}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live Metrics & Action Footer */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#D5E0EC] dark:border-[#1E3046]">
          <div>
            <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
              {currentLens.primaryMetricLabel}
            </div>
            <div className="font-display text-xl sm:text-2xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
              {currentLens.primaryMetricValue}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
              {currentLens.secondaryMetricLabel}
            </div>
            <div className="font-display text-sm sm:text-base font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] mt-1">
              {currentLens.secondaryMetricValue}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
            {currentLens.summary}
          </p>
          <button
            type="button"
            onClick={() => onLaunchRole(currentLens.ctaRole)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{currentLens.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
