'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Activity, Droplets, Leaf, Zap, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatedCounter, SurfaceCard, StatusLabel } from '@/components/ui/primitives';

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
      color: '#E6C995',
      secondaryLabel: 'Peak Demand',
      secondaryValue: '840 kW (Checkers / Builders)',
      description: 'Monthly active power draw across Mall at Newmarket retail wings. 18% offset by rooftop solar PV arrays.',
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
      description: 'Water filtration and greywater harvesting supporting mall landscaping, restroom fixtures, and HVAC cooling towers.',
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
      description: 'Net avoided greenhouse gas emissions through energy efficiency, LED retrofits, and waste diversion initiatives.',
    },
  };

  const current = metrics[activeTab];
  const Icon = current.icon;
  const progressRatio = Math.min(1, Math.max(0, current.current / current.baseline));
  const circumference = 2 * Math.PI * 68;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <SurfaceCard glass className="p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="space-y-4">
        {/* Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8C6730] dark:text-[#D2B17C]">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Precinct Sustainability Monitor</span>
            </div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5] mt-0.5">
              Environmental &amp; Utility Efficiency
            </h2>
          </div>
          <div className="inline-flex rounded-[10px] border border-[#D5E0EC] dark:border-[#22344A] bg-[#F1F5FA]/90 dark:bg-[#0B1523]/90 p-1 gap-1">
            {(['energy', 'water', 'carbon'] as const).map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer capitalize whitespace-nowrap',
                    selected
                      ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E] shadow-xs'
                      : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Radial Gauge & Main Value Display */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center py-2">
          <div className="sm:col-span-5 flex justify-center">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                {/* Background Track */}
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  className="stroke-[#D5E0EC] dark:stroke-[#22344A]"
                  strokeWidth="12"
                  fill="none"
                />
                {/* Animated Radial Gauge Value Ring */}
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
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none p-2">
                <span className="inline-flex p-1.5 rounded-full bg-white/80 dark:bg-[#15253A] shadow-xs mb-1 text-[#8C6730] dark:text-[#D2B17C]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                  <AnimatedCounter value={current.current} decimals={current.unit === 'tCO₂e' ? 1 : 0} />
                </span>
                <span className="text-[10px] text-[#4A5B6E] dark:text-[#9CB0C6] font-medium">
                  {current.unit}
                </span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                {current.label}
              </span>
              <StatusLabel tone="emerald" label={`-${current.reductionPct}% vs Baseline`} />
            </div>

            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
              {current.description}
            </p>

            <div className="rounded-[12px] bg-gradient-to-r from-[#F4F8FD] to-[#FBF6EC] dark:from-[#142234] dark:to-[#18293E] border border-[#DCE4EC] dark:border-[#24364C] p-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                <span>{current.secondaryLabel}</span>
                <span className="font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                  {current.secondaryValue}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                <span>Status &amp; Verification</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {current.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#D5E0EC] dark:border-[#22344A] flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
        <span>Mall at Newmarket Precinct Sustainability Audit</span>
        <span className="font-mono text-[10px] tabular-nums text-[#8C6730] dark:text-[#D2B17C]">
          ISO 14001 Compliant
        </span>
      </div>
    </SurfaceCard>
  );
}
