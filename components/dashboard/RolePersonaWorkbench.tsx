'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  HardHat,
  ShieldAlert,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  DEMO_TODAY,
  formatDateTimeZA,
  formatDateZA,
  formatSqm,
  formatZAR,
  getUnitOccupancyMap,
} from '@/lib/domain';
import { generateNewmarketPdf } from '@/lib/pdf-export';
import { useAppStore } from '@/lib/store';
import { ROLE_META } from '@/components/shell/ProfileSwitcherPopover';
import { SpatialOverviewStage } from '@/components/dashboard/SpatialOverviewStage';
import {
  AnimatedCounter,
  PrimaryButton,
  SecondaryButton,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export function RolePersonaWorkbench() {
  const router = useRouter();
  const {
    state,
    activeUser,
    activeProperty,
    kpis,
    slaAlertLeadHours,
    setSlaAlertLeadHours,
    slaAlerts,
    reviewAccessRequest,
  } = useAppStore();

  const [pdfBusy, setPdfBusy] = useState(false);

  const occByUnit = useMemo(
    () => getUnitOccupancyMap(state.occupancies, activeProperty.id),
    [state.occupancies, activeProperty.id]
  );
  const retailersById = useMemo(
    () => new Map(state.retailers.map((r) => [r.id, r])),
    [state.retailers]
  );
  const propUnits = useMemo(
    () => state.units.filter((u) => u.propertyId === activeProperty.id),
    [state.units, activeProperty.id]
  );

  const meta = ROLE_META[activeUser.role] ?? ROLE_META.centre_manager;
  const RoleIcon = meta.icon;

  // Facilities metrics
  const openTickets = useMemo(
    () =>
      state.tickets.filter(
        (t) =>
          t.propertyId === activeProperty.id &&
          t.status !== 'resolved' &&
          t.status !== 'cancelled'
      ),
    [state.tickets, activeProperty.id]
  );

  const contractorLoad = useMemo(() => {
    return state.contractors.map((c) => {
      const assigned = openTickets.filter((t) => t.assignedContractorId === c.id);
      return {
        contractor: c,
        activeCount: assigned.length,
        urgentCount: assigned.filter((t) => t.priority === 'urgent').length,
      };
    });
  }, [state.contractors, openTickets]);

  // Marketing metrics
  const activeCampaign = useMemo(
    () =>
      state.campaigns.find(
        (c) =>
          c.propertyId === activeProperty.id &&
          (c.status === 'open' || c.status === 'review' || c.status === 'published')
      ) ?? null,
    [state.campaigns, activeProperty.id]
  );
  const exhibitionSpaces = useMemo(
    () => state.exhibitionSpaces.filter((s) => s.propertyId === activeProperty.id),
    [state.exhibitionSpaces, activeProperty.id]
  );
  const exhibitionBookings = useMemo(
    () =>
      state.exhibitionBookings.filter(
        (b) => b.propertyId === activeProperty.id && b.status !== 'cancelled' && b.status !== 'rejected'
      ),
    [state.exhibitionBookings, activeProperty.id]
  );

  // Leasing metrics
  const vacantOrFitoutUnits = useMemo(
    () => propUnits.filter((u) => !occByUnit.has(u.id) || u.status === 'under_fitout'),
    [propUnits, occByUnit]
  );
  const expiringLeases = useMemo(() => {
    const todayMs = new Date(`${DEMO_TODAY}T12:00:00Z`).getTime();
    return Array.from(occByUnit.values())
      .map((occ) => {
        const endMs = new Date(`${occ.activeTo}T12:00:00Z`).getTime();
        const daysLeft = Math.round((endMs - todayMs) / (1000 * 3600 * 24));
        const unit = propUnits.find((u) => u.id === occ.unitId);
        const retailer = retailersById.get(occ.retailerId);
        return { occ, daysLeft, unit, retailer };
      })
      .filter((x) => x.daysLeft <= 240)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [occByUnit, propUnits, retailersById]);

  // Finance metrics
  const novSales = useMemo(
    () =>
      state.salesReturns.filter(
        (r) => r.propertyId === activeProperty.id && r.periodId === 'per-2026-11'
      ),
    [state.salesReturns, activeProperty.id]
  );
  const approvedSalesCount = novSales.filter((r) => r.status === 'approved').length;
  const submittedSalesCount = novSales.filter((r) => r.status === 'submitted').length;
  const missingSalesCount = novSales.filter((r) => r.status === 'missing').length;
  const flaggedSalesCount = novSales.filter((r) => r.status === 'changes_requested').length;

  // Security metrics
  const propIncidents = useMemo(
    () => state.securityIncidents.filter((i) => i.propertyId === activeProperty.id),
    [state.securityIncidents, activeProperty.id]
  );
  const pendingAccessRequests = useMemo(
    () =>
      state.accessRequests.filter(
        (r) => r.propertyId === activeProperty.id && r.status === 'pending'
      ),
    [state.accessRequests, activeProperty.id]
  );

  const handleExportExecutivePdf = async () => {
    setPdfBusy(true);
    try {
      await generateNewmarketPdf({
        title: `${activeUser.roleLabel} Operational Brief`,
        subtitle: `${activeProperty.name} · Prepared for ${activeUser.name}`,
        centreName: activeProperty.name,
        metadata: [
          { label: 'Unit Occupancy', value: `${kpis.occupiedUnits}/${kpis.totalRentableUnits} (${kpis.unitOccupancyPct ?? 0}%)` },
          { label: 'Area Occupancy', value: `${kpis.areaOccupancyPct ?? 0}% (${formatSqm(kpis.occupiedSqm)})` },
          { label: 'Open Maintenance', value: `${kpis.openTicketsCount} (${kpis.overdueTicketsCount} overdue)` },
          { label: 'Approved Turnover (Nov)', value: formatZAR(kpis.approvedTurnoverCents) },
        ],
        sections: [
          {
            heading: 'Role Governance Scope',
            body: activeUser.scopeSummary,
          },
          {
            heading: 'Operational Priorities',
            body: `${slaAlerts.length} maintenance SLA alerts active under ${slaAlertLeadHours}h lead threshold. ${kpis.vacantUnits} units vacant or under fit-out and ${kpis.reportingMissingCount} store turnover returns pending.`,
          },
        ],
        filename: `Newmarket_ONE_${activeUser.role}_Summary.pdf`,
      });
    } finally {
      setPdfBusy(false);
    }
  };

  if (activeUser.role === 'facilities_lead') {
    return (
      <div className="space-y-6" data-testid="persona-workbench-facilities_lead">
        <SpatialOverviewStage
          key={activeUser.role}
          defaultLayer="maintenance"
          includeLeasingLayer={false}
          icon={RoleIcon}
          accentBgClass={meta.accentBg}
          accentTextClass={meta.accentText}
          kicker="Facilities & SLA Dispatch Cockpit"
          title="3D Spatial Twin, Floorplan & Maintenance Heatmap"
          subtitle="Adjust SLA alert warning windows live and inspect open work-order hotspots across the 3D precinct twin and 66-bay floorplan."
          headerActions={
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#4A5B6E] dark:text-[#9CB0C6]">
                SLA Lead:
              </span>
              {([4, 8, 12, 24] as const).map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setSlaAlertLeadHours(hrs)}
                  className={cn(
                    'rounded-[9px] px-2.5 py-1.5 text-xs font-mono font-semibold transition-colors cursor-pointer',
                    slaAlertLeadHours === hrs
                      ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                      : 'border border-[#DAE2EB] dark:border-[#243952] text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5]'
                  )}
                >
                  {hrs}h
                </button>
              ))}
              <PrimaryButton type="button" onClick={() => router.push('/maintenance')}>
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dispatch Queue</span>
              </PrimaryButton>
            </div>
          }
          asideSlot={
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Approved Trade Contractors ({contractorLoad.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {contractorLoad.map(({ contractor, activeCount, urgentCount }) => (
                  <div
                    key={contractor.id}
                    className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/65 dark:bg-[#132235]/65 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        <HardHat className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                        <span>{contractor.companyName}</span>
                      </span>
                      <StatusLabel
                        tone={urgentCount > 0 ? 'coral' : activeCount > 0 ? 'amber' : 'emerald'}
                        label={`${activeCount} Active`}
                      />
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      {contractor.trade} · Lead: {contractor.leadName}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          }
        />
      </div>
    );
  }

  if (activeUser.role === 'marketing_lead') {
    const isExhibitionsMgr = activeUser.id === 'user-exhibitions';
    return (
      <div className="space-y-6" data-testid="persona-workbench-marketing_lead">
        <SpatialOverviewStage
          key={activeUser.id}
          defaultLayer="campaigns"
          includeLeasingLayer={false}
          icon={RoleIcon}
          accentBgClass={meta.accentBg}
          accentTextClass={meta.accentText}
          kicker={
            isExhibitionsMgr
              ? 'Exhibitions Desk (Yvette Pheko) · Promotional Courts 1–4'
              : 'Marketing Studio (Sihle Makama) · Campaigns & Tenant Promotions'
          }
          title={
            isExhibitionsMgr
              ? `Atrium Courts EX-01 to EX-04 (${exhibitionBookings.length} Active Bookings)`
              : `${activeCampaign?.name ?? 'Seasonal Campaign'} · 3D Twin & Floorplan`
          }
          subtitle={
            isExhibitionsMgr
              ? 'Coordinate Promotional Courts 1–4 schedules, exhibitor contracts, power allocation, and after-hours staging across the Mall concourse.'
              : 'Track participating tenants and Atrium Exhibition Courts EX-01 to EX-04 across both 3D spatial massing and the 2D SVG floorplan.'
          }
          headerActions={
            <div className="flex flex-wrap items-center gap-2">
              <SecondaryButton type="button" onClick={() => router.push('/campaigns')}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Marketing Studio</span>
              </SecondaryButton>
              <PrimaryButton type="button" onClick={() => router.push('/exhibitions')}>
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Courts Calendar</span>
              </PrimaryButton>
            </div>
          }
          asideSlot={
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Atrium Exhibition Courts ({exhibitionSpaces.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {exhibitionSpaces.map((sp) => {
                  const booked = exhibitionBookings.filter((b) => b.spaceId === sp.id).length;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => router.push('/exhibitions')}
                      className="text-left rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/65 dark:bg-[#132235]/65 p-3.5 hover:border-[#D2B17C]/60 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                          {sp.code} · {formatSqm(sp.areaSqm)}
                        </span>
                        <StatusLabel tone={booked > 0 ? 'emerald' : 'slate'} label={`${booked} Booked`} />
                      </div>
                      <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                        {sp.name}
                      </div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
                        {formatZAR(sp.indicativeDailyRateCents)} / day
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          }
        />
      </div>
    );
  }

  if (activeUser.role === 'leasing_officer') {
    const isPrecinctLiaison = activeUser.id === 'user-precinct-liaison';
    return (
      <div className="space-y-6" data-testid="persona-workbench-leasing_officer">
        <SpatialOverviewStage
          key={activeUser.id}
          defaultLayer="leasing"
          includeLeasingLayer
          icon={RoleIcon}
          accentBgClass={meta.accentBg}
          accentTextClass={meta.accentText}
          kicker={
            isPrecinctLiaison
              ? 'Wider Precinct Tenant Liaison (Elmi Jonker van Renssen · Jonker Evolution)'
              : 'Moolman Group Leasing & Compliance (Hennie van Staden)'
          }
          title={`${vacantOrFitoutUnits.length} Vacant / Fit-Out Bays & ${expiringLeases.length} Renewals`}
          subtitle={
            isPrecinctLiaison
              ? 'Coordinate partner tenant onboarding, wider 77.3 ha Newmarket precinct alignment, and active bay handovers.'
              : 'Explore lease expiry horizons, vacant GLA bays, and fit-out units across the 3D Architectural Twin and 2D floorplan.'
          }
          headerActions={
            <div className="flex flex-wrap items-center gap-2">
              <SecondaryButton type="button" onClick={() => router.push('/tenants')}>
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tenants Directory</span>
              </SecondaryButton>
              <PrimaryButton type="button" onClick={() => router.push('/leasing')}>
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Leasing &amp; Compliance Hub</span>
              </PrimaryButton>
            </div>
          }
          asideSlot={
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Available &amp; Fit-Out Bays ({vacantOrFitoutUnits.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {vacantOrFitoutUnits.slice(0, 4).map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => router.push(`/map?unit=${unit.unitCode}&layer=leasing`)}
                    className="text-left rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/65 dark:bg-[#132235]/65 p-3.5 hover:border-sky-400/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {unit.unitCode}
                      </span>
                      <StatusLabel
                        tone={unit.status === 'under_fitout' ? 'amber' : 'coral'}
                        label={unit.status === 'under_fitout' ? 'Fit-Out' : 'Vacant'}
                      />
                    </div>
                    <div className="text-xs font-medium text-[#102033] dark:text-[#F7F0E5] mt-1 truncate">
                      {unit.zone} · {formatSqm(unit.areaSqm)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          }
        />
      </div>
    );
  }

  if (activeUser.role === 'finance_reviewer') {
    return (
      <div className="space-y-6" data-testid="persona-workbench-finance_reviewer">
        <SurfaceCard glass className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DAE2EB] dark:border-[#22344A]">
            <div className="flex items-start gap-3">
              <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.accentBg, meta.accentText)}>
                <RoleIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className={cn('text-xs font-semibold', meta.accentText)}>
                  Commercial Finance &amp; Ex-VAT ZAR Audit Desk
                </div>
                <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  November 2026 Reporting Integrity &amp; Exception Triage
                </h2>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Missing returns remain explicitly isolated from verified R0 filings under POPIA finance boundaries.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SecondaryButton type="button" onClick={() => void handleExportExecutivePdf()} disabled={pdfBusy}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pdfBusy ? 'Generating PDF…' : 'Export Finance Brief PDF'}</span>
              </SecondaryButton>
              <PrimaryButton type="button" onClick={() => router.push('/reporting')}>
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Review Turnover Returns</span>
              </PrimaryButton>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/60 dark:bg-[#132235]/70 p-4">
              <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">Approved Ex-VAT</div>
              <div className="font-display text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
                <AnimatedCounter value={approvedSalesCount} />
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#8DA2BA] mt-0.5">
                {formatZAR(kpis.approvedTurnoverCents)} verified
              </div>
            </div>
            <div className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/60 dark:bg-[#132235]/70 p-4">
              <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">Submitted · Awaiting Audit</div>
              <div className="font-display text-2xl font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-1">
                <AnimatedCounter value={submittedSalesCount} />
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#8DA2BA] mt-0.5">Ready for sign-off</div>
            </div>
            <div className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/60 dark:bg-[#132235]/70 p-4">
              <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">Missing Returns</div>
              <div className="font-display text-2xl font-semibold tabular-nums text-rose-700 dark:text-rose-300 mt-1">
                <AnimatedCounter value={missingSalesCount} />
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#8DA2BA] mt-0.5">Excluded from totals</div>
            </div>
            <div className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/60 dark:bg-[#132235]/70 p-4">
              <div className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">Query / Changes Requested</div>
              <div className="font-display text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-300 mt-1">
                <AnimatedCounter value={flaggedSalesCount} />
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#8DA2BA] mt-0.5">Follow-up open</div>
            </div>
          </div>
        </SurfaceCard>

        <SpatialOverviewStage
          key={activeUser.role}
          defaultLayer="occupancy"
          includeLeasingLayer
          icon={Building2}
          accentBgClass={meta.accentBg}
          accentTextClass={meta.accentText}
          kicker="Precinct GLA Spatial Reference"
          title="3D Architectural Twin & Floorplan"
          subtitle="Inspect retail wing occupancy and rentable GLA footprints alongside monthly turnover reconciliation."
        />
      </div>
    );
  }

  if (activeUser.role === 'security_officer') {
    return (
      <div className="space-y-8" data-testid="persona-workbench-security_officer">
        <SurfaceCard glass className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DAE2EB] dark:border-[#22344A]">
            <div className="flex items-start gap-3">
              <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.accentBg, meta.accentText)}>
                <RoleIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className={cn('text-xs font-semibold', meta.accentText)}>
                  Precinct Security &amp; Contractor Gate Access Desk
                </div>
                <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                  {pendingAccessRequests.length} Pending Gate Clearances · {propIncidents.length} Logged Incidents
                </h2>
                <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                  Approve or deny contractor service-yard entry directly from your role workbench.
                </p>
              </div>
            </div>
            <PrimaryButton type="button" onClick={() => router.push('/security')}>
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Security &amp; Gate Log</span>
            </PrimaryButton>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Pending Contractor Gate Requests
              </div>
              {pendingAccessRequests.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-[#DAE2EB] dark:border-[#22344A] p-5 text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
                  All contractor access gate clearances have been reviewed.
                </div>
              ) : (
                pendingAccessRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/65 dark:bg-[#132235]/65 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        {req.contractorCompany}{req.linkedTicketNumber ? ` · ${req.linkedTicketNumber}` : ''}
                      </div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                        {req.workZone} · {formatDateZA(req.requestedDate)} ({req.windowHours})
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => reviewAccessRequest(req.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-[9px] bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewAccessRequest(req.id, 'denied')}
                        className="inline-flex items-center gap-1 rounded-[9px] border border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Deny</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Recent Precinct Incidents ({propIncidents.length})
              </div>
              {propIncidents.slice(0, 3).map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-[14px] border border-[#DAE2EB] dark:border-[#22344A] bg-white/65 dark:bg-[#132235]/65 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                      {inc.title}
                    </span>
                    <StatusLabel
                      tone={inc.severity === 'elevated' ? 'coral' : inc.severity === 'medium' ? 'amber' : 'blue'}
                      label={inc.severity}
                    />
                  </div>
                  <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                    {inc.zone} · {formatDateTimeZA(inc.occurredAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SurfaceCard>

        <SpatialOverviewStage
          key={activeUser.role}
          defaultLayer="maintenance"
          includeLeasingLayer={false}
          icon={RoleIcon}
          accentBgClass={meta.accentBg}
          accentTextClass={meta.accentText}
          kicker="Entrances A–H & Service Yard Spatial Twin"
          title="3D Precinct Layout & Floorplan"
          subtitle="Locate entrance gates A–H, delivery bays, and active incident zones on the 3D Architectural Twin and SVG floorplan."
        />
      </div>
    );
  }

  // Default for Centre Manager & Portfolio Executive: Embedded 3D Map + 2D Floorplan Spatial Stage
  return (
    <div data-testid={`persona-workbench-${activeUser.role}`}>
      <SpatialOverviewStage
        key={activeUser.role}
        defaultLayer="occupancy"
        includeLeasingLayer
        icon={Building2}
        accentBgClass={meta.accentBg}
        accentTextClass={meta.accentText}
        kicker={
          activeUser.role === 'executive'
            ? 'Executive Spatial Portfolio Overview'
            : 'Live Precinct Spatial Twin · 66 Mapped Bays'
        }
        title="3D Architectural Twin & Interactive Floorplan"
        subtitle="Orbit the 3D precinct model alongside the 66-bay SVG floorplan. Click any unit in either view to inspect occupancy, maintenance, and compliance."
        headerActions={
          <SecondaryButton type="button" onClick={() => void handleExportExecutivePdf()} disabled={pdfBusy}>
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pdfBusy ? 'Exporting…' : 'Export Summary PDF'}</span>
          </SecondaryButton>
        }
      />
    </div>
  );
}
