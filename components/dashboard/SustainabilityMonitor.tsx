'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Droplets, Leaf, Zap } from 'lucide-react';
import {
  AnimatedCounter,
  SegmentedControl,
  SurfaceCard,
  StatusLabel,
} from '@/components/ui/primitives';

type SustainabilityTab = 'energy' | 'water' | 'carbon';

export function SustainabilityMonitor() {
  const [activeTab, setActiveTab] = useState<SustainabilityTab>('energy');
  const prefersReducedMotion = useReducedMotion();

  const metrics = {
    energy: {
      label: 'Energy Consumption (kWh)',
      current: 342180,
      unit: 'kWh',
      baseline: 400000,
      reductionPct: 14.5,
      status: 'Nominal · Solar PV Active',
      icon: Zap,
      color: '#D2B17C',
      secondaryLabel: 'Peak Demand',
      secondaryValue: '840 kW (Checkers / Builders)',
      description:
        'Monthly active power draw across Mall at Newmarket retail wings. 18% offset by rooftop solar PV arrays.',
    },
    water: {
      label: 'Water Usage & Recycled (kL)',
      current: 4890,
      unit: 'kL',
      baseline: 6200,
      reductionPct: 21.1,
      status: 'Borehole & Greywater Active',
      icon: Droplets,
      color: '#38BDF8',
      secondaryLabel: 'Recycled Volume',
      secondaryValue: '1,420 kL (Cooling & Irrigation)',
      description:
        'Water filtration and greywater harvesting supporting mall landscaping, restroom fixtures, and HVAC cooling towers.',
    },
    carbon: {
      label: 'Carbon Footprint Reduction',
      current: 186.4,
      unit: 'tCO₂e',
      baseline: 240.0,
      reductionPct: 22.3,
      status: 'Annual Target Exceeded',
      icon: Leaf,
      color: '#2E8B6E',
      secondaryLabel: 'Carbon Offset Rate',
      secondaryValue: '0.42 kg CO₂e / m² GLA',
      description:
        'Net avoided greenhouse gas emissions through energy efficiency, LED retrofits, and waste diversion initiatives.',
    },
  };

  const current = metrics[activeTab];
  const Icon = current.icon;
  const progressRatio = Math.min(1, Math.max(0, current.current / current.baseline));
  const circumference = 2 * Math.PI * 68;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <SurfaceCard glass className="p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="space-y-5">
        {/* Header & Segmented Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8C6730] dark:text-[#D2B17C]">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Precinct Sustainability Monitor</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              Environmental &amp; Utility Efficiency
            </h2>
          </div>
          <SegmentedControl<SustainabilityTab>
            ariaLabel="Sustainability metric category"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'energy', label: 'Energy', icon: Zap },
              { value: 'water', label: 'Water', icon: Droplets },
              { value: 'carbon', label: 'Carbon', icon: Leaf },
            ]}
          />
        </div>

        {/* Radial Gauge & Single-Elevation Telemetry Rows */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center py-1">
          <div className="md:col-span-4 flex justify-center">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  className="stroke-[#D5E0EC] dark:stroke-[#22344A]"
                  strokeWidth="12"
                  fill="none"
                />
                <motion.circle
                  cx="80"
                  cy="80"
                  r="68"
                  stroke={current.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  initial={prefersReducedMotion ? false : { strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-2">
                <Icon className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] mb-1" aria-hidden="true" />
                <span className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                  <AnimatedCounter
                    value={current.current}
                    decimals={current.unit === 'tCO₂e' ? 1 : 0}
                  />
                </span>
                <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] font-medium">
                  {current.unit}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-8 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#102033] dark:text-[#F7F0E5]">
                {current.label}
              </span>
              <StatusLabel tone="emerald" label={`-${current.reductionPct}% vs Baseline`} />
            </div>

            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
              {current.description}
            </p>

            <dl className="border-t border-[#DAE2EB] dark:border-[#22344A] divide-y divide-[#DAE2EB] dark:divide-[#22344A] text-xs">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#4A5B6E] dark:text-[#9CB0C6]">{current.secondaryLabel}</dt>
                <dd className="font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                  {current.secondaryValue}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#4A5B6E] dark:text-[#9CB0C6]">Baseline Allocation</dt>
                <dd className="font-mono tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                  {current.baseline.toLocaleString('en-ZA')} {current.unit}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-[#4A5B6E] dark:text-[#9CB0C6]">Status &amp; Verification</dt>
                <dd className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {current.status}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#DAE2EB] dark:border-[#22344A] flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
        <span>Mall at Newmarket Precinct Sustainability Audit</span>
        <span className="font-mono text-[10.5px] tabular-nums text-[#8C6730] dark:text-[#D2B17C]">
          ISO 14001 Compliant
        </span>
      </div>
    </SurfaceCard>
  );
}
