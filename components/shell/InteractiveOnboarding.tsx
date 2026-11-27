'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Compass,
  FolderOpen,
  Megaphone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { formatZAR } from '@/lib/domain';
import {
  computeExhibitionQuote,
  computeOnboardingCompletionPct,
  computeTurnoverVatAmounts,
  ONBOARDING_MISSIONS,
} from '@/lib/submission';
import { useAppStore, type OnboardingTrackId } from '@/lib/store';
import type { DocumentItem, TicketCategory, TicketPriority } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Modal, PrimaryButton, SecondaryButton, StatusLabel } from '@/components/ui/primitives';
import {
  InteractiveFileDropzone,
  SubmissionSuccessPanel,
  type LocalAttachmentPayload,
} from '@/components/ui/SubmissionPrimitives';

const TRACKS: Array<{
  id: OnboardingTrackId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'welcome',
    label: '1. Role & Checklist',
    subtitle: 'Persona scopes & progress',
    icon: UserCheck,
  },
  {
    id: 'upload_sandbox',
    label: '2. File Upload Lab',
    subtitle: 'Drag, scan & save to Vault',
    icon: UploadCloud,
  },
  {
    id: 'fault_ticket',
    label: '3. Log a Fault',
    subtitle: 'Ticket + SLA + photo proof',
    icon: Wrench,
  },
  {
    id: 'store_submissions',
    label: '4. Turnover & Offers',
    subtitle: '15% SA VAT & campaign kits',
    icon: BarChart3,
  },
  {
    id: 'operations_bookings',
    label: '5. Courts & Compliance',
    subtitle: 'Holds, notices & certs',
    icon: CalendarClock,
  },
];

const SAMPLE_FAULT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240"><rect width="480" height="240" fill="#0F1C2E"/><rect x="20" y="20" width="440" height="200" rx="14" fill="#17283F" stroke="#D2B17C" stroke-opacity="0.5"/><text x="240" y="108" text-anchor="middle" fill="#D2B17C" font-family="sans-serif" font-size="15" font-weight="600">ONBOARDING DEMO INSPECTION PHOTO</text><text x="240" y="136" text-anchor="middle" fill="#9FB0C4" font-family="sans-serif" font-size="12">Unit NM-035 · Local browser preview only</text></svg>`
  );

const SAMPLE_ARTWORK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14283C"/><stop offset="100%" stop-color="#8C6730"/></linearGradient></defs><rect width="480" height="240" fill="url(#g)"/><text x="240" y="108" text-anchor="middle" fill="#F7F0E5" font-family="sans-serif" font-size="18" font-weight="700">FESTIVE SUMMER OFFER</text><text x="240" y="138" text-anchor="middle" fill="#E6CC9F" font-family="sans-serif" font-size="12">Mall at Newmarket · Digital Totem Creative (Demo)</text></svg>`
  );

