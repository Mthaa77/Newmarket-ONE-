'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { SurfaceCard, StatusLabel } from '@/components/ui/primitives';

export function AlertsAndMarketingOverview() {
  const router = useRouter();
  const { state, activeProperty, slaAlerts, slaAlertLeadHours, kpis } = useAppStore();

  const activeCampaign = state.campaigns.find(
    (c) => c.propertyId === activeProperty.id && c.status === 'open'
  );

  const activeExhibitions = state.exhibitionBookings.filter(
    (b) =>
      b.propertyId === activeProperty.id &&
      (b.status === 'confirmed' || b.status === 'provisional_hold')
  );

  const overdueTickets = state.tickets.filter(
    (t) => t.propertyId === activeProperty.id && t.status !== 'resolved' && t.status !== 'cancelled'
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Connected Alert & SLA Broadcast Hub */}
      <SurfaceCard glass className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-rose-500/12 text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  Advanced SLA &amp; Alert Broadcast Hub
                </h3>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                  Real-time maintenance work order monitoring &amp; multi-channel dispatch
                </p>
              </div>
            </div>
            <StatusLabel
              tone={slaAlerts.length > 0 ? 'coral' : 'emerald'}
              label={`${slaAlerts.length} Active Alerts`}
            />
          </div>

          <div className="grid grid-cols-3 border-y border-[#DAE2EB] dark:border-[#22344A] divide-x divide-[#DAE2EB] dark:divide-[#22344A] py-3 text-center">
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                {overdueTickets.length}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Open Tickets
              </div>
            </div>
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {kpis.overdueTicketsCount}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Overdue SLA
              </div>
            </div>
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-300">
                {slaAlerts.length}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Broadcast Queue
              </div>
            </div>
          </div>

          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
            Automated sweeps trigger SMS, WhatsApp, and dashboard notifications to contractors and facilities leads 4h–24h before maintenance due dates.
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[#DAE2EB] dark:border-[#22344A] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
            SLA Lead Window:{' '}
            <strong className="font-mono text-[#102033] dark:text-[#F7F0E5]">
              {slaAlertLeadHours} Hours
            </strong>
          </span>
          <button
            type="button"
            onClick={() => router.push('/maintenance')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>Open Maintenance Dispatch</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </SurfaceCard>

      {/* Connected Marketing & Promotional Courts Suite */}
      <SurfaceCard glass className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#9E7438]/12 text-[#8C6730] dark:text-[#D2B17C]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  Marketing &amp; Promotional Courts Suite
                </h3>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                  Seasonal campaigns, store offer submissions &amp; Atrium court scheduling
                </p>
              </div>
            </div>
            <StatusLabel
              tone="gold"
              label={activeCampaign ? activeCampaign.name : 'No Active Campaign'}
            />
          </div>

          <div className="grid grid-cols-3 border-y border-[#DAE2EB] dark:border-[#22344A] divide-x divide-[#DAE2EB] dark:divide-[#22344A] py-3 text-center">
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                {activeCampaign ? activeCampaign.submissions.length : 0}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Store Offers
              </div>
            </div>
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {activeCampaign
                  ? activeCampaign.submissions.filter((s) => s.reviewStatus === 'approved').length
                  : 0}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Approved Creative
              </div>
            </div>
            <div className="px-2">
              <div className="font-display text-xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C]">
                {activeExhibitions.length}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                Exhibition Courts
              </div>
            </div>
          </div>

          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] leading-relaxed">
            Coordinated omnichannel publishing across digital totems, mall app, website offers, and Atrium Banners with overlap protection.
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[#DAE2EB] dark:border-[#22344A] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
            Atrium Courts:{' '}
            <strong className="font-mono text-[#102033] dark:text-[#F7F0E5]">
              EX-01 to EX-04
            </strong>
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => router.push('/exhibitions')}
              className="text-xs font-semibold text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] hover:underline cursor-pointer"
            >
              Courts
            </button>
            <button
              type="button"
              onClick={() => router.push('/campaigns')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Launch Marketing Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
