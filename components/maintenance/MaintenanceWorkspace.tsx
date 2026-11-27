'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Kanban,
  List,
  Plus,
  Search,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  can,
  formatDateTimeZA,
  getAllowedNextStatuses,
  getUnitOccupancyMap,
  getVisibleTickets,
  isTicketOverdue,
} from '@/lib/domain';
import { evaluateTicketSlaState } from '@/lib/maintenance-alerts';
import { useAppStore } from '@/lib/store';
import { SlaAlertMonitorStrip } from './SlaAlertMonitorStrip';
import type {
  MaintenanceTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  Drawer,
  EmptyState,
  KpiStatCard,
  Modal,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  SurfaceCard,
  type SemanticTone,
} from '@/components/ui/primitives';
import {
  InteractiveFileDropzone,
  SubmissionReviewCard,
  SubmissionStepBar,
  SubmissionSuccessPanel,
  type LocalAttachmentPayload,
} from '@/components/ui/SubmissionPrimitives';

const STATUS_META: Record<TicketStatus, { label: string; tone: SemanticTone }> = {
  submitted: { label: 'Submitted', tone: 'blue' },
  triaged: { label: 'Triaged', tone: 'amber' },
  assigned: { label: 'Assigned', tone: 'gold' },
  in_progress: { label: 'In Progress', tone: 'amber' },
  awaiting_verification: { label: 'Awaiting Verification', tone: 'gold' },
  resolved: { label: 'Resolved', tone: 'emerald' },
  reopened: { label: 'Reopened', tone: 'coral' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
};

const PRIORITY_TONE: Record<TicketPriority, SemanticTone> = {
  urgent: 'coral',
  high: 'amber',
  medium: 'blue',
  low: 'slate',
};

const KANBAN_COLUMNS: TicketStatus[] = [
  'submitted',
  'triaged',
  'assigned',
  'in_progress',
  'awaiting_verification',
  'resolved',
];

const SAMPLE_FAULT_SVG_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><rect width="480" height="270" fill="#121E2D"/><rect x="24" y="24" width="432" height="222" rx="14" fill="#18283B" stroke="#D2B17C" stroke-opacity="0.45"/><text x="240" y="122" text-anchor="middle" fill="#D2B17C" font-family="sans-serif" font-size="16" font-weight="600">DEMO INSPECTION PHOTO ATTACHED</text><text x="240" y="150" text-anchor="middle" fill="#9FB0C4" font-family="sans-serif" font-size="12">Simulated local evidence preview · No external upload</text></svg>`
  );

export function MaintenanceWorkspace() {
  const searchParams = useSearchParams();
  const initialTicketId = searchParams.get('ticket');
  const initialUnitId = searchParams.get('unitId');
  const initialFilter = searchParams.get('filter');

  const {
    state,
    activeUser,
    activeProperty,
    slaAlertLeadHours,
    slaAlerts,
    createTicket,
    transitionTicket,
  } = useAppStore();

  const visibleTickets = useMemo(
    () => getVisibleTickets(activeUser, state.tickets, activeProperty.id),
    [activeUser, state.tickets, activeProperty.id]
  );

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(
    initialFilter === 'open' || initialFilter === 'approaching' || initialFilter === 'overdue'
      ? initialFilter
      : 'all'
  );
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(initialTicketId);
  const [createOpen, setCreateOpen] = useState(Boolean(initialUnitId));

  // Create form state
  const propUnits = useMemo(
    () => state.units.filter((u) => u.propertyId === activeProperty.id),
    [state.units, activeProperty.id]
  );
  const occByUnit = useMemo(
    () => getUnitOccupancyMap(state.occupancies, activeProperty.id),
    [state.occupancies, activeProperty.id]
  );
  const retailersById = useMemo(
    () => new Map(state.retailers.map((r) => [r.id, r])),
    [state.retailers]
  );

  const storeOwnOcc = activeUser.occupancyId
    ? state.occupancies.find((o) => o.id === activeUser.occupancyId)
    : undefined;

  const [formUnitId, setFormUnitId] = useState<string>(
    initialUnitId ?? storeOwnOcc?.unitId ?? 'common'
  );
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<TicketCategory>('Electrical');
  const [formPriority, setFormPriority] = useState<TicketPriority>('medium');
  const [formDescription, setFormDescription] = useState('');
  const [formPhotoAttachment, setFormPhotoAttachment] = useState<LocalAttachmentPayload | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [createdTicketInfo, setCreatedTicketInfo] = useState<{
    id: string;
    ticketNumber: string;
    locationLabel: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Detail Drawer Transition Controls
  const [assignContractorId, setAssignContractorId] = useState<string>('');
  const [transitionNote, setTransitionNote] = useState<string>('');
  const [completionAttachment, setCompletionAttachment] = useState<LocalAttachmentPayload | null>(null);

  const selectedTicket: MaintenanceTicket | null = useMemo(
    () => visibleTickets.find((t) => t.id === selectedTicketId) ?? null,
    [visibleTickets, selectedTicketId]
  );

  const effectiveContractorId =
    assignContractorId || selectedTicket?.assignedContractorId || state.contractors[0]?.id || '';

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleTickets.filter((t) => {
      const slaEval = evaluateTicketSlaState(t, state.demoClockIso, {
        warningLeadHours: slaAlertLeadHours,
      });
      if (statusFilter === 'open') {
        if (t.status === 'resolved' || t.status === 'cancelled') return false;
      } else if (statusFilter === 'approaching') {
        if (slaEval.bucket !== 'critical_soon' && slaEval.bucket !== 'warning_soon') {
          return false;
        }
      } else if (statusFilter === 'overdue') {
        if (slaEval.bucket !== 'overdue') return false;
      } else if (statusFilter !== 'all' && t.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${t.ticketNumber} ${t.title} ${t.locationLabel} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleTickets, statusFilter, priorityFilter, searchQuery, state.demoClockIso, slaAlertLeadHours]);

  const counts = useMemo(() => {
    const open = visibleTickets.filter((t) => t.status !== 'resolved' && t.status !== 'cancelled');
    const approaching = open.filter((t) => {
      const ev = evaluateTicketSlaState(t, state.demoClockIso, {
        warningLeadHours: slaAlertLeadHours,
      });
      return ev.bucket === 'critical_soon' || ev.bucket === 'warning_soon';
    });
    return {
      open: open.length,
      overdue: open.filter((t) => isTicketOverdue(t, state.demoClockIso)).length,
      approaching: approaching.length,
      awaitingVerify: visibleTickets.filter((t) => t.status === 'awaiting_verification').length,
      resolved: visibleTickets.filter((t) => t.status === 'resolved').length,
    };
  }, [visibleTickets, state.demoClockIso, slaAlertLeadHours]);

  const selectedLocationLabel = useMemo(() => {
    const chosenUnit = formUnitId === 'common' ? null : propUnits.find((u) => u.id === formUnitId) ?? null;
    const occ = chosenUnit ? occByUnit.get(chosenUnit.id) ?? null : null;
    const ret = occ ? retailersById.get(occ.retailerId) : null;
    return chosenUnit
      ? `${chosenUnit.unitCode} · ${ret?.displayName ?? chosenUnit.zone}`
      : 'Central Atrium Common Concourse';
  }, [formUnitId, propUnits, occByUnit, retailersById]);

  const openCreateModal = () => {
    setWizardStep(0);
    setCreatedTicketInfo(null);
    setFormError(null);
    setCreateOpen(true);
  };

  const resetWizardForm = () => {
    setWizardStep(0);
    setFormTitle('');
    setFormDescription('');
    setFormPhotoAttachment(null);
    setFormError(null);
    setCreatedTicketInfo(null);
  };

  const handleNextStep = () => {
    if (wizardStep === 0) {
      if (formTitle.trim().length < 4) {
        setFormError('Please provide a clear fault summary (at least 4 characters).');
        return;
      }
      if (formDescription.trim().length < 8) {
        setFormError('Please include practical location & access notes (at least 8 characters).');
        return;
      }
      setFormError(null);
      setWizardStep(1);
      return;
    }
    if (wizardStep === 1) {
      setFormError(null);
      setWizardStep(2);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formTitle.trim().length < 4) {
      setFormError('Please provide a clear fault summary (at least 4 characters).');
      setWizardStep(0);
      return;
    }
    if (formDescription.trim().length < 8) {
      setFormError('Please include practical location & access notes.');
      setWizardStep(0);
      return;
    }

    const chosenUnit = formUnitId === 'common' ? null : propUnits.find((u) => u.id === formUnitId) ?? null;
    const occ = chosenUnit ? occByUnit.get(chosenUnit.id) ?? null : null;

    const created = createTicket({
      unitId: chosenUnit?.id ?? null,
      occupancyId: occ?.id ?? null,
      locationLabel: selectedLocationLabel,
      title: formTitle,
      description: formDescription,
      category: formCategory,
      priority: formPriority,
      photoPreviewUrl: formPhotoAttachment?.previewDataUrl || undefined,
    });

    setCreatedTicketInfo({
      id: created.id,
      ticketNumber: created.ticketNumber,
      locationLabel: selectedLocationLabel,
    });
    setFormError(null);
  };

  const handleTransition = (nextStatus: TicketStatus) => {
    if (!selectedTicket) return;
    const res = transitionTicket(selectedTicket.id, nextStatus, {
      contractorId: nextStatus === 'assigned' ? effectiveContractorId : undefined,
      note: transitionNote,
      completionNotes: nextStatus === 'awaiting_verification' ? transitionNote : undefined,
      completionEvidenceUrl:
        nextStatus === 'awaiting_verification'
          ? completionAttachment?.previewDataUrl || SAMPLE_FAULT_SVG_URL
          : undefined,
    });
    if (res.ok) {
      setTransitionNote('');
      setCompletionAttachment(null);
    }
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Work Orders & SLA`}
        title={activeUser.role === 'contractor' ? 'Assigned Work Orders' : 'Maintenance & Facilities'}
        description={
          activeUser.role === 'store_manager'
            ? 'Log store faults with guided SLA tagging, attach local inspection photos, verify completed repairs, or reopen if unresolved.'
            : activeUser.role === 'contractor'
            ? 'View assigned work orders, update site progress, and submit completion evidence for Facilities verification.'
            : 'Triage retailer & concourse faults, assign approved contractors, monitor SLA deadlines, and verify repair evidence.'
        }
        illustration="maintenance"
        onboardingTrack="fault_ticket"
        highlights={[
          { label: 'Open Queue', numericValue: counts.open },
          { label: 'Approaching SLA', numericValue: counts.approaching },
          { label: 'SLA Overdue', numericValue: counts.overdue },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<'list' | 'kanban'>
              ariaLabel="Maintenance view layout"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'list', label: 'List', icon: List },
                { value: 'kanban', label: 'Kanban', icon: Kanban },
              ]}
            />
            {can(activeUser, 'create:ticket') && (
              <PrimaryButton type="button" onClick={openCreateModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Log Maintenance Fault</span>
              </PrimaryButton>
            )}
          </div>
        }
      />

      <DemoBannerNote text="Workflow simulation only — not connected to live SCADA/BMS telemetry or emergency dispatch. For fire, gas leak, or life-safety emergencies in Alberton, contact physical Mall Control & 10177/112 immediately." />

      <SlaAlertMonitorStrip compact onSelectTicket={(id) => setSelectedTicketId(id)} />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStatCard
          label="Open Work Orders"
          value={counts.open}
          meta="Active queue"
          icon={Wrench}
          tone="gold"
          onClick={() => setStatusFilter('open')}
        />
        <KpiStatCard
          label={`Approaching SLA (≤${slaAlertLeadHours}h)`}
          value={counts.approaching}
          meta={`${counts.overdue} already overdue · ${slaAlerts.length} active alerts`}
          icon={AlertTriangle}
          progressPct={
            counts.open > 0
              ? Math.round(((counts.approaching + counts.overdue) / counts.open) * 100)
              : 0
          }
          tone={counts.overdue > 0 ? 'coral' : counts.approaching > 0 ? 'amber' : 'emerald'}
          onClick={() => setStatusFilter(counts.approaching > 0 ? 'approaching' : 'overdue')}
        />
        <KpiStatCard
          label="Awaiting Verification"
          value={counts.awaitingVerify}
          meta="Ready for Facilities sign-off"
          icon={Clock}
          tone="amber"
          onClick={() => setStatusFilter('awaiting_verification')}
        />
        <KpiStatCard
          label="Verified & Resolved"
          value={counts.resolved}
          meta="Closed in register"
          icon={CheckCircle2}
          progressPct={
            visibleTickets.length > 0
              ? Math.round((counts.resolved / visibleTickets.length) * 100)
              : 100
          }
          tone="emerald"
          onClick={() => setStatusFilter('resolved')}
        />
      </div>

      {/* Filters */}
      <SurfaceCard className="p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ticket number, store unit, fault title..."
            aria-label="Filter maintenance tickets"
            className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] pl-9 pr-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
        >
          <option value="all">All Statuses</option>
          <option value="open">All Open</option>
          <option value="approaching">Approaching SLA (≤{slaAlertLeadHours}h)</option>
          <option value="overdue">SLA Overdue</option>
          {Object.entries(STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent (6h SLA)</option>
          <option value="high">High (24h SLA)</option>
          <option value="medium">Medium (48h SLA)</option>
          <option value="low">Low (96h SLA)</option>
        </select>
      </SurfaceCard>

      {/* Main Content */}
      {filteredTickets.length === 0 ? (
        <EmptyState
          title="No matching maintenance requests"
          description="Adjust your filters or log a new fault ticket."
          icon={Wrench}
        />
      ) : viewMode === 'list' ? (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                  <th className="py-3.5 px-4">Ticket</th>
                  <th className="py-3.5 px-4">Location &amp; Fault</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Assigned Contractor</th>
                  <th className="py-3.5 px-4">SLA Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C] text-sm">
                {filteredTickets.map((t) => {
                  const contractor = state.contractors.find((c) => c.id === t.assignedContractorId);
                  const slaEval = evaluateTicketSlaState(t, state.demoClockIso, {
                    warningLeadHours: slaAlertLeadHours,
                  });
                  const overdue = slaEval.bucket === 'overdue';
                  const approaching =
                    slaEval.bucket === 'critical_soon' || slaEval.bucket === 'warning_soon';
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedTicketId(t.id)}
                      className="hover:bg-[#F5F7FA] dark:hover:bg-[#17263A] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-[#8C6730] dark:text-[#D2B17C] whitespace-nowrap">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">{t.title}</div>
                        <div className="text-xs text-[#475569] dark:text-[#9FB0C4] mt-0.5">
                          {t.locationLabel} · {t.category}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel tone={PRIORITY_TONE[t.priority]} label={t.priority.toUpperCase()} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel tone={STATUS_META[t.status].tone} label={STATUS_META[t.status].label} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#9FB0C4]">
                        {contractor ? contractor.companyName : 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                        <div
                          className={
                            overdue || slaEval.bucket === 'critical_soon'
                              ? 'text-rose-600 dark:text-rose-300 font-semibold'
                              : approaching
                              ? 'text-amber-700 dark:text-amber-300 font-semibold'
                              : 'text-[#475569] dark:text-[#9FB0C4]'
                          }
                        >
                          {slaEval.countdownLabel}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                          {formatDateTimeZA(t.slaDueAt)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {KANBAN_COLUMNS.map((colStatus) => {
            const colTickets = filteredTickets.filter((t) => t.status === colStatus);
            return (
              <SurfaceCard key={colStatus} className="p-4 flex flex-col gap-3 bg-[#F8FAFC] dark:bg-[#0F1B2B]">
                <div className="flex items-center justify-between border-b border-[#DCE4EC] dark:border-[#24364C] pb-2.5">
                  <StatusLabel tone={STATUS_META[colStatus].tone} label={STATUS_META[colStatus].label} />
                  <span className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#9FB0C4]">
                    {colTickets.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTickets.length === 0 ? (
                    <div className="text-xs text-center py-6 text-[#64748B] dark:text-[#7E92AA]">
                      No tickets in stage
                    </div>
                  ) : (
                    colTickets.map((t) => {
                      const slaEval = evaluateTicketSlaState(t, state.demoClockIso, {
                        warningLeadHours: slaAlertLeadHours,
                      });
                      const overdue = slaEval.bucket === 'overdue';
                      const approaching =
                        slaEval.bucket === 'critical_soon' || slaEval.bucket === 'warning_soon';
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTicketId(t.id)}
                          className="w-full text-left rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] bg-white dark:bg-[#142234] p-3.5 hover:border-[#D2B17C]/60 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-[#8C6730] dark:text-[#D2B17C]">{t.ticketNumber}</span>
                            <StatusLabel tone={PRIORITY_TONE[t.priority]} label={t.priority.toUpperCase()} />
                          </div>
                          <div className="text-sm font-medium text-[#14283C] dark:text-[#F7F0E5] mt-1.5">
                            {t.title}
                          </div>
                          <div className="text-xs text-[#475569] dark:text-[#9FB0C4] mt-1">
                            {t.locationLabel}
                          </div>
                          {(overdue || approaching) && (
                            <div
                              className={`mt-2 inline-flex items-center gap-1 text-[11px] font-medium ${
                                overdue || slaEval.bucket === 'critical_soon'
                                  ? 'text-rose-600 dark:text-rose-300'
                                  : 'text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              <span>{slaEval.countdownLabel}</span>
                            </div>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Create Ticket 3-Step Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          resetWizardForm();
        }}
        title="Log Maintenance Fault"
        subtitle={`Create a tracked work order in ${activeProperty.name}`}
      >
        {createdTicketInfo ? (
          <SubmissionSuccessPanel
            referenceCode={createdTicketInfo.ticketNumber}
            title="Work Order Submitted & SLA Started"
            summary={`Fault logged for ${createdTicketInfo.locationLabel}. Facilities Control has been notified in the demo queue.`}
            secondaryLabel="Log Another Fault"
            onSecondary={resetWizardForm}
            primaryLabel="Inspect Work Order"
            onPrimary={() => {
              const idToOpen = createdTicketInfo.id;
              setCreateOpen(false);
              resetWizardForm();
              setSelectedTicketId(idToOpen);
            }}
          />
        ) : (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'fault', label: 'Location & Fault' },
                { id: 'photo', label: 'Photo Evidence' },
                { id: 'review', label: 'Review & Submit' },
              ]}
              currentStep={wizardStep}
              onStepSelect={setWizardStep}
            />

            {formError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            {wizardStep === 0 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="ticket-unit" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Store Unit or Concourse Zone
                  </label>
                  <select
                    id="ticket-unit"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    disabled={activeUser.role === 'store_manager' && Boolean(storeOwnOcc)}
                    className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  >
                    <option value="common">Common Concourse / Central Atrium</option>
                    {propUnits.map((u) => {
                      const occ = occByUnit.get(u.id);
                      const ret = occ ? retailersById.get(occ.retailerId) : null;
                      return (
                        <option key={u.id} value={u.id}>
                          {u.unitCode} · {ret ? ret.displayName : 'Vacant Unit'} ({u.zone})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label htmlFor="ticket-title" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Fault Summary
                  </label>
                  <input
                    id="ticket-title"
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Back-of-house cold room condenser alarm"
                    required
                    className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ticket-cat" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Trade Category
                    </label>
                    <select
                      id="ticket-cat"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as TicketCategory)}
                      className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      {(['Plumbing', 'Electrical', 'HVAC', 'Shopfront & Glazing', 'Signage', 'Cleaning & Common Area', 'Fire & Safety'] as const).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ticket-prio" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Priority &amp; SLA
                    </label>
                    <select
                      id="ticket-prio"
                      value={formPriority}
                      onChange={(e) => setFormPriority(e.target.value as TicketPriority)}
                      className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="low">Low (96h SLA)</option>
                      <option value="medium">Medium (48h SLA)</option>
                      <option value="high">High (24h SLA)</option>
                      <option value="urgent">Urgent (6h SLA)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ticket-desc" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Description &amp; Access Instructions
                  </label>
                  <textarea
                    id="ticket-desc"
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Describe symptoms, safety isolation status, and store keyholder hours..."
                    required
                    className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>
              </div>
            )}

            {wizardStep === 1 && (
              <div className="space-y-3">
                <InteractiveFileDropzone
                  kind="image"
                  label="Inspection Photo Evidence (Optional)"
                  hint="PNG, JPG, WebP, or SVG. Preview stays strictly in browser memory."
                  value={formPhotoAttachment}
                  onChange={setFormPhotoAttachment}
                  samplePreset={{
                    buttonLabel: 'Attach Sample Inspection Photo',
                    payload: {
                      fileName: 'Site_Inspection_Snapshot.svg',
                      mimeType: 'image/svg+xml',
                      sizeBytes: 38400,
                      formattedSize: '38 KB',
                      previewDataUrl: SAMPLE_FAULT_SVG_URL,
                    },
                  }}
                />
                <p className="text-[11px] text-[#64748B] dark:text-[#8DA2B9]">
                  Tip: Facilities triage teams assign contractors faster when clear distribution board, leak source, or roller-shutter photos are attached.
                </p>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-3">
                <SubmissionReviewCard
                  heading="Work Order Dispatch Summary"
                  rows={[
                    { label: 'Location', value: selectedLocationLabel },
                    { label: 'Trade & Priority', value: `${formCategory} · ${formPriority.toUpperCase()}` },
                    { label: 'Fault Summary', value: formTitle },
                    { label: 'Reporter', value: `${activeUser.name} (${activeUser.roleLabel})` },
                  ]}
                  attachmentName={formPhotoAttachment?.fileName}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {wizardStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setWizardStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    resetWizardForm();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {wizardStep < 2 ? (
                <PrimaryButton type="button" onClick={handleNextStep}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Submit Work Order</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Ticket Detail & State Machine Drawer */}
      <Drawer
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicketId(null)}
        title={selectedTicket ? `${selectedTicket.ticketNumber} · ${selectedTicket.title}` : 'Work Order'}
        subtitle={selectedTicket ? `${selectedTicket.locationLabel} · ${selectedTicket.category}` : undefined}
      >
        {selectedTicket && (
          <div className="space-y-6">
            {/* Status & SLA Strip */}
            {(() => {
              const slaEval = evaluateTicketSlaState(selectedTicket, state.demoClockIso, {
                warningLeadHours: slaAlertLeadHours,
              });
              const isUrgentSla =
                slaEval.bucket === 'overdue' || slaEval.bucket === 'critical_soon';
              const isWarningSla = slaEval.bucket === 'warning_soon';
              return (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#F5F7FA] dark:bg-[#162436] p-4">
                  <div className="space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                      Current Stage
                    </div>
                    <StatusLabel
                      tone={STATUS_META[selectedTicket.status].tone}
                      label={STATUS_META[selectedTicket.status].label}
                    />
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                      SLA Deadline · {slaEval.countdownLabel}
                    </div>
                    <div
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        isUrgentSla
                          ? 'text-rose-600 dark:text-rose-300'
                          : isWarningSla
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-[#14283C] dark:text-[#F7F0E5]'
                      }`}
                    >
                      {formatDateTimeZA(selectedTicket.slaDueAt)}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                Fault Description
              </h3>
              <p className="text-sm text-[#14283C] dark:text-[#F7F0E5] leading-relaxed">
                {selectedTicket.description}
              </p>
              <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                Logged by {selectedTicket.reporterName} · {formatDateTimeZA(selectedTicket.createdAt)}
              </div>
            </div>

            {selectedTicket.photoPreviewUrl && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                  Submitted Photo Evidence
                </div>
                <img
                  src={selectedTicket.photoPreviewUrl}
                  alt="Submitted fault evidence"
                  className="w-full h-44 object-cover rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C]"
                />
              </div>
            )}

            {selectedTicket.completionEvidenceUrl && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Contractor Completion Evidence
                </div>
                <img
                  src={selectedTicket.completionEvidenceUrl}
                  alt="Completion evidence"
                  className="w-full h-40 object-cover rounded-[14px] border border-emerald-500/30"
                />
              </div>
            )}

            {/* Role-Gated Workflow Actions */}
            {(() => {
              const allowed = getAllowedNextStatuses(selectedTicket.status, activeUser.role);
              if (allowed.length === 0) {
                return (
                  <div className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-3.5 text-xs text-[#475569] dark:text-[#9FB0C4]">
                    No transition actions are permitted for <strong className="text-[#14283C] dark:text-[#F7F0E5]">{activeUser.roleLabel}</strong> at stage <strong className="text-[#14283C] dark:text-[#F7F0E5]">{STATUS_META[selectedTicket.status].label}</strong>. Switch simulated role in the header to test Facilities, Contractor, or Store Manager handoffs.
                  </div>
                );
              }
              return (
                <div className="rounded-[16px] border border-[#AD8551]/40 dark:border-[#D2B17C]/40 bg-[#AD8551]/5 dark:bg-[#D2B17C]/5 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Workflow Action ({activeUser.roleLabel})</span>
                  </div>

                  {allowed.includes('assigned') && (
                    <div>
                      <label htmlFor="assign-contractor" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                        Approved Contractor
                      </label>
                      <select
                        id="assign-contractor"
                        value={effectiveContractorId}
                        onChange={(e) => setAssignContractorId(e.target.value)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-white dark:bg-[#121E2D] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                      >
                        {state.contractors.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.companyName} ({c.trade})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label htmlFor="transition-note" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Action / Completion Note
                    </label>
                    <input
                      id="transition-note"
                      type="text"
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                      placeholder={
                        allowed.includes('awaiting_verification')
                          ? 'Required: summary of repair completed...'
                          : allowed.includes('reopened')
                          ? 'Required: reason repair needs follow-up...'
                          : 'Optional operational note...'
                      }
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-white dark:bg-[#121E2D] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>

                  {allowed.includes('awaiting_verification') && (
                    <InteractiveFileDropzone
                      kind="image"
                      label="Contractor Completion Proof (Optional)"
                      hint="Attach repair sign-off photo before handing over to Facilities."
                      value={completionAttachment}
                      onChange={setCompletionAttachment}
                      samplePreset={{
                        buttonLabel: 'Use Sample Repair Photo',
                        payload: {
                          fileName: 'Repair_Verification_Proof.svg',
                          mimeType: 'image/svg+xml',
                          sizeBytes: 38400,
                          formattedSize: '38 KB',
                          previewDataUrl: SAMPLE_FAULT_SVG_URL,
                        },
                      }}
                    />
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {allowed.map((nextSt) => (
                      <PrimaryButton
                        key={nextSt}
                        type="button"
                        onClick={() => handleTransition(nextSt)}
                        className="text-xs px-3.5 py-2"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Move to {STATUS_META[nextSt].label}</span>
                      </PrimaryButton>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Audit Trail */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                Audit Event History
              </h3>
              <ol className="space-y-2.5">
                {selectedTicket.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-[12px] border border-[#DCE4EC] dark:border-[#24364C] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                        {ev.actorName} ({ev.actorRole})
                      </span>
                      <span className="text-[11px] font-mono text-[#64748B] dark:text-[#7E92AA]">
                        {formatDateTimeZA(ev.occurredAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#8C6730] dark:text-[#D2B17C] font-medium">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {ev.fromStatus ? `${ev.fromStatus.replace('_', ' ')} → ` : ''}
                        {ev.toStatus.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[#475569] dark:text-[#9FB0C4]">{ev.note}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