export function InteractiveOnboarding() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const {
    state,
    activeUser,
    activeProperty,
    onboardingOpen,
    onboardingTrack,
    completedMissions,
    openOnboarding,
    closeOnboarding,
    switchRole,
    addDemoDocument,
    createTicket,
    resetOnboarding,
    setGuidedStep,
  } = useAppStore();

  const [track, setTrack] = useState<OnboardingTrackId>(onboardingTrack);

  // Sync when caller opens onboarding at a specific track
  useEffect(() => {
    if (onboardingOpen) {
      queueMicrotask(() => setTrack(onboardingTrack));
    }
  }, [onboardingOpen, onboardingTrack]);

  // Station 2: Upload Lab state
  const [uploadAttachment, setUploadAttachment] = useState<LocalAttachmentPayload | null>(null);
  const [docTitle, setDocTitle] = useState('Newmarket Store Fit-Out Checklist (Demo)');
  const [docCategory, setDocCategory] = useState<DocumentItem['category']>('Tenant Policies');
  const [docVisibility, setDocVisibility] = useState<DocumentItem['visibility']>('all_tenants');
  const [uploadSavedTitle, setUploadSavedTitle] = useState<string | null>(null);

  // Station 3: Quick Fault Logger state
  const [faultTitle, setFaultTitle] = useState('Atrium Downlight Driver Flicker');
  const [faultCategory, setFaultCategory] = useState<TicketCategory>('Electrical');
  const [faultPriority, setFaultPriority] = useState<TicketPriority>('medium');
  const [faultAttachment, setFaultAttachment] = useState<LocalAttachmentPayload | null>(null);
  const [createdTicketRef, setCreatedTicketRef] = useState<string | null>(null);

  // Station 4: Interactive VAT Preview state
  const [sampleRands, setSampleRands] = useState('685000');
  const [sampleVatBasis, setSampleVatBasis] = useState<'excl_vat' | 'incl_vat'>('excl_vat');

  // Station 5: Interactive Quote Preview state
  const [quoteDays, setQuoteDays] = useState(3);

  const completionPct = useMemo(
    () => computeOnboardingCompletionPct(completedMissions),
    [completedMissions]
  );

  const vatPreview = useMemo(
    () => computeTurnoverVatAmounts(Number(sampleRands) || 0, sampleVatBasis),
    [sampleRands, sampleVatBasis]
  );

  const quotePreview = useMemo(() => {
    const endDay = Math.min(28, 1 + Math.max(1, quoteDays) - 1);
    const pad = String(endDay).padStart(2, '0');
    return computeExhibitionQuote(320000, '2026-12-01', `2026-12-${pad}`);
  }, [quoteDays]);

  const navigateAndClose = (href: string) => {
    closeOnboarding();
    router.push(href);
  };

  const handleSaveDemoDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    addDemoDocument({
      title: docTitle,
      category: docCategory,
      fileName: uploadAttachment?.fileName ?? 'Newmarket_Onboarding_Demo.pdf',
      mimeType: uploadAttachment?.mimeType ?? 'application/pdf',
      sizeBytes: uploadAttachment?.sizeBytes ?? 184320,
      visibility: docVisibility,
      previewDataUrl: uploadAttachment?.previewDataUrl,
    });
    setUploadSavedTitle(docTitle.trim());
  };

  const handleQuickFaultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faultTitle.trim()) return;
    const tkt = createTicket({
      unitId: null,
      occupancyId: activeUser.occupancyId ?? null,
      locationLabel: 'Central Atrium Common Concourse',
      title: faultTitle,
      description: 'Submitted via NEWMARKET ONE Interactive Onboarding Studio for workflow verification.',
      category: faultCategory,
      priority: faultPriority,
      photoPreviewUrl: faultAttachment?.previewDataUrl,
    });
    setCreatedTicketRef(tkt.ticketNumber);
  };

  return (
    <Modal
      open={onboardingOpen}
      onClose={closeOnboarding}
      title="Upload & Submission Onboarding Studio"
      subtitle={`Interactive platform walkthrough for ${activeProperty.name} · Fictional demo data only`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Top Progress Bar */}
        <div className="rounded-[16px] border border-[#D5E0EC] dark:border-[#24364C] bg-[#F6F8FC] dark:bg-[#0D1725] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#102033] dark:text-[#F7F0E5]">
                Submission Readiness Progress
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                {completedMissions.length} / {ONBOARDING_MISSIONS.length} flows completed ({completionPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#DCE4EC] dark:bg-[#19283D] overflow-hidden">
              <motion.div
                initial={false}
                animate={{ scaleX: Math.max(0.04, completionPct / 100) }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#B88D48] via-[#D2B17C] to-[#2E8B6E]"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SecondaryButton
              type="button"
              onClick={() => {
                closeOnboarding();
                setGuidedStep(0);
              }}
              className="text-xs px-3 py-1.5 min-h-[34px]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Route Tour</span>
            </SecondaryButton>
            {completedMissions.length > 0 && (
              <button
                type="button"
                onClick={resetOnboarding}
                className="inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-xs text-[#4A5B6E] dark:text-[#9CB0C6] hover:text-[#102033] dark:hover:text-[#F7F0E5] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Split Studio */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Left Track Rail */}
          <div className="md:col-span-4 space-y-1.5">
            {TRACKS.map((item) => {
              const Icon = item.icon;
              const active = track === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTrack(item.id);
                    openOnboarding(item.id);
                  }}
                  className={cn(
                    'w-full text-left rounded-[14px] border p-3 transition-all flex items-start gap-2.5 cursor-pointer',
                    active
                      ? 'border-[#8C6730] dark:border-[#D2B17C] bg-[#FBF7EE] dark:bg-[#17263A] shadow-xs'
                      : 'border-[#DCE4EC] dark:border-[#24364C] hover:border-[#D2B17C]/50'
                  )}
                >
                  <span
                    className={cn(
                      'h-8 w-8 rounded-[10px] flex items-center justify-center shrink-0 mt-0.5',
                      active
                        ? 'bg-[#102033] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#09121E]'
                        : 'bg-[#EDF2F7] dark:bg-[#152336] text-[#4A5B6E] dark:text-[#9CB0C6]'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Interactive Workbench */}
          <div className="md:col-span-8 rounded-[18px] border border-[#D5E0EC] dark:border-[#24364C] bg-white/75 dark:bg-[#0E1A2A]/85 p-5 space-y-4">
            {track === 'welcome' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Choose a Persona &amp; Explore Submission Flows
                  </h3>
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-1 leading-relaxed">
                    Every upload and submission form adapts automatically to your active role. Switch roles below to preview Store Manager isolation, Facilities verification, or Marketing approval workflows.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.users.slice(0, 6).map((u) => {
                    const isCurrent = u.id === activeUser.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => switchRole(u.id)}
                        className={cn(
                          'text-left rounded-[12px] border p-3 text-xs transition-colors cursor-pointer',
                          isCurrent
                            ? 'border-emerald-500/50 bg-emerald-500/[0.07]'
                            : 'border-[#DCE4EC] dark:border-[#24364C] hover:border-[#D2B17C]/60'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                            {u.roleLabel}
                          </span>
                          {isCurrent && <StatusLabel tone="emerald" label="Active" />}
                        </div>
                        <div className="font-medium text-[#102033] dark:text-[#F7F0E5] mt-0.5">
                          {u.name}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#DCE4EC] dark:border-[#24364C]">
                  <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Platform Upload &amp; Submission Checklist
                  </div>
                  <div className="space-y-1.5">
                    {ONBOARDING_MISSIONS.map((m) => {
                      const done = completedMissions.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-3 rounded-[10px] border border-[#DCE4EC] dark:border-[#24364C] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={cn(
                                'h-4 w-4 shrink-0',
                                done
                                  ? 'text-emerald-600 dark:text-emerald-300'
                                  : 'text-[#CBD5E1] dark:text-[#334E6E]'
                              )}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-[#102033] dark:text-[#F7F0E5] truncate">
                                {m.title}
                              </div>
                              <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6] truncate">
                                {m.shortDesc}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateAndClose(m.route)}
                            className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline shrink-0 cursor-pointer"
                          >
                            Open →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {track === 'upload_sandbox' && (
              uploadSavedTitle ? (
                <SubmissionSuccessPanel
                  title="Demo Document Saved to Scoped Vault"
                  referenceCode="LOCAL VAULT · SCAN CLEAN"
                  summary={`"${uploadSavedTitle}" is now staged inside the ${activeProperty.name} Document Library with simulated scan verification.`}
                  primaryLabel="Open Document Vault"
                  onPrimary={() => navigateAndClose('/documents')}
                  secondaryLabel="Upload Another File"
                  onSecondary={() => {
                    setUploadSavedTitle(null);
                    setUploadAttachment(null);
                  }}
                />
              ) : (
                <form onSubmit={handleSaveDemoDoc} className="space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      Interactive File &amp; Evidence Upload Lab
                    </h3>
                    <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-1">
                      Drop any local PDF, image, or CSV — or click the 1-click sample preset — to experience client-side validation, scan simulation, and Vault publishing.
                    </p>
                  </div>

                  <InteractiveFileDropzone
                    kind="all"
                    value={uploadAttachment}
                    onChange={(next) => {
                      setUploadAttachment(next);
                      if (next && !docTitle.trim()) {
                        setDocTitle(next.fileName.replace(/\.[^.]+$/, ''));
                      }
                    }}
                    samplePreset={{
                      buttonLabel: 'Use Sample Store Artwork PNG',
                      payload: {
                        fileName: 'Newmarket_Summer_Window_Spec.svg',
                        mimeType: 'image/svg+xml',
                        sizeBytes: 142800,
                        formattedSize: '139 KB',
                        previewDataUrl: SAMPLE_ARTWORK_SVG,
                      },
                    }}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label htmlFor="onb-doc-title" className="block font-medium mb-1">
                        Document Title
                      </label>
                      <input
                        id="onb-doc-title"
                        type="text"
                        required
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                      />
                    </div>
                    <div>
                      <label htmlFor="onb-doc-cat" className="block font-medium mb-1">
                        Category &amp; Scope
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          id="onb-doc-cat"
                          value={docCategory}
                          onChange={(e) => setDocCategory(e.target.value as DocumentItem['category'])}
                          className="rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-2 py-2"
                        >
                          <option value="Tenant Policies">Tenant Policies</option>
                          <option value="Compliance Templates">Compliance</option>
                          <option value="Campaign Kits">Campaign Kits</option>
                          <option value="Operations Manuals">Ops Manuals</option>
                        </select>
                        <select
                          aria-label="Document visibility scope"
                          value={docVisibility}
                          onChange={(e) => setDocVisibility(e.target.value as DocumentItem['visibility'])}
                          className="rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-2 py-2"
                        >
                          <option value="all_tenants">All Tenants</option>
                          <option value="management_only">Mgmt Only</option>
                          <option value="finance_leasing">Finance</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      Persisted locally in browser demo memory
                    </span>
                    <PrimaryButton type="submit" className="text-xs">
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save to Demo Document Vault</span>
                    </PrimaryButton>
                  </div>
                </form>
              )
            )}

            {track === 'fault_ticket' && (
              createdTicketRef ? (
                <SubmissionSuccessPanel
                  title="Demo Work Order Created"
                  referenceCode={createdTicketRef}
                  summary="Your fault ticket is now live in the Maintenance queue with an automatic SLA timer and audit event."
                  primaryLabel="Inspect in Maintenance"
                  onPrimary={() => navigateAndClose('/maintenance')}
                  secondaryLabel="Log Another"
                  onSecondary={() => {
                    setCreatedTicketRef(null);
                    setFaultAttachment(null);
                  }}
                />
              ) : (
                <form onSubmit={handleQuickFaultSubmit} className="space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      Practice Fault Submission &amp; Photo Proof
                    </h3>
                    <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-1">
                      Submit a tracked work order straight from onboarding, or jump to the full multi-step Maintenance modal.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label htmlFor="onb-fault-title" className="block font-medium mb-1">
                        Fault Headline
                      </label>
                      <input
                        id="onb-fault-title"
                        type="text"
                        required
                        value={faultTitle}
                        onChange={(e) => setFaultTitle(e.target.value)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                      />
                    </div>
                    <div>
                      <label htmlFor="onb-fault-cat" className="block font-medium mb-1">
                        Trade Category
                      </label>
                      <select
                        id="onb-fault-cat"
                        value={faultCategory}
                        onChange={(e) => setFaultCategory(e.target.value as TicketCategory)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                      >
                        <option value="Electrical">Electrical</option>
                        <option value="HVAC">HVAC</option>
                        <option value="Plumbing">Plumbing</option>
                        <option value="Shopfront & Glazing">Shopfront &amp; Glazing</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="onb-fault-prio" className="block font-medium mb-1">
                        SLA Priority
                      </label>
                      <select
                        id="onb-fault-prio"
                        value={faultPriority}
                        onChange={(e) => setFaultPriority(e.target.value as TicketPriority)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                      >
                        <option value="low">Low (96h SLA)</option>
                        <option value="medium">Medium (48h SLA)</option>
                        <option value="high">High (24h SLA)</option>
                        <option value="urgent">Urgent (6h SLA)</option>
                      </select>
                    </div>
                  </div>

                  <InteractiveFileDropzone
                    kind="image"
                    label="Inspection Photo Evidence (Optional)"
                    value={faultAttachment}
                    onChange={setFaultAttachment}
                    samplePreset={{
                      buttonLabel: 'Attach Sample Fault Photo',
                      payload: {
                        fileName: 'Atrium_Light_Inspection.svg',
                        mimeType: 'image/svg+xml',
                        sizeBytes: 96400,
                        formattedSize: '94 KB',
                        previewDataUrl: SAMPLE_FAULT_SVG,
                      },
                    }}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SecondaryButton
                      type="button"
                      onClick={() => navigateAndClose('/maintenance')}
                      className="text-xs"
                    >
                      <span>Open Full Maintenance Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </SecondaryButton>
                    <PrimaryButton type="submit" className="text-xs">
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submit Demo Work Order</span>
                    </PrimaryButton>
                  </div>
                </form>
              )
            )}

            {track === 'store_submissions' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Turnover Returns (15% SA VAT) &amp; Marketing Offers
                  </h3>
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-1">
                    Preview how monthly ZAR turnover returns calculate Excl./Incl. VAT before Finance verification, and how stores submit seasonal campaign creative.
                  </p>
                </div>

                <div className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="onb-vat-rands" className="block font-medium mb-1">
                        Interactive ZAR Turnover Calculator
                      </label>
                      <input
                        id="onb-vat-rands"
                        type="number"
                        min="0"
                        value={sampleRands}
                        onChange={(e) => setSampleRands(e.target.value)}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="onb-vat-basis" className="block font-medium mb-1">
                        Declared Basis
                      </label>
                      <select
                        id="onb-vat-basis"
                        value={sampleVatBasis}
                        onChange={(e) => setSampleVatBasis(e.target.value as 'excl_vat' | 'incl_vat')}
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2"
                      >
                        <option value="excl_vat">Excluding VAT (15%)</option>
                        <option value="incl_vat">Including VAT (15%)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#DCE4EC] dark:border-[#24364C] tabular-nums">
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Excl. VAT</div>
                      <div className="font-mono font-semibold text-[#102033] dark:text-[#F7F0E5]">
                        {formatZAR(vatPreview.exclVatCents)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">15% VAT</div>
                      <div className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {formatZAR(vatPreview.vatPortionCents)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Incl. VAT</div>
                      <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                        {formatZAR(vatPreview.inclVatCents)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <PrimaryButton
                    type="button"
                    onClick={() => {
                      switchRole('user-store-mgr');
                      navigateAndClose('/reporting');
                    }}
                    className="text-xs"
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>File Turnover as Store Manager</span>
                  </PrimaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => navigateAndClose('/campaigns')}
                    className="text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Marketing Studio</span>
                  </SecondaryButton>
                </div>
              </div>
            )}

            {track === 'operations_bookings' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                    Concourse Court Quotes, Notices &amp; Compliance Certs
                  </h3>
                  <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] mt-1">
                    All booking, notice publishing, and compliance certificate flows feature live validation and confirmation summaries.
                  </p>
                </div>

                <div className="rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C] p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#102033] dark:text-[#F7F0E5]">
                      Sample Atrium Court Hold Duration
                    </span>
                    <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                      {quoteDays} {quoteDays === 1 ? 'day' : 'days'} @ R 3 200/day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={14}
                    value={quoteDays}
                    onChange={(e) => setQuoteDays(Number(e.target.value))}
                    aria-label="Sample exhibition booking duration in days"
                    className="w-full accent-[#D2B17C]"
                  />
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#DCE4EC] dark:border-[#24364C] tabular-nums">
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Court Subtotal</div>
                      <div className="font-mono font-semibold">{formatZAR(quotePreview.subtotalCents)}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">15% VAT</div>
                      <div className="font-mono font-semibold">{formatZAR(quotePreview.vatCents)}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">Total Quote</div>
                      <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                        {formatZAR(quotePreview.totalInclVatCents)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <PrimaryButton
                    type="button"
                    onClick={() => navigateAndClose('/exhibitions')}
                    className="text-xs"
                  >
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Book Concourse Court</span>
                  </PrimaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => navigateAndClose('/leasing')}
                    className="text-xs"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Compliance Cert</span>
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    onClick={() => navigateAndClose('/notices')}
                    className="text-xs"
                  >
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Compose Notice</span>
                  </SecondaryButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
