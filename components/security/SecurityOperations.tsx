'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Plus,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { can, formatDateTimeZA, formatDateZA } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { MallZone, SecurityIncident } from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  EmptyState,
  Modal,
  PrimaryButton,
  SecondaryButton,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import {
  InteractiveFileDropzone,
  SubmissionReviewCard,
  SubmissionStepBar,
  SubmissionSuccessPanel,
  type LocalAttachmentPayload,
} from '@/components/ui/SubmissionPrimitives';

const ZONES: MallZone[] = [
  'North Anchor Wing',
  'Central Atrium',
  'Fashion Promenade',
  'Dining Terrace',
  'Services & Banking',
  'South Anchor Wing',
];

export function SecurityOperations() {
  const {
    state,
    activeUser,
    activeProperty,
    createSecurityIncident,
    reviewAccessRequest,
  } = useAppStore();

  const canManage = can(activeUser, 'manage:security');

  const propIncidents = useMemo(
    () => state.securityIncidents.filter((i) => i.propertyId === activeProperty.id),
    [state.securityIncidents, activeProperty.id]
  );

  const propAccessReqs = useMemo(
    () => state.accessRequests.filter((r) => r.propertyId === activeProperty.id),
    [state.accessRequests, activeProperty.id]
  );

  const [incidentOpen, setIncidentOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState<MallZone>('Central Atrium');
  const [severity, setSeverity] = useState<SecurityIncident['severity']>('low');
  const [summary, setSummary] = useState('');
  const [incidentStep, setIncidentStep] = useState(0);
  const [incidentError, setIncidentError] = useState<string | null>(null);
  const [incidentPhoto, setIncidentPhoto] = useState<LocalAttachmentPayload | null>(null);
  const [loggedHeadline, setLoggedHeadline] = useState<string | null>(null);

  const pendingAccessCount = useMemo(
    () => propAccessReqs.filter((r) => r.status === 'pending').length,
    [propAccessReqs]
  );

  const resetIncidentModal = () => {
    setIncidentStep(0);
    setIncidentError(null);
    setLoggedHeadline(null);
    setTitle('');
    setSummary('');
    setIncidentPhoto(null);
  };

  const handleIncidentNext = () => {
    if (incidentStep === 0) {
      if (title.trim().length < 4) {
        setIncidentError('Enter a clear incident headline (at least 4 characters).');
        return;
      }
      setIncidentError(null);
      setIncidentStep(1);
      return;
    }
    if (incidentStep === 1) {
      if (summary.trim().length < 8) {
        setIncidentError('Include location & guard response details (at least 8 characters).');
        return;
      }
      setIncidentError(null);
      setIncidentStep(2);
    }
  };

  const handleLogIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setIncidentError('Headline and operational summary are required.');
      return;
    }
    createSecurityIncident({ title, zone, severity, summary });
    setLoggedHeadline(title.trim());
    setIncidentError(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Non-Emergency Site Control`}
        title="Security & Contractor Access"
        description="Log non-emergency operational incidents with zone attribution and review after-hours contractor gate access permits."
        illustration="security"
        onboardingTrack="fault_ticket"
        highlights={[
          { label: 'Incident Log', numericValue: propIncidents.length },
          { label: 'Pending Permits', numericValue: pendingAccessCount },
        ]}
        actions={
          canManage ? (
            <PrimaryButton
              type="button"
              onClick={() => {
                resetIncidentModal();
                setIncidentOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log Operational Incident</span>
            </PrimaryButton>
          ) : undefined
        }
      />

      <DemoBannerNote text="NOT AN EMERGENCY SERVICE — For active crime, fire, medical trauma, or life-safety incidents, contact physical Mall Control Desk, SAPS (10111), or Emergency Medical Services (10177 / 112) immediately." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Incidents Log */}
        <SurfaceCard className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                Fictional Operational Incident Log ({propIncidents.length})
              </h2>
            </div>
          </div>

          {propIncidents.length === 0 ? (
            <EmptyState
              title="No operational incidents logged"
              description="All site control shifts for this property are currently clear."
              icon={ShieldAlert}
            />
          ) : (
            <div className="space-y-3">
              {propIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {inc.referenceCode}
                      </span>
                      <span className="text-[#475569] dark:text-[#9FB0C4]">· {inc.zone}</span>
                    </div>
                    <StatusLabel
                      tone={inc.severity === 'elevated' ? 'coral' : inc.severity === 'medium' ? 'amber' : 'slate'}
                      label={`${inc.severity.toUpperCase()} · ${inc.status.replace('_', ' ')}`}
                    />
                  </div>
                  <h3 className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    {inc.title}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                    {inc.summary}
                  </p>
                  <div className="text-[11px] text-[#64748B] dark:text-[#7E92AA] flex items-center justify-between">
                    <span>Logged by {inc.reportedBy}</span>
                    <span className="font-mono">{formatDateTimeZA(inc.occurredAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        {/* Contractor Access Requests */}
        <SurfaceCard className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#8C6730] dark:text-[#D2B17C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Contractor Gate Access Permits ({propAccessReqs.length})
            </h2>
          </div>

          {propAccessReqs.length === 0 ? (
            <EmptyState
              title="No contractor access permits pending"
              description="After-hours permit requests appear here for Security review."
              icon={KeyRound}
            />
          ) : (
            <div className="space-y-3">
              {propAccessReqs.map((req) => (
                <div
                  key={req.id}
                  className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                      {req.contractorCompany}
                    </span>
                    <StatusLabel
                      tone={
                        req.status === 'approved'
                          ? 'emerald'
                          : req.status === 'denied'
                          ? 'coral'
                          : 'amber'
                      }
                      label={req.status.toUpperCase()}
                    />
                  </div>
                  <div className="text-xs text-[#475569] dark:text-[#9FB0C4] space-y-0.5">
                    <div>Zone: {req.workZone}</div>
                    <div>
                      Window: {formatDateZA(req.requestedDate)} · {req.windowHours}
                    </div>
                    {req.linkedTicketNumber && (
                      <div className="font-mono text-[#8C6730] dark:text-[#D2B17C]">
                        Work Order: {req.linkedTicketNumber}
                      </div>
                    )}
                  </div>
                  {canManage && req.status === 'pending' && (
                    <div className="flex items-center gap-2 pt-1">
                      <PrimaryButton
                        type="button"
                        onClick={() => reviewAccessRequest(req.id, 'approved')}
                        className="flex-1 text-xs py-1.5 min-h-[34px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve Permit</span>
                      </PrimaryButton>
                      <SecondaryButton
                        type="button"
                        onClick={() => reviewAccessRequest(req.id, 'denied')}
                        className="flex-1 text-xs py-1.5 min-h-[34px]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Deny</span>
                      </SecondaryButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Log Incident 3-Step Modal */}
      <Modal
        open={incidentOpen}
        onClose={() => {
          setIncidentOpen(false);
          resetIncidentModal();
        }}
        title="Log Non-Emergency Site Incident"
        subtitle="Creates a demo operational log entry for Mall Control review"
      >
        {loggedHeadline ? (
          <SubmissionSuccessPanel
            title="Operational Incident Logged"
            summary={`"${loggedHeadline}" recorded under ${zone} (${severity.toUpperCase()} severity) for Mall Control shift handover.`}
            secondaryLabel="Log Another Incident"
            onSecondary={resetIncidentModal}
            primaryLabel="Return to Site Control"
            onPrimary={() => {
              setIncidentOpen(false);
              resetIncidentModal();
            }}
          />
        ) : (
          <form onSubmit={handleLogIncident} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'zone', label: 'Zone & Severity' },
                { id: 'summary', label: 'Notes & Photo' },
                { id: 'review', label: 'Review & Log' },
              ]}
              currentStep={incidentStep}
              onStepSelect={setIncidentStep}
            />

            <div className="flex items-start gap-2 rounded-[12px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Demo log only — do not rely on this form for urgent emergency dispatch.</span>
            </div>

            {incidentError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {incidentError}
              </div>
            )}

            {incidentStep === 0 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="sec-title" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Incident Headline
                  </label>
                  <input
                    id="sec-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Service Yard Gate B sensor fault"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sec-zone" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Mall Zone
                    </label>
                    <select
                      id="sec-zone"
                      value={zone}
                      onChange={(e) => setZone(e.target.value as MallZone)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      {ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sec-sev" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Severity
                    </label>
                    <select
                      id="sec-sev"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as SecurityIncident['severity'])}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="elevated">Elevated</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {incidentStep === 1 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="sec-summary" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Operational Summary
                  </label>
                  <textarea
                    id="sec-summary"
                    rows={3}
                    required
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Detail location, guard response, and handover status..."
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>
                <InteractiveFileDropzone
                  kind="image"
                  label="Attach Scene Photo (Optional)"
                  hint="Browser-only site snapshot for shift handover."
                  value={incidentPhoto}
                  onChange={setIncidentPhoto}
                />
              </div>
            )}

            {incidentStep === 2 && (
              <SubmissionReviewCard
                heading="Site Control Log Summary"
                rows={[
                  { label: 'Headline', value: title },
                  { label: 'Zone & Severity', value: `${zone} · ${severity.toUpperCase()}` },
                  { label: 'Officer', value: `${activeUser.name} (${activeUser.roleLabel})` },
                ]}
                attachmentName={incidentPhoto?.fileName}
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {incidentStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setIncidentStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setIncidentOpen(false);
                    resetIncidentModal();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {incidentStep < 2 ? (
                <PrimaryButton type="button" onClick={handleIncidentNext}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Log Demo Incident</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
