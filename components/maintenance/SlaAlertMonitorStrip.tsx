'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FastForward,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatDateTimeZA } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { StatusLabel, SurfaceCard } from '@/components/ui/primitives';

interface SlaAlertMonitorStripProps {
  compact?: boolean;
  onSelectTicket?: (ticketId: string) => void;
}

const LEAD_OPTIONS: Array<4 | 8 | 12 | 24> = [4, 8, 12, 24];

export function SlaAlertMonitorStrip({
  compact = false,
  onSelectTicket,
}: SlaAlertMonitorStripProps) {
  const {
    state,
    slaAlerts,
    slaAlertLeadHours,
    setSlaAlertLeadHours,
    dismissSlaAlert,
    dismissedSlaAlertIds,
    resetDismissedSlaAlerts,
    advanceDemoClockHours,
    resetDemoClock,
  } = useAppStore();

  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(!compact);

  const overdueCount = slaAlerts.filter((a) => a.evaluation.bucket === 'overdue').length;
  const approachingCount = slaAlerts.filter(
    (a) => a.evaluation.bucket === 'critical_soon' || a.evaluation.bucket === 'warning_soon'
  ).length;

  const isClockShifted = state.demoClockIso !== '2026-11-26T09:15:00+02:00';

  if (slaAlerts.length === 0 && dismissedSlaAlertIds.length === 0 && !isClockShifted) {
    return null;
  }

  return (
    <SurfaceCard
      glass
      aria-label="Automated Maintenance SLA Alert Monitor"
      className={cn(
        'overflow-hidden border transition-colors',
        overdueCount > 0
          ? 'border-rose-500/35 bg-gradient-to-r from-rose-500/[0.06] via-white/88 to-[#FBF7EF]/90 dark:from-rose-500/[0.11] dark:via-[#111E2F]/92 dark:to-[#101C2C]/92'
          : approachingCount > 0
          ? 'border-amber-500/35 bg-gradient-to-r from-amber-500/[0.06] via-white/88 to-[#FBF7EF]/90 dark:from-amber-500/[0.10] dark:via-[#111E2F]/92 dark:to-[#101C2C]/92'
          : 'border-[#D5E0EC] dark:border-[#243952]'
      )}
    >
      <div className="p-4 sm:p-5 space-y-3.5">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border',
                overdueCount > 0
                  ? 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                  : approachingCount > 0
                  ? 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
              )}
            >
              <BellRing className="h-4.5 w-4.5" aria-hidden="true" />
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm sm:text-[15px] font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  Automated Maintenance SLA Alert Monitor
                </h2>
                {overdueCount > 0 && (
                  <StatusLabel tone="coral" label={`${overdueCount} Overdue`} />
                )}
                {approachingCount > 0 && (
                  <StatusLabel tone="amber" label={`${approachingCount} Approaching Due`} />
                )}
                {slaAlerts.length === 0 && (
                  <StatusLabel tone="emerald" label="All Active SLAs Nominal" />
                )}
              </div>
              <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                Continuously monitors open work orders against <span className="font-mono tabular-nums">{formatDateTimeZA(state.demoClockIso)}</span> and notifies scoped roles within <span className="font-mono tabular-nums">{slaAlertLeadHours}h</span> of SLA due.
              </p>
            </div>
          </div>

          {/* Interactive Threshold & Simulation Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-white/75 dark:bg-[#0D1624]/80 p-1">
              <span className="px-2 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] whitespace-nowrap">
                Warn Window:
              </span>
              {LEAD_OPTIONS.map((hours) => {
                const active = slaAlertLeadHours === hours;
                return (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setSlaAlertLeadHours(hours)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-[7px] px-2 py-1 text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-[#13263B] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                        : 'text-[#4A5B6E] dark:text-[#9CB0C6] hover:bg-[#EDF2F8] dark:hover:bg-[#19283D]'
                    )}
                  >
                    {hours}h
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => advanceDemoClockHours(4)}
              title="Advance simulated SAST clock by +4 hours to test approaching SLA escalation"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-white/80 dark:bg-[#132236] px-2.5 py-1.5 text-[11px] font-medium text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FastForward className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
              <span>Sim +4h Clock</span>
            </button>

            {isClockShifted && (
              <button
                type="button"
                onClick={resetDemoClock}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-white/80 dark:bg-[#132236] px-2.5 py-1.5 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset Clock</span>
              </button>
            )}

            {dismissedSlaAlertIds.length > 0 && (
              <button
                type="button"
                onClick={resetDismissedSlaAlerts}
                className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline px-1.5 cursor-pointer whitespace-nowrap"
              >
                Restore ({dismissedSlaAlertIds.length})
              </button>
            )}

            {slaAlerts.length > 0 && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-label={expanded ? 'Collapse SLA alerts list' : 'Expand SLA alerts list'}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-white/80 dark:bg-[#132236] px-2.5 py-1.5 text-[11px] font-medium text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 cursor-pointer whitespace-nowrap"
              >
                <span>{expanded ? 'Hide Queue' : `Show ${slaAlerts.length}`}</span>
                {expanded ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Active Triggered SLA Alert Rows */}
        <AnimatePresence initial={false}>
          {expanded && slaAlerts.length > 0 && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-hidden"
            >
              {slaAlerts.map(({ alertId, ticket, evaluation }) => {
                const isOverdue = evaluation.bucket === 'overdue';
                const isCritical = evaluation.bucket === 'critical_soon';
                return (
                  <div
                    key={alertId}
                    className={cn(
                      'rounded-[14px] border p-3.5 flex flex-col justify-between gap-2.5 transition-colors',
                      isOverdue || isCritical
                        ? 'border-rose-500/35 bg-white/85 dark:bg-[#131F31]/90'
                        : 'border-amber-500/35 bg-white/85 dark:bg-[#131F31]/90'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isOverdue ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                        )}
                        <span className="font-mono text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] truncate">
                          {ticket.ticketNumber}
                        </span>
                      </div>
                      <StatusLabel
                        tone={isOverdue || isCritical ? 'coral' : 'amber'}
                        label={evaluation.countdownLabel}
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                        {ticket.title}
                      </div>
                      <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] truncate mt-0.5">
                        {ticket.locationLabel} · Due {formatDateTimeZA(ticket.slaDueAt)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DAE2EB]/70 dark:border-[#24364C]">
                      <button
                        type="button"
                        onClick={() => dismissSlaAlert(alertId)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Acknowledge</span>
                      </button>

                      {onSelectTicket ? (
                        <button
                          type="button"
                          onClick={() => onSelectTicket(ticket.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                        >
                          <span>Inspect Work Order</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <Link
                          href={`/maintenance?ticket=${ticket.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline"
                        >
                          <span>Inspect Work Order</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SurfaceCard>
  );
}
