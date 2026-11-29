'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Megaphone,
  Pause,
  Phone,
  Play,
  Plus,
  Sparkles,
  Store,
  TrendingUp,
  UploadCloud,
  Users,
  Wrench,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  NEWMARKET_HISTORICAL_MILESTONES,
  NEWMARKET_MANAGEMENT_CONTACTS,
  NEWMARKET_PRECINCT_DESTINATIONS,
  NEWMARKET_PROPERTY_FACTS,
} from '@/lib/newmarket-dossier';
import {
  can,
  computeFootfallSummary,
  computePropertyKPIs,
  deriveCategoryMix,
  formatDateTimeZA,
  formatDateZA,
  formatSqm,
  formatZAR,
  getVisibleTickets,
} from '@/lib/domain';
import { evaluateTicketSlaState } from '@/lib/maintenance-alerts';
import { getEscalationContactsForRole, getRoleDashboardDescriptor } from '@/lib/profiles';
import { useAppStore } from '@/lib/store';
import { SlaAlertMonitorStrip } from '@/components/maintenance/SlaAlertMonitorStrip';
import {
  AnimatedCounter,
  DemoBannerNote,
  KpiStatCard,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import { AtriumHeroSvg } from './AtriumHeroSvg';
import { SustainabilityMonitor } from './SustainabilityMonitor';
import { AlertsAndMarketingOverview } from './AlertsAndMarketingOverview';
import { RolePersonaWorkbench } from './RolePersonaWorkbench';
import { ROLE_META } from '@/components/shell/ProfileSwitcherPopover';
import { cn } from '@/lib/utils';

const TurnoverFootfallChart = dynamic(
  () => import('./CommandCentreCharts').then((m) => m.TurnoverFootfallChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full rounded-[14px] bg-[#EAEFF5]/70 dark:bg-[#162436]" />
    ),
  }
);

const OccupancyDonutChart = dynamic(
  () => import('./CommandCentreCharts').then((m) => m.OccupancyDonutChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full rounded-full bg-[#EAEFF5]/70 dark:bg-[#162436]" />
    ),
  }
);

const PIE_COLORS = [
  '#D2B17C',
  '#2E8B6E',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#F59E0B',
  '#64748B',
  '#475569',
];

export function CommandCentre() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const {
    state,
    activeUser,
    activeProperty,
    kpis,
    slaAlertLeadHours,
    slaAlerts,
    setGuidedStep,
    openOnboarding,
  } = useAppStore();

  const [periodWindow, setPeriodWindow] = useState<'3m' | '6m'>('6m');
  const [chartView, setChartView] = useState<'chart' | 'table'>('chart');
  const [queueFilter, setQueueFilter] = useState<'all' | 'approaching' | 'overdue' | 'verify'>('all');
  const [liveCadenceActive, setLiveCadenceActive] = useState(true);
  const [liveFootfallOffset, setLiveFootfallOffset] = useState(0);

  // Subtle simulated footfall cadence for live counter demonstration (pauses cleanly when toggled or reduced-motion)
  useEffect(() => {
    if (!liveCadenceActive || prefersReducedMotion) return;
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      const increment = 4 + ((step * 3) % 7);
      setLiveFootfallOffset((prev) => prev + increment);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [liveCadenceActive, prefersReducedMotion]);

  const retailersById = useMemo(
    () => new Map(state.retailers.map((r) => [r.id, r])),
    [state.retailers]
  );

  const footfallSummary = useMemo(
    () => computeFootfallSummary(state, activeProperty.id, periodWindow === '3m' ? 3 : 6),
    [state, activeProperty.id, periodWindow]
  );

  const monthlySeries = useMemo(() => {
    const periods = state.reportingPeriods
      .filter((p) => p.propertyId === activeProperty.id)
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    const sliced = periodWindow === '3m' ? periods.slice(-3) : periods.slice(-6);

    return sliced.map((p) => {
      const returns = state.salesReturns.filter(
        (r) => r.propertyId === activeProperty.id && r.periodId === p.id
      );
      const approved = returns.filter((r) => r.status === 'approved');
      const totalCents = approved.reduce((s, r) => s + (r.amountCents ?? 0), 0);
      return {
        label: p.label.replace(' 2026', ''),
        turnoverMillions: Number((totalCents / 100 / 1_000_000).toFixed(2)),
        turnoverCents: totalCents,
        footfallThousands: Math.round(p.footfallTotal / 1000),
        footfallTotal: p.footfallTotal,
        completionPct: returns.length > 0 ? Math.round((approved.length / returns.length) * 100) : 0,
      };
    });
  }, [state.reportingPeriods, state.salesReturns, activeProperty.id, periodWindow]);

  const portfolioSummary = useMemo(() => {
    if (activeUser.role !== 'executive') return [];
    return state.properties.map((p) => ({
      property: p,
      metrics: computePropertyKPIs(state, p.id),
    }));
  }, [activeUser.role, state]);

  if (activeUser.role === 'store_manager') {
    return <RetailerPortalHome />;
  }
  if (activeUser.role === 'contractor') {
    return <ContractorPortalHome />;
  }

  const canSeeTurnover = can(activeUser, 'view:confidential_turnover');
  const visibleTickets = getVisibleTickets(activeUser, state.tickets, activeProperty.id);
  const openTicketsQueue = visibleTickets
    .filter((t) => {
      if (t.status === 'resolved' || t.status === 'cancelled') return false;
      const slaEval = evaluateTicketSlaState(t, state.demoClockIso, {
        warningLeadHours: slaAlertLeadHours,
      });
      if (queueFilter === 'approaching') {
        return slaEval.bucket === 'critical_soon' || slaEval.bucket === 'warning_soon';
      }
      if (queueFilter === 'overdue') return slaEval.bucket === 'overdue';
      if (queueFilter === 'verify') return t.status === 'awaiting_verification';
      return true;
    })
    .sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime())
    .slice(0, 5);

  const categoryMix = deriveCategoryMix(
    state.units,
    state.occupancies,
    retailersById,
    activeProperty.id
  );

  const occupancyRingData = [
    { name: 'Occupied Units', value: kpis.occupiedUnits, color: '#D2B17C' },
    { name: 'Vacant / Fit-Out', value: kpis.vacantUnits, color: '#2B3F56' },
  ];

  const activeCampaign = state.campaigns.find(
    (c) => c.propertyId === activeProperty.id && c.status === 'open'
  );
  const campInvites = activeCampaign?.invitations ?? [];
  const campSubmitted = campInvites.filter((i) => i.response === 'submitted').length;
  const campAccepted = campInvites.filter((i) => i.response === 'accepted').length;
  const campPending = campInvites.filter((i) => i.response === 'invited').length;

  const scopedActivities = state.activities
    .filter((a) => {
      if (a.propertyId !== activeProperty.id) return false;
      if (a.restricted && !canSeeTurnover) return false;
      return true;
    })
    .slice(0, 6);

  const liveNovFootfall = footfallSummary.latestFootfallTotal + liveFootfallOffset;
  const liveWindowFootfall = footfallSummary.windowFootfallTotal + liveFootfallOffset;
  const liveDailyFootfall = Math.round(liveNovFootfall / 30);

  const roleMeta = ROLE_META[activeUser.role] ?? ROLE_META.centre_manager;
  const ActiveRoleIcon = roleMeta.icon;
  const descriptor = getRoleDashboardDescriptor(activeUser, kpis, slaAlerts.length);

  return (
    <div className="space-y-6">
      {/* Editorial Architectural Hero */}
      <SurfaceCard
        glass
        className="overflow-hidden p-6 sm:p-8 bg-gradient-to-br from-[#FFFFFF]/95 via-[#FBF7EE]/92 to-[#EAF2FC]/95 dark:from-[#0F1E31]/95 dark:via-[#13243A]/92 dark:to-[#0A1422]/95 border-[#D5E0EC] dark:border-[#283E58]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-5 relative z-10">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className={cn('inline-flex items-center gap-1.5 font-semibold', roleMeta.accentText)}>
                  <ActiveRoleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{activeUser.roleLabel}</span>
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="text-[#8C6730] dark:text-[#D2B17C] font-medium">
                  {activeUser.organization ?? activeProperty.name}
                </span>
                <span aria-hidden="true" className="text-[#94A3B8]">·</span>
                <span className="text-[#4A5B6E] dark:text-[#9CB0C6]">
                  {activeUser.isPublishedLeader ? 'Published Leadership' : 'Operational Sandbox'}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-[38px] leading-[1.08] tracking-tight font-semibold text-[#102033] dark:text-[#F7F0E5] text-balance">
                {descriptor.greetingPrefix} {activeUser.name}
              </h1>

              <p className="text-sm text-[#4A5B6E] dark:text-[#B8C7D8] max-w-2xl leading-relaxed">
                {descriptor.summary}
              </p>

              <div className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#8DA2BA]">
                {descriptor.escalationNote} · {formatDateTimeZA(state.demoClockIso)}
              </div>
            </div>

            <div className="space-y-4">
              {/* Hairline Role-Adaptive Benchmark Strip */}
              <div className="grid grid-cols-3 border-y border-[#DAE2EB] dark:border-[#22344A] divide-x divide-[#DAE2EB] dark:divide-[#22344A] py-2.5 text-xs">
                {descriptor.benchmarks.map((bench, idx) => (
                  <div
                    key={bench.label}
                    className={cn(idx === 0 ? 'pr-3' : idx === 1 ? 'px-3' : 'pl-3')}
                  >
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                      {bench.label}
                    </div>
                    <div className="font-display text-base sm:text-lg font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5] truncate">
                      {bench.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Focused Action Row */}
              <div className="flex flex-wrap items-center gap-2.5">
                <PrimaryButton
                  type="button"
                  onClick={() => router.push(descriptor.primaryCtaHref)}
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span>{descriptor.primaryCtaLabel}</span>
                </PrimaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => router.push(descriptor.secondaryCtaHref)}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>{descriptor.secondaryCtaLabel}</span>
                </SecondaryButton>
                <button
                  type="button"
                  onClick={() => setGuidedStep(0)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#102033] dark:text-[#F7F0E5] hover:text-[#9E7438] dark:hover:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Guided Tour</span>
                </button>
                <button
                  type="button"
                  onClick={() => openOnboarding('welcome')}
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#9E7438] dark:hover:text-[#D2B17C] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Onboarding</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 hidden sm:block">
            <div className="relative h-full min-h-[250px] w-full overflow-hidden rounded-[18px] border border-[#D2B17C]/35 bg-gradient-to-br from-[#122236] to-[#0B1523] shadow-lg">
              <Image
                src="/images/newmarket-atrium-hero.jpg"
                alt="Mall at Newmarket sunlit architectural atrium"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 480px"
                referrerPolicy="no-referrer"
                className="object-cover opacity-88 dark:opacity-78"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09121E]/88 via-[#09121E]/25 to-transparent" />
              <AtriumHeroSvg className="absolute inset-0 w-full h-full opacity-35 text-[#F7F0E5] pointer-events-none" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-[#F7F0E5]">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E6C792]">
                    {descriptor.kicker}
                  </div>
                  <div className="font-display text-sm font-semibold tabular-nums">
                    {kpis.occupiedUnits} Active Stores · {kpis.vacantUnits} Available / Fit-Out
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#E6C792] whitespace-nowrap shrink-0">
                  {slaAlerts.length} SLA Alert{slaAlerts.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Automated Maintenance SLA Alert Monitor */}
      <SlaAlertMonitorStrip />

      {/* Executive Portfolio Strip */}
      {activeUser.role === 'executive' && portfolioSummary.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portfolioSummary.map(({ property, metrics }) => (
            <SurfaceCard key={property.id} glass className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#8C6730] dark:text-[#D2B17C] font-medium">
                    Portfolio Asset · {property.city}
                  </div>
                  <h2 className="font-display text-lg font-semibold mt-0.5 text-[#102033] dark:text-[#F7F0E5]">
                    {property.name}
                  </h2>
                </div>
                <StatusLabel tone="gold" label={`${metrics.unitOccupancyPct ?? 0}% Units`} />
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-[#DAE2EB] dark:border-[#22344A] text-xs">
                <div>
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Area Occupancy</div>
                  <div className="font-display text-base font-semibold tabular-nums mt-0.5">
                    {metrics.areaOccupancyPct !== null ? (
                      <AnimatedCounter value={metrics.areaOccupancyPct} decimals={1} suffix="%" />
                    ) : (
                      '—%'
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Approved Turnover</div>
                  <div className="font-display text-base font-semibold tabular-nums mt-0.5">
                    {formatZAR(metrics.approvedTurnoverCents)}
                  </div>
                </div>
                <div>
                  <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Open Requests</div>
                  <div className="font-display text-base font-semibold tabular-nums mt-0.5">
                    <AnimatedCounter value={metrics.openTicketsCount} />
                  </div>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      {/* 4 Derived KPI Cards Anchoring Executive Telemetry Above the Spatial Twin */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <KpiStatCard
          label="Unit Occupancy"
          numericValue={kpis.unitOccupancyPct}
          decimals={1}
          suffix="%"
          value={kpis.unitOccupancyPct !== null ? `${kpis.unitOccupancyPct}%` : 'N/A'}
          meta={`${kpis.occupiedUnits} / ${kpis.totalRentableUnits} units · ${kpis.vacantUnits} vacant or fit-out`}
          icon={Store}
          progressPct={kpis.unitOccupancyPct}
          tone="gold"
          onClick={() => router.push('/tenants')}
        />

        <KpiStatCard
          label="Area Occupancy (m²)"
          numericValue={kpis.areaOccupancyPct}
          decimals={1}
          suffix="%"
          value={kpis.areaOccupancyPct !== null ? `${kpis.areaOccupancyPct}%` : 'N/A'}
          meta={`${formatSqm(kpis.occupiedSqm)} / ${formatSqm(kpis.totalRentableSqm)} leased GLA`}
          icon={Building2}
          progressPct={kpis.areaOccupancyPct}
          tone="emerald"
          onClick={() => router.push('/map')}
        />

        <KpiStatCard
          label="Open Maintenance"
          numericValue={kpis.openTicketsCount}
          value={kpis.openTicketsCount}
          meta={
            <span className="inline-flex items-center gap-2">
              <StatusLabel
                tone={kpis.overdueTicketsCount > 0 ? 'coral' : 'emerald'}
                label={`${kpis.overdueTicketsCount} overdue`}
              />
              <span aria-hidden="true" className="text-[#64748B]">·</span>
              <span>{kpis.awaitingVerificationCount} to verify</span>
            </span>
          }
          icon={Wrench}
          progressPct={
            kpis.openTicketsCount > 0
              ? Math.max(10, 100 - Math.round((kpis.overdueTicketsCount / kpis.openTicketsCount) * 100))
              : 100
          }
          tone={kpis.overdueTicketsCount > 0 ? 'coral' : 'emerald'}
          onClick={() => router.push('/maintenance')}
        />

        {canSeeTurnover ? (
          <KpiStatCard
            label="Nov 2026 Reporting"
            numericValue={kpis.reportingCompletionPct}
            decimals={1}
            suffix="%"
            value={kpis.reportingCompletionPct !== null ? `${kpis.reportingCompletionPct}%` : 'N/A'}
            meta={`${kpis.reportingApprovedCount} / ${kpis.reportingExpectedCount} approved · ${kpis.reportingMissingCount} missing`}
            icon={BarChart3}
            progressPct={kpis.reportingCompletionPct}
            tone="gold"
            onClick={() => router.push('/reporting')}
          />
        ) : (
          <KpiStatCard
            label="Campaign Participation"
            numericValue={kpis.campaignParticipationPct}
            decimals={1}
            suffix="%"
            value={kpis.campaignParticipationPct !== null ? `${kpis.campaignParticipationPct}%` : 'N/A'}
            meta={`${kpis.activeCampaignsCount} active campaigns · ${kpis.expiringCertsCount} compliance alerts`}
            icon={Sparkles}
            progressPct={kpis.campaignParticipationPct}
            tone="amber"
            onClick={() => router.push('/campaigns')}
          />
        )}
      </motion.div>

      {/* Flagship Spatial Overview Stage (3D Architectural Twin + 2D Floorplan) & Role Workbench */}
      <RolePersonaWorkbench />

      {/* Main Analytics, Animated Footfall Counters & Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard glass className="lg:col-span-8 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                {canSeeTurnover
                  ? 'Monthly Approved Turnover & Footfall (Sample)'
                  : 'Monthly Centre Footfall & Operational Cadence'}
              </h2>
              <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5">
                {canSeeTurnover
                  ? 'Derived from approved ZAR sales returns (missing returns excluded, never zeroed).'
                  : 'Confidential ZAR sales figures restricted to Finance & Executive roles.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLiveCadenceActive((v) => !v)}
                aria-pressed={liveCadenceActive}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#D5E0EC] dark:border-[#243952] bg-[#F3F6FA] dark:bg-[#132236] px-2.5 py-1.5 text-[11px] font-medium text-[#102033] dark:text-[#F7F0E5] hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {liveCadenceActive ? (
                  <Pause className="h-3 w-3 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                ) : (
                  <Play className="h-3 w-3 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
                )}
                <span>{liveCadenceActive ? 'Live Footfall Pulse: On' : 'Live Footfall Pulse: Paused'}</span>
              </button>
              <SegmentedControl<'3m' | '6m'>
                ariaLabel="Select period window"
                value={periodWindow}
                onChange={setPeriodWindow}
                options={[
                  { value: '3m', label: '3M' },
                  { value: '6m', label: '6M' },
                ]}
              />
              <SegmentedControl<'chart' | 'table'>
                ariaLabel="Select display view"
                value={chartView}
                onChange={setChartView}
                options={[
                  { value: 'chart', label: 'Chart' },
                  { value: 'table', label: 'Table' },
                ]}
              />
            </div>
          </div>

          {/* Animated Footfall Telemetry Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-[#DAE2EB] dark:border-[#22344A] divide-y sm:divide-y-0 sm:divide-x divide-[#DAE2EB] dark:divide-[#22344A] mb-5 py-3">
            <div className="py-2 sm:py-0 sm:pr-4">
              <div className="flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                <span>{footfallSummary.latestPeriodLabel} Footfall (Demo)</span>
                <Users className="h-3.5 w-3.5 text-[#3B82F6] dark:text-[#60A5FA]" aria-hidden="true" />
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <AnimatedCounter
                  value={liveNovFootfall}
                  className="font-display text-xl sm:text-2xl font-semibold text-[#102033] dark:text-[#F7F0E5]"
                />
                {footfallSummary.footfallDeltaPct !== null && (
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {footfallSummary.footfallDeltaPct >= 0 ? '+' : ''}
                    {footfallSummary.footfallDeltaPct}% MoM
                  </span>
                )}
              </div>
            </div>

            <div className="py-2 sm:py-0 sm:px-4">
              <div className="flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                <span>{periodWindow.toUpperCase()} Cumulative Footfall</span>
                <TrendingUp className="h-3.5 w-3.5 text-[#9E7438] dark:text-[#D2B17C]" aria-hidden="true" />
              </div>
              <div className="mt-1">
                <AnimatedCounter
                  value={liveWindowFootfall}
                  className="font-display text-xl sm:text-2xl font-semibold text-[#102033] dark:text-[#F7F0E5]"
                />
              </div>
            </div>

            <div className="py-2 sm:py-0 sm:pl-4">
              <div className="flex items-center justify-between text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                <span>Daily Average Cadence</span>
                <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <AnimatedCounter
                  value={liveDailyFootfall}
                  className="font-display text-xl sm:text-2xl font-semibold text-[#102033] dark:text-[#F7F0E5]"
                />
                <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">visits / day</span>
              </div>
            </div>
          </div>

          {chartView === 'chart' ? (
            <div className="h-[250px] w-full">
              <TurnoverFootfallChart data={monthlySeries} canSeeTurnover={canSeeTurnover} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#DAE2EB] dark:border-[#22344A] text-[#4A5B6E] dark:text-[#9CB0C6]">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Period</th>
                    {canSeeTurnover && (
                      <th className="py-2.5 px-4 font-medium text-right">Approved Turnover</th>
                    )}
                    <th className="py-2.5 px-4 font-medium text-right">Footfall (Demo)</th>
                    <th className="py-2.5 pl-4 font-medium text-right">Returns Approved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DAE2EB] dark:divide-[#22344A] tabular-nums">
                  {monthlySeries.map((row) => (
                    <tr key={row.label}>
                      <td className="py-2.5 pr-4 font-medium">{row.label} 2026</td>
                      {canSeeTurnover && (
                        <td className="py-2.5 px-4 text-right">{formatZAR(row.turnoverCents)}</td>
                      )}
                      <td className="py-2.5 px-4 text-right">
                        {new Intl.NumberFormat('en-ZA').format(row.footfallTotal)}
                      </td>
                      <td className="py-2.5 pl-4 text-right">{row.completionPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard glass className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Occupancy &amp; Category Mix
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5 tabular-nums">
              {kpis.occupiedUnits} leased · {kpis.vacantUnits} available/fit-out ({formatSqm(kpis.totalRentableSqm)})
            </p>
          </div>

          <div className="h-[176px] w-full relative my-2">
            <OccupancyDonutChart data={occupancyRingData} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display text-2xl font-semibold tabular-nums text-[#102033] dark:text-[#F7F0E5]">
                {kpis.unitOccupancyPct !== null ? (
                  <AnimatedCounter value={kpis.unitOccupancyPct} decimals={1} suffix="%" />
                ) : (
                  '—%'
                )}
              </span>
              <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Units</span>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#DAE2EB] dark:border-[#22344A]">
            {categoryMix.slice(0, 5).map((cat, idx) => (
              <div key={cat.category} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[#102033] dark:text-[#F7F0E5]">
                    {cat.category}
                  </span>
                </div>
                <span className="tabular-nums text-[#4A5B6E] dark:text-[#9CB0C6] shrink-0">
                  {cat.units} · {formatSqm(cat.areaSqm)}
                </span>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Sustainability Monitor Widget */}
      <SustainabilityMonitor />

      {/* Alerts & Marketing Overview Section */}
      <AlertsAndMarketingOverview />

      {/* Operational Queues & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Maintenance Queue with Interactive Filter */}
        <SurfaceCard glass className="lg:col-span-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold">Maintenance Priority Queue</h2>
              <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                Sorted by nearest SLA deadline
              </p>
            </div>
            <Link
              href="/maintenance"
              className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
            >
              View All →
            </Link>
          </div>

          <div className="mb-3.5">
            <SegmentedControl<'all' | 'approaching' | 'overdue' | 'verify'>
              ariaLabel="Filter priority queue"
              value={queueFilter}
              onChange={setQueueFilter}
              options={[
                { value: 'all', label: 'All Open' },
                { value: 'approaching', label: 'Due Soon' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'verify', label: 'To Verify' },
              ]}
            />
          </div>

          <div className="space-y-3">
            {openTicketsQueue.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-[#DAE2EB] dark:border-[#22344A] p-6 text-center text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                No open tickets match this priority filter.
              </div>
            ) : (
              openTicketsQueue.map((tkt) => {
                const slaEval = evaluateTicketSlaState(tkt, state.demoClockIso, {
                  warningLeadHours: slaAlertLeadHours,
                });
                const overdue = slaEval.bucket === 'overdue';
                const approaching =
                  slaEval.bucket === 'critical_soon' || slaEval.bucket === 'warning_soon';
                return (
                  <Link
                    key={tkt.id}
                    href={`/maintenance?ticket=${tkt.id}`}
                    className="block rounded-[14px] border border-[#DAE2EB]/90 dark:border-[#22344A] bg-white/55 dark:bg-[#142235]/55 p-3.5 hover:-translate-y-0.5 hover:border-[#9E7438]/60 dark:hover:border-[#D2B17C]/55 transition-all duration-150"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                        {tkt.ticketNumber}
                      </span>
                      <StatusLabel
                        tone={
                          overdue || slaEval.bucket === 'critical_soon'
                            ? 'coral'
                            : approaching || tkt.status === 'awaiting_verification'
                            ? 'amber'
                            : 'blue'
                        }
                        label={
                          overdue || approaching
                            ? slaEval.countdownLabel
                            : tkt.status.replace('_', ' ')
                        }
                      />
                    </div>
                    <div className="text-sm font-medium mt-1 truncate">{tkt.title}</div>
                    <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-0.5 truncate">
                      {tkt.locationLabel} · Due {formatDateTimeZA(tkt.slaDueAt)}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </SurfaceCard>

        {/* Campaign Participation & Priorities */}
        <SurfaceCard glass className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold">Campaign Participation</h2>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                  {activeCampaign?.name ?? 'No active campaign'}
                </p>
              </div>
              <Link
                href="/campaigns"
                className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
              >
                Studio →
              </Link>
            </div>

            {activeCampaign && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 text-center border-y border-[#DAE2EB] dark:border-[#22344A] divide-x divide-[#DAE2EB] dark:divide-[#22344A] py-3">
                  <div className="px-2">
                    <div className="font-display text-xl font-semibold tabular-nums">
                      <AnimatedCounter value={campSubmitted} />
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Submitted</div>
                  </div>
                  <div className="px-2">
                    <div className="font-display text-xl font-semibold tabular-nums">
                      <AnimatedCounter value={campAccepted} />
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Accepted</div>
                  </div>
                  <div className="px-2">
                    <div className="font-display text-xl font-semibold tabular-nums">
                      <AnimatedCounter value={campPending} />
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Awaiting</div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6] mb-1.5">
                    Actionable Priorities
                  </div>
                  <div className="divide-y divide-[#DAE2EB] dark:divide-[#22344A] border-y border-[#DAE2EB] dark:border-[#22344A]">
                    <Link
                      href="/campaigns"
                      className="flex items-center justify-between py-2.5 text-xs hover:text-[#8C6730] dark:hover:text-[#D2B17C] transition-colors"
                    >
                      <span>Submissions pending review</span>
                      <span className="font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C]">
                        {activeCampaign.submissions.filter((s) => s.reviewStatus === 'submitted').length} →
                      </span>
                    </Link>
                    <Link
                      href="/exhibitions"
                      className="flex items-center justify-between py-2.5 text-xs hover:text-[#8C6730] dark:hover:text-[#D2B17C] transition-colors"
                    >
                      <span>Exhibition requests &amp; holds</span>
                      <span className="font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C]">
                        {
                          state.exhibitionBookings.filter(
                            (b) => b.status === 'requested' || b.status === 'provisional_hold'
                          ).length
                        }{' '}
                        →
                      </span>
                    </Link>
                    <Link
                      href="/leasing"
                      className="flex items-center justify-between py-2.5 text-xs hover:text-[#8C6730] dark:hover:text-[#D2B17C] transition-colors"
                    >
                      <span>Expiring / expired compliance certs</span>
                      <span className="font-semibold tabular-nums text-amber-600 dark:text-amber-300">
                        {kpis.expiringCertsCount} →
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#DAE2EB] dark:border-[#22344A] text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
            Deadline: {activeCampaign ? formatDateZA(activeCampaign.submissionDeadline) : '—'} · Simulated notifications only
          </div>
        </SurfaceCard>

        {/* Scoped Activity Feed */}
        <SurfaceCard glass className="lg:col-span-3 p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold">Recent Activity</h2>
          <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mb-4">
            Scoped operational audit trail
          </p>
          <ol className="space-y-3.5">
            {scopedActivities.map((act) => (
              <li
                key={act.id}
                className="text-xs space-y-0.5 pb-3 border-b border-[#DAE2EB] dark:border-[#22344A] last:border-0 last:pb-0"
              >
                <div className="font-medium text-[#102033] dark:text-[#F7F0E5]">
                  {act.summary}
                </div>
                <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                  {act.actorName} · {formatDateTimeZA(act.occurredAt)}
                </div>
              </li>
            ))}
          </ol>
        </SurfaceCard>
      </div>

        {/* Centre Governance, Trading Hours & Broader Precinct Context */}
      <SurfaceCard glass className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Centre Profile, Trading Hours &amp; Precinct Governance
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              {NEWMARKET_PROPERTY_FACTS.dossierVersion} · Multi-source published GLA (42,488–43,776.65 m²) paired with wider {NEWMARKET_PROPERTY_FACTS.precinctLandHa} ha Newmarket Park precinct boundaries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              href="/tenants?view=precinct"
              className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] hover:text-[#8C6730] dark:hover:text-[#D2B17C] transition-colors"
            >
              Full Dossier &amp; Governance →
            </Link>
            <a
              href={NEWMARKET_PROPERTY_FACTS.websiteUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline"
            >
              <span>mallatnewmarket.co.za</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-5">
          {/* Published Property Specs & Trading Hours */}
          <div className="lg:col-span-4 space-y-3 text-xs">
            <div className="flex items-start gap-2 text-[#102033] dark:text-[#F7F0E5]">
              <MapPin className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold">{NEWMARKET_PROPERTY_FACTS.address}</div>
                <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                  GPS {NEWMARKET_PROPERTY_FACTS.gpsDisplay} · Opened {NEWMARKET_PROPERTY_FACTS.openedDate}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#102033] dark:text-[#F7F0E5]">
              <Phone className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                Reception <strong className="font-semibold">{NEWMARKET_PROPERTY_FACTS.receptionPhone}</strong> ·{' '}
                {NEWMARKET_PROPERTY_FACTS.freeParkingBays.toLocaleString('en-ZA')} free parking bays
              </span>
            </div>

            <div className="pt-2 border-t border-[#DAE2EB]/80 dark:border-[#22344A] space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Core Trading Hours</span>
              </div>
              {NEWMARKET_PROPERTY_FACTS.tradingHours.map((row) => (
                <div key={row.days} className="flex justify-between gap-2 text-[#4A5B6E] dark:text-[#9CB0C6]">
                  <span>{row.days}</span>
                  <span className="font-mono-tabular font-medium text-[#102033] dark:text-[#F7F0E5]">
                    {row.hours}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#DAE2EB]/80 dark:border-[#22344A] text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
              <span className="font-semibold text-[#102033] dark:text-[#F7F0E5]">Latest milestone:</span>{' '}
              {NEWMARKET_HISTORICAL_MILESTONES[NEWMARKET_HISTORICAL_MILESTONES.length - 2]?.event}
            </div>
          </div>

          {/* Centre Management & Leasing Contacts */}
          <div className="lg:col-span-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Published Management &amp; Leasing Contacts
              </span>
              <Link
                href="/tenants?view=precinct"
                className="text-[11px] text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap"
              >
                All {NEWMARKET_MANAGEMENT_CONTACTS.length} contacts →
              </Link>
            </div>
            <div className="divide-y divide-[#DAE2EB] dark:divide-[#22344A] border-y border-[#DAE2EB] dark:border-[#22344A]">
              {NEWMARKET_MANAGEMENT_CONTACTS.slice(0, 5).map((contact) => (
                <div
                  key={`${contact.role}-${contact.email}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-medium text-[#8C6730] dark:text-[#D2B17C]">
                      {contact.role}
                    </div>
                    <div className="font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                      {contact.name}
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="text-[11px] font-medium text-[#102033] dark:text-[#F7F0E5]">
                      {contact.phone}
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      {contact.email}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Wider Precinct Nodes Excluded from Mall GLA */}
          <div className="lg:col-span-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Wider Precinct (Non-Mall GLA)
              </span>
              <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                {NEWMARKET_PRECINCT_DESTINATIONS.length} nodes
              </span>
            </div>
            <ul className="space-y-2">
              {NEWMARKET_PRECINCT_DESTINATIONS.slice(1, 6).map((dest) => (
                <li
                  key={dest.name}
                  className="pb-2 border-b border-[#DAE2EB]/70 dark:border-[#22344A] last:border-0 last:pb-0"
                >
                  <div className="font-medium text-[#102033] dark:text-[#F7F0E5]">{dest.name}</div>
                  <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">{dest.role}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}

function RetailerPortalHome() {
  const router = useRouter();
  const { state, activeUser, acknowledgeAnnouncement, respondCampaignInvite, openOnboarding } = useAppStore();

  const myOccupancy = state.occupancies.find((o) => o.id === activeUser.occupancyId);
  const myUnit = state.units.find((u) => u.id === myOccupancy?.unitId);
  const myRetailer = state.retailers.find((r) => r.id === myOccupancy?.retailerId);

  const myTickets = state.tickets.filter((t) => t.occupancyId === activeUser.occupancyId);
  const openTickets = myTickets.filter((t) => t.status !== 'resolved' && t.status !== 'cancelled');

  const pendingNotices = state.announcements.filter(
    (a) =>
      a.status === 'published' &&
      a.receipts.some((r) => r.occupancyId === activeUser.occupancyId && !r.acknowledgedAt)
  );

  const myCampaignInvites = state.campaigns.filter((c) =>
    c.invitations.some((i) => i.occupancyId === activeUser.occupancyId)
  );

  const novReturn = state.salesReturns.find(
    (r) => r.periodId === 'per-2026-11' && r.occupancyId === activeUser.occupancyId
  );

  const storeMeta = ROLE_META.store_manager;
  const StoreIcon = storeMeta.icon;

  return (
    <div className="space-y-6" data-testid="persona-workbench-store_manager">
      <SurfaceCard
        glass
        className="p-6 sm:p-7 bg-gradient-to-br from-white/94 via-[#FBF6EB]/88 to-[#EAF7F3]/92 dark:from-[#0F1D2E]/96 dark:via-[#112337]/95 dark:to-[#102935]/96 border-[#D5E0EC] dark:border-[#283E58]"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className={cn('inline-flex items-center gap-1.5 font-semibold', storeMeta.accentText)}>
                <StoreIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retailer Mobile Portal</span>
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-mono-tabular text-[#8C6730] dark:text-[#D2B17C]">
                {myUnit?.unitCode ?? 'NM-035'} · {myUnit?.zone ?? 'Dining Terrace'} · {myUnit?.areaSqm ?? 210} m²
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
              {myRetailer?.displayName ?? 'Store Workspace'}
            </h1>
            <p className="text-xs text-[#4A5B6E] dark:text-[#B8C7D8] max-w-2xl">
              Welcome, {activeUser.name}. Dedicated tenant-isolated workspace for your unit&apos;s authorised service requests, notices, campaign offers, and monthly ZAR turnover returns.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <SecondaryButton
              type="button"
              onClick={() => router.push('/map')}
              className="min-h-[44px]"
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>Locate Unit on Map</span>
            </SecondaryButton>
            <SecondaryButton
              type="button"
              onClick={() => openOnboarding('store_submissions')}
              className="min-h-[44px]"
            >
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              <span>Submission Guide</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => router.push('/maintenance?new=1')}
              className="min-h-[44px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Report Maintenance Issue</span>
            </PrimaryButton>
          </div>
        </div>
      </SurfaceCard>

      <DemoBannerNote text="Store Manager Scope Active: Peer tenant sales, other stores' tickets, and leasing financials are strictly hidden in this role." />

      <SlaAlertMonitorStrip compact />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <KpiStatCard
          label="My Open Requests"
          numericValue={openTickets.length}
          value={openTickets.length}
          meta="Store tickets"
          icon={Wrench}
          onClick={() => router.push('/maintenance')}
        />
        <KpiStatCard
          label="Pending Notices"
          numericValue={pendingNotices.length}
          value={pendingNotices.length}
          meta="Need acknowledgement"
          icon={Megaphone}
          onClick={() => router.push('/notices')}
        />
        <KpiStatCard
          label="Campaign Invites"
          numericValue={myCampaignInvites.length}
          value={myCampaignInvites.length}
          meta="Marketing studio"
          icon={Sparkles}
          onClick={() => router.push('/campaigns')}
        />
        <KpiStatCard
          label="Nov 2026 Turnover"
          value={novReturn?.status === 'approved' ? 'Approved' : novReturn?.status === 'missing' ? 'Due' : 'Submitted'}
          meta="ZAR Excl. VAT"
          icon={BarChart3}
          onClick={() => router.push('/reporting')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SurfaceCard glass className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Pending Notices &amp; Deadlines</h2>
            <Link href="/notices" className="text-xs text-[#8C6730] dark:text-[#D2B17C] hover:underline">
              All Notices →
            </Link>
          </div>

          {pendingNotices.length === 0 ? (
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] py-4">
              All published centre notices have been acknowledged.
            </p>
          ) : (
            pendingNotices.map((ann) => (
              <div
                key={ann.id}
                className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/55 dark:bg-[#142235]/55 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusLabel tone="amber" label="Acknowledgement Required" />
                  {ann.ackDeadline && (
                    <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      Due {formatDateZA(ann.ackDeadline)}
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold">{ann.title}</div>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">{ann.body}</p>
                <PrimaryButton
                  type="button"
                  onClick={() => myOccupancy && acknowledgeAnnouncement(ann.id, myOccupancy.id)}
                  className="w-full sm:w-auto min-h-[44px]"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Acknowledge Receipt</span>
                </PrimaryButton>
              </div>
            ))
          )}

          {novReturn && novReturn.status === 'missing' && (
            <div className="rounded-[14px] border border-[#9E7438]/40 bg-[#9E7438]/10 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">November 2026 Turnover Return Due</div>
                <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Submit figures before 07 Dec 2026 (excl. VAT, ZAR).
                </div>
              </div>
              <PrimaryButton type="button" onClick={() => router.push('/reporting')} className="min-h-[44px]">
                Submit Now
              </PrimaryButton>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard glass className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Campaign Invitations &amp; My Requests</h2>
            <Link href="/campaigns" className="text-xs text-[#8C6730] dark:text-[#D2B17C] hover:underline">
              Open Studio →
            </Link>
          </div>
          {myCampaignInvites.map((cmp) => {
            const inv = cmp.invitations.find((i) => i.occupancyId === activeUser.occupancyId);
            return (
              <div
                key={cmp.id}
                className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/55 dark:bg-[#142235]/55 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                    {cmp.seasonTag}
                  </span>
                  <StatusLabel tone="gold" label={`Status: ${inv?.response ?? 'invited'}`} />
                </div>
                <div className="text-sm font-semibold">{cmp.name}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {inv?.response === 'invited' && (
                    <PrimaryButton
                      type="button"
                      onClick={() => myOccupancy && respondCampaignInvite(cmp.id, myOccupancy.id, 'accepted')}
                      className="min-h-[44px] text-xs"
                    >
                      Accept Invite
                    </PrimaryButton>
                  )}
                  <SecondaryButton
                    type="button"
                    onClick={() => router.push('/campaigns')}
                    className="min-h-[44px] text-xs"
                  >
                    <span>Manage Offer &amp; Artwork</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </SecondaryButton>
                </div>
              </div>
            );
          })}
        </SurfaceCard>
      </div>

      {/* Published Mall Management Escalation Contacts for Tenants */}
      <SurfaceCard glass className="p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Mall at Newmarket Management Contacts
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              Direct centre leadership lines for store notices, promotions, exhibitions, and lease enquiries.
            </p>
          </div>
          <Link href="/profiles" className="text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap">
            All Leadership Profiles →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {getEscalationContactsForRole('store_manager').map((contact) => (
            <div
              key={`${contact.role}-${contact.name}`}
              className="rounded-[12px] border border-[#DAE2EB]/90 dark:border-[#22344A] bg-white/55 dark:bg-[#142235]/55 p-3.5 space-y-1"
            >
              <div className="text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                {contact.role}
              </div>
              <div className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                {contact.name}
              </div>
              <div className="text-[11px] font-medium tabular-nums text-[#102033] dark:text-[#E2ECF5]">
                {contact.phone}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                {contact.email}
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}

function ContractorPortalHome() {
  const router = useRouter();
  const { state, activeUser, transitionTicket } = useAppStore();
  const myTickets = state.tickets.filter((t) => t.assignedContractorId === activeUser.contractorId);
  const activeJobs = myTickets.filter((t) => t.status !== 'resolved' && t.status !== 'cancelled');

  const contractorMeta = ROLE_META.contractor;
  const ContractorIcon = contractorMeta.icon;
  const completedCount = myTickets.filter((t) => t.status === 'resolved').length;

  return (
    <div className="space-y-6" data-testid="persona-workbench-contractor">
      <SurfaceCard
        glass
        className="p-6 sm:p-7 bg-gradient-to-br from-white/94 via-[#FBF6EB]/88 to-[#FFF5EC]/92 dark:from-[#0F1D2E]/96 dark:via-[#152132]/95 dark:to-[#1C2232]/96 border-[#D5E0EC] dark:border-[#283E58]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className={cn('inline-flex items-center gap-1.5 font-semibold', contractorMeta.accentText)}>
                <ContractorIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>External Service Partner Workspace</span>
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="font-mono-tabular text-[#4A5B6E] dark:text-[#9CB0C6]">
                {activeJobs.length} active · {completedCount} resolved
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#102033] dark:text-[#F7F0E5]">
              {activeUser.title}
            </h1>
            <p className="text-xs text-[#4A5B6E] dark:text-[#B8C7D8] max-w-2xl">
              Showing only work orders assigned to your company. Facilities verification is required before closure.
            </p>
          </div>
          <SecondaryButton
            type="button"
            onClick={() => router.push('/maintenance')}
            className="min-h-[44px] shrink-0"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            <span>Full Work Queue</span>
          </SecondaryButton>
        </div>
      </SurfaceCard>

      <DemoBannerNote text="Contractor Isolation Active: Unrelated stores, lease documents, and turnover intelligence are hidden. Contractors cannot mark their own repairs as resolved." />

      <SlaAlertMonitorStrip compact />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {activeJobs.map((job) => {
          const stepIndex =
            job.status === 'awaiting_verification' ? 2 : job.status === 'in_progress' ? 1 : 0;
          const stages = ['Assigned', 'In Progress', 'Awaiting Verification'];
          return (
            <SurfaceCard key={job.id} glass className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                  {job.ticketNumber}
                </span>
                <StatusLabel
                  tone={job.status === 'awaiting_verification' ? 'amber' : 'blue'}
                  label={job.status.replace('_', ' ')}
                />
              </div>
              <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
                {job.title}
              </h2>
              <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                {job.locationLabel} · SLA Due {formatDateTimeZA(job.slaDueAt)}
              </p>

              {/* 3-Step Work Order Stage Progression */}
              <div className="grid grid-cols-3 gap-1.5 pt-1" aria-label="Work order stage progression">
                {stages.map((stage, idx) => {
                  const done = idx <= stepIndex;
                  return (
                    <div key={stage} className="space-y-1">
                      <div
                        className={cn(
                          'h-1.5 rounded-full transition-colors',
                          done
                            ? idx === 2
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                            : 'bg-[#DAE2EB] dark:bg-[#22344A]'
                        )}
                      />
                      <div
                        className={cn(
                          'text-[10px] font-medium truncate',
                          done
                            ? 'text-[#102033] dark:text-[#F7F0E5]'
                            : 'text-[#64748B] dark:text-[#7E92AA]'
                        )}
                      >
                        {stage}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {job.status === 'assigned' && (
                  <PrimaryButton
                    type="button"
                    onClick={() =>
                      transitionTicket(job.id, 'in_progress', {
                        note: 'Contractor checked in and commenced repair.',
                      })
                    }
                    className="min-h-[44px]"
                  >
                    Start Work
                  </PrimaryButton>
                )}
                {job.status === 'in_progress' && (
                  <PrimaryButton
                    type="button"
                    onClick={() =>
                      transitionTicket(job.id, 'awaiting_verification', {
                        note: 'Completed repair and uploaded pressure/load test evidence.',
                        completionNotes: 'Completed repair and tested operational stability on site.',
                      })
                    }
                    className="min-h-[44px]"
                  >
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Completion Proof</span>
                  </PrimaryButton>
                )}
                <SecondaryButton
                  type="button"
                  onClick={() => router.push(`/maintenance?ticket=${job.id}`)}
                  className="min-h-[44px]"
                >
                  Open Work Order
                </SecondaryButton>
              </div>
            </SurfaceCard>
          );
        })}
      </div>

      {/* Published Mall Management & After-Hours Staging Contacts */}
      <SurfaceCard glass className="p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DAE2EB] dark:border-[#22344A]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Centre Site Control &amp; After-Hours Staging Contacts
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              Escalation lines for service-yard access, hot-work sign-off, and completion verification.
            </p>
          </div>
          <Link href="/profiles" className="text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C] hover:underline whitespace-nowrap">
            Leadership Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {getEscalationContactsForRole('contractor').map((contact) => (
            <div
              key={`${contact.role}-${contact.name}`}
              className="rounded-[12px] border border-[#DAE2EB]/90 dark:border-[#22344A] bg-white/55 dark:bg-[#142235]/55 p-3.5 space-y-1"
            >
              <div className="text-[11px] font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                {contact.role}
              </div>
              <div className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                {contact.name}
              </div>
              <div className="text-[11px] font-medium tabular-nums text-[#102033] dark:text-[#E2ECF5]">
                {contact.phone}
              </div>
              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                {contact.email}
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}

