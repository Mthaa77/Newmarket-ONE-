'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildCsvString,
  can,
  formatDateTimeZA,
  formatDateZA,
  formatSqm,
  formatZAR,
} from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import { generateNewmarketPdf } from '@/lib/pdf-export';
import { computeTurnoverVatAmounts } from '@/lib/submission';
import type { SalesReturnStatus } from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  EmptyState,
  KpiStatCard,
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

const RETURN_STATUS_META: Record<SalesReturnStatus, { label: string; tone: SemanticTone }> = {
  missing: { label: 'Missing (Not Submitted)', tone: 'coral' },
  draft: { label: 'Draft', tone: 'slate' },
  submitted: { label: 'Submitted for Review', tone: 'amber' },
  changes_requested: { label: 'Correction Requested', tone: 'coral' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'coral' },
};

export function RetailIntelligence() {
  const {
    state,
    activeUser,
    activeProperty,
    switchRole,
    submitSalesReturn,
    reviewSalesReturn,
  } = useAppStore();

  const canViewAll = can(activeUser, 'view:confidential_turnover');
  const canSubmitOwn = can(activeUser, 'submit:turnover');
  const canReview = can(activeUser, 'review:turnover');
  const canExport = can(activeUser, 'export:turnover');

  const propPeriods = useMemo(
    () =>
      state.reportingPeriods
        .filter((p) => p.propertyId === activeProperty.id)
        .sort((a, b) => b.monthKey.localeCompare(a.monthKey)),
    [state.reportingPeriods, activeProperty.id]
  );

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(propPeriods[0]?.id ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [chartMode, setChartMode] = useState<'chart' | 'table'>('chart');

  // Store manager turnover submission form
  const [randsInput, setRandsInput] = useState<string>('');
  const [vatBasis, setVatBasis] = useState<'excl_vat' | 'incl_vat'>('excl_vat');
  const [posAttachment, setPosAttachment] = useState<LocalAttachmentPayload | null>(null);
  const [storeStep, setStoreStep] = useState<number>(0);
  const [submittedTurnoverSummary, setSubmittedTurnoverSummary] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Finance review notes per return
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const activePeriod = useMemo(
    () => propPeriods.find((p) => p.id === selectedPeriodId) ?? propPeriods[0] ?? null,
    [propPeriods, selectedPeriodId]
  );

  const periodReturns = useMemo(() => {
    if (!activePeriod) return [];
    return state.salesReturns.filter(
      (r) => r.propertyId === activeProperty.id && r.periodId === activePeriod.id
    );
  }, [state.salesReturns, activeProperty.id, activePeriod]);

  const stats = useMemo(() => {
    const approved = periodReturns.filter((r) => r.status === 'approved');
    const submitted = periodReturns.filter((r) => r.status === 'submitted');
    const missing = periodReturns.filter((r) => r.status === 'missing' || r.status === 'draft');
    const totalApprovedCents = approved.reduce((s, r) => s + (r.amountCents ?? 0), 0);
    const totalApprovedSqm = approved.reduce((s, r) => s + r.areaSqm, 0);
    const densityCentsPerSqm =
      totalApprovedSqm > 0 ? Math.round(totalApprovedCents / totalApprovedSqm) : null;
    const completionPct =
      periodReturns.length > 0 ? Math.round((approved.length / periodReturns.length) * 100) : 0;

    return {
      totalExpected: periodReturns.length,
      approvedCount: approved.length,
      submittedCount: submitted.length,
      missingCount: missing.length,
      totalApprovedCents,
      densityCentsPerSqm,
      completionPct,
    };
  }, [periodReturns]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { category: string; turnoverCents: number; sqm: number }>();
    for (const r of periodReturns) {
      if (r.status !== 'approved' || r.amountCents === null) continue;
      const cur = map.get(r.category) ?? { category: r.category, turnoverCents: 0, sqm: 0 };
      cur.turnoverCents += r.amountCents;
      cur.sqm += r.areaSqm;
      map.set(r.category, cur);
    }
    return Array.from(map.values())
      .map((item) => ({
        category: item.category.replace(' & ', '/'),
        turnoverM: Number((item.turnoverCents / 100 / 1_000_000).toFixed(2)),
        densityR: item.sqm > 0 ? Math.round(item.turnoverCents / 100 / item.sqm) : 0,
      }))
      .sort((a, b) => b.turnoverM - a.turnoverM);
  }, [periodReturns]);

  const filteredReturns = useMemo(() => {
    return periodReturns.filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter));
  }, [periodReturns, statusFilter]);

  // Strict Confidentiality Gate: unauthorized roles cannot read turnover figures
  if (!canViewAll && !canSubmitOwn) {
    return (
      <div className="space-y-6">
        <FeatureHero
          kicker={`${activeProperty.name} · POPIA & Commercial Confidentiality`}
          title="Retail Intelligence & Monthly Turnover"
          description="Monthly tenant turnover returns are confidential commercial data restricted to Finance Reviewers, Centre Management, Executives, and individual Store Managers (own store only)."
          illustration="reporting"
          onboardingTrack="store_submissions"
        />
        <SurfaceCard className="p-8 max-w-2xl space-y-4">
          <div className="flex items-center gap-3 text-rose-700 dark:text-rose-300">
            <Lock className="h-6 w-6" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Confidential Access Boundary Active</h2>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
            Your active simulated role (<strong className="text-[#14283C] dark:text-[#F7F0E5]">{activeUser.roleLabel}</strong>) does not have permission to view individual or aggregated tenant turnover records.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <PrimaryButton type="button" onClick={() => switchRole('user-finance')}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Switch to Finance Reviewer (Anushka Naidoo)</span>
            </PrimaryButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  // Store Manager Own-Store View
  if (canSubmitOwn && !canViewAll) {
    const myReturns = state.salesReturns
      .filter(
        (r) =>
          r.propertyId === activeProperty.id &&
          r.occupancyId === activeUser.occupancyId
      )
      .sort((a, b) => b.periodId.localeCompare(a.periodId));

    const currentReturn = activePeriod
      ? myReturns.find((r) => r.periodId === activePeriod.id) ?? null
      : null;

    const numericRands = Number(randsInput);
    const hasValidRands = randsInput.trim() !== '' && !Number.isNaN(numericRands) && numericRands >= 0;
    const vatBreakdown = computeTurnoverVatAmounts(hasValidRands ? numericRands : 0, vatBasis);

    const handleStoreNext = () => {
      if (storeStep === 0) {
        if (!hasValidRands) {
          setSubmitError('Enter a valid ZAR turnover amount (enter 0 if store had zero trading turnover).');
          return;
        }
        setSubmitError(null);
        setStoreStep(1);
        return;
      }
      if (storeStep === 1) {
        setSubmitError(null);
        setStoreStep(2);
      }
    };

    const handleStoreSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!activePeriod || !activeUser.occupancyId) return;
      if (!hasValidRands) {
        setSubmitError('Enter a valid ZAR turnover amount (enter 0 if store had zero trading turnover).');
        setStoreStep(0);
        return;
      }
      const res = submitSalesReturn({
        periodId: activePeriod.id,
        occupancyId: activeUser.occupancyId,
        amountCents: Math.round(numericRands * 100),
        vatBasis,
      });
      if (!res.ok) {
        setSubmitError(res.error ?? 'Submission error.');
        return;
      }
      setSubmittedTurnoverSummary(
        `${formatZAR(Math.round(numericRands * 100))} (${vatBasis.replace('_', ' ').toUpperCase()}) recorded for ${activePeriod.label}.`
      );
      setSubmitError(null);
      setRandsInput('');
      setPosAttachment(null);
      setStoreStep(0);
    };

    return (
      <div className="space-y-6">
        <FeatureHero
          kicker={`${activeProperty.name} · Store Turnover Portal`}
          title="My Monthly Turnover Return"
          description="Submit confidential monthly store sales in South African Rand (ZAR) with instant 15% VAT reconciliation and optional POS summary attachment."
          illustration="reporting"
          onboardingTrack="store_submissions"
          highlights={[
            { label: 'Active Period', value: activePeriod?.label ?? 'Nov 2026' },
            {
              label: 'Return Status',
              value: currentReturn ? RETURN_STATUS_META[currentReturn.status].label : 'Pending',
            },
          ]}
        />

        <DemoBannerNote text="Demo store-scoped isolation — you can view and submit only your own store's turnover returns." />

        {activePeriod && (
          <SurfaceCard className="p-6 space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EC] dark:border-[#24364C] pb-4">
              <div>
                <div className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                  {activePeriod.label} · Due {formatDateZA(activePeriod.deadline)}
                </div>
                <h2 className="text-lg font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                  {currentReturn ? `${currentReturn.unitCode} · ${currentReturn.retailerName}` : 'Submit Monthly Return'}
                </h2>
              </div>
              {currentReturn && (
                <StatusLabel
                  tone={RETURN_STATUS_META[currentReturn.status].tone}
                  label={RETURN_STATUS_META[currentReturn.status].label}
                />
              )}
            </div>

            {currentReturn && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                  <div className="text-[#475569] dark:text-[#9FB0C4]">Current Reported Value</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                    {currentReturn.amountCents === null
                      ? 'Missing (Not Submitted)'
                      : formatZAR(currentReturn.amountCents)}
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                  <div className="text-[#475569] dark:text-[#9FB0C4]">Revision</div>
                  <div className="text-base font-semibold font-mono tabular-nums text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                    Rev {currentReturn.revision} · {currentReturn.vatBasis.replace('_', ' ').toUpperCase()}
                  </div>
                </div>
              </div>
            )}

            {currentReturn?.reviewerNote && (
              <div className="rounded-[12px] border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                Finance Reviewer Note: {currentReturn.reviewerNote}
              </div>
            )}

            {submittedTurnoverSummary ? (
              <SubmissionSuccessPanel
                title="Turnover Return Submitted for Finance Review"
                summary={submittedTurnoverSummary}
                primaryLabel="Submit Revised Figure"
                onPrimary={() => setSubmittedTurnoverSummary(null)}
              />
            ) : (
              <form onSubmit={handleStoreSubmit} className="space-y-4">
                <SubmissionStepBar
                  steps={[
                    { id: 'amount', label: 'Period & ZAR Amount' },
                    { id: 'pos', label: 'POS Z-Read (Optional)' },
                    { id: 'confirm', label: 'VAT Check & Submit' },
                  ]}
                  currentStep={storeStep}
                  onStepSelect={setStoreStep}
                />

                {submitError && (
                  <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {submitError}
                  </div>
                )}

                {storeStep === 0 && (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ret-period" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                          Reporting Period
                        </label>
                        <select
                          id="ret-period"
                          value={activePeriod.id}
                          onChange={(e) => setSelectedPeriodId(e.target.value)}
                          className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                        >
                          {propPeriods.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label} ({p.status})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ret-vat" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                          VAT Basis
                        </label>
                        <select
                          id="ret-vat"
                          value={vatBasis}
                          onChange={(e) => setVatBasis(e.target.value as 'excl_vat' | 'incl_vat')}
                          className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                        >
                          <option value="excl_vat">Excluding VAT (15% SA Standard)</option>
                          <option value="incl_vat">Including VAT</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ret-rands" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                        Monthly Gross Turnover (ZAR Rands)
                      </label>
                      <input
                        id="ret-rands"
                        type="number"
                        min="0"
                        step="1"
                        value={randsInput}
                        onChange={(e) => setRandsInput(e.target.value)}
                        placeholder="e.g. 685000"
                        className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm font-mono tabular-nums text-[#14283C] dark:text-[#F7F0E5]"
                      />
                    </div>

                    {hasValidRands && (
                      <div className="grid grid-cols-3 gap-2 rounded-[12px] border border-[#D5E0EC] dark:border-[#24364C] bg-[#F8FAFC] dark:bg-[#0E1A2A] p-3 text-xs">
                        <div>
                          <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Excl. VAT</div>
                          <div className="font-mono font-semibold tabular-nums mt-0.5">
                            {formatZAR(vatBreakdown.exclVatCents)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">15% VAT</div>
                          <div className="font-mono font-semibold tabular-nums mt-0.5">
                            {formatZAR(vatBreakdown.vatPortionCents)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#4A5B6E] dark:text-[#9CB0C6]">Incl. VAT</div>
                          <div className="font-mono font-semibold tabular-nums text-[#8C6730] dark:text-[#D2B17C] mt-0.5">
                            {formatZAR(vatBreakdown.inclVatCents)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {storeStep === 1 && (
                  <InteractiveFileDropzone
                    kind="document"
                    label="Supporting POS Z-Read / Month-End Summary (Optional)"
                    hint="CSV, PDF, or screenshot stays strictly inside browser demo memory."
                    value={posAttachment}
                    onChange={setPosAttachment}
                    samplePreset={{
                      buttonLabel: 'Attach Sample POS Month-End CSV',
                      payload: {
                        fileName: 'POS_Month_End_Summary_Nov2026_DEMO.csv',
                        mimeType: 'text/csv',
                        sizeBytes: 18432,
                        formattedSize: '18 KB',
                      },
                    }}
                  />
                )}

                {storeStep === 2 && (
                  <SubmissionReviewCard
                    heading="Confidential Turnover Declaration"
                    rows={[
                      { label: 'Reporting Period', value: activePeriod.label },
                      { label: 'Declared Amount', value: formatZAR(Math.round((hasValidRands ? numericRands : 0) * 100)) },
                      { label: 'Excl. VAT Equivalent', value: formatZAR(vatBreakdown.exclVatCents) },
                      { label: '15% SA VAT Portion', value: formatZAR(vatBreakdown.vatPortionCents) },
                    ]}
                    attachmentName={posAttachment?.fileName}
                  />
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  {storeStep > 0 ? (
                    <SecondaryButton type="button" onClick={() => setStoreStep((s) => Math.max(0, s - 1))}>
                      Back
                    </SecondaryButton>
                  ) : (
                    <span className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">
                      R 0 permitted for closed/non-trading months
                    </span>
                  )}

                  {storeStep < 2 ? (
                    <PrimaryButton type="button" onClick={handleStoreNext}>
                      Continue
                    </PrimaryButton>
                  ) : (
                    <PrimaryButton type="submit">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Return for Finance Review</span>
                    </PrimaryButton>
                  )}
                </div>
              </form>
            )}
          </SurfaceCard>
        )}

        <SurfaceCard className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DCE4EC] dark:border-[#24364C]">
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Submission History
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reported Turnover</th>
                  <th className="py-3 px-4">Revision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {myReturns.map((r) => {
                  const p = propPeriods.find((pp) => pp.id === r.periodId);
                  return (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-medium">{p?.label ?? r.periodId}</td>
                      <td className="py-3 px-4">
                        <StatusLabel
                          tone={RETURN_STATUS_META[r.status].tone}
                          label={RETURN_STATUS_META[r.status].label}
                        />
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {r.amountCents === null ? '— (Missing)' : formatZAR(r.amountCents)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#475569] dark:text-[#9FB0C4]">
                        Rev {r.revision}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  // Authorized Management / Finance View
  const handleExportCsv = () => {
    if (!activePeriod) return;
    const headers = [
      'Period',
      'Unit Code',
      'Retailer (DEMO)',
      'Category',
      'Area m2',
      'Status',
      'Turnover ZAR',
      'VAT Basis',
      'Revision',
      'Submitted At',
    ];
    const rows = filteredReturns.map((r) => [
      activePeriod.label,
      r.unitCode,
      r.retailerName,
      r.category,
      r.areaSqm,
      r.status,
      r.amountCents === null ? '' : (r.amountCents / 100).toFixed(2),
      r.vatBasis,
      r.revision,
      r.submittedAt ?? '',
    ]);
    const csv = buildCsvString(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `newmarket-one-turnover-${activePeriod.monthKey}-demo.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    if (!activePeriod) return;
    await generateNewmarketPdf({
      title: `Retail Intelligence & Turnover Report (${activePeriod.label})`,
      subtitle: `${activeProperty.name} — Confidential ZAR Sales & Footfall Summary`,
      centreName: activeProperty.name,
      metadata: [
        { label: 'Published Centre GLA', value: formatSqm(activeProperty.totalGlaSqm) },
        { label: 'Approved Turnover', value: formatZAR(stats.totalApprovedCents) },
        { label: 'Reporting Completion', value: `${stats.completionPct}%` },
        { label: 'Missing Returns', value: `${stats.missingCount} stores` },
      ],
      sections: [
        {
          heading: 'Executive Turnover Summary',
          body: `Monthly turnover verification across ${activeProperty.name} for ${activePeriod.label}. Total approved turnover stands at ${formatZAR(stats.totalApprovedCents)} with ${stats.approvedCount} of ${stats.totalExpected} store returns successfully verified by finance.`,
        },
        {
          heading: 'Category Sales Breakdown',
          body: categoryChartData.map((c) => `${c.category}: R${c.turnoverM}M (${c.densityR} R/m²)`).join(' · '),
        },
      ],
      filename: `Newmarket_Turnover_Report_${activePeriod.monthKey}.pdf`,
    });
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Confidential ZAR Intelligence`}
        title="Retail Intelligence & Turnover Verification"
        description="Track monthly reporting completion, verify submitted ZAR returns, inspect category trading density (R/m²), and export formula-safe CSV & branded PDF reports."
        illustration="reporting"
        onboardingTrack="store_submissions"
        highlights={[
          { label: 'Completion Rate', numericValue: stats.completionPct, suffix: '%' },
          { label: 'Approved Returns', numericValue: stats.approvedCount },
          { label: 'Awaiting Review', numericValue: stats.submittedCount },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select reporting period"
              value={activePeriod?.id ?? ''}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              className="rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-white dark:bg-[#121E2D] px-3 py-2 text-xs font-medium text-[#14283C] dark:text-[#F7F0E5]"
            >
              {propPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.status})
                </option>
              ))}
            </select>
            {canExport && (
              <>
                <SecondaryButton type="button" onClick={handleExportCsv}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export CSV</span>
                </SecondaryButton>
                <PrimaryButton type="button" onClick={() => void handleExportPdf()}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export PDF</span>
                </PrimaryButton>
              </>
            )}
          </div>
        }
      />

      <DemoBannerNote text="Fictional ZAR demo figures only. Missing returns (null) are explicitly separated from zero-rand (R 0) trading reports and excluded from trading density denominators." />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStatCard
          label="Approved Turnover"
          value={formatZAR(stats.totalApprovedCents)}
          meta={`${activePeriod?.label ?? ''} verified ZAR`}
          icon={BarChart3}
          tone="gold"
        />
        <KpiStatCard
          label="Trading Density"
          value={stats.densityCentsPerSqm ? `${formatZAR(stats.densityCentsPerSqm)}/m²` : '—'}
          meta="Approved turnover per m²"
          icon={TrendingUp}
          tone="emerald"
        />
        <KpiStatCard
          label="Completion Rate"
          value={`${stats.completionPct}%`}
          meta={`${stats.approvedCount} / ${stats.totalExpected} returns approved`}
          icon={CheckCircle2}
          progressPct={stats.completionPct}
          tone="emerald"
        />
        <KpiStatCard
          label="Pending & Missing"
          value={`${stats.submittedCount + stats.missingCount}`}
          meta={`${stats.submittedCount} review · ${stats.missingCount} missing`}
          icon={Clock}
          tone={stats.missingCount > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Category Chart with Table Toggle */}
      <SurfaceCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#102033] dark:text-[#F7F0E5]">
              Category Turnover (R Millions) &amp; Trading Density
            </h2>
            <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6]">
              Derived strictly from Finance-approved returns in {activePeriod?.label}
            </p>
          </div>
          <SegmentedControl<'chart' | 'table'>
            ariaLabel="Category turnover display mode"
            value={chartMode}
            onChange={setChartMode}
            options={[
              { value: 'chart', label: 'Chart' },
              { value: 'table', label: 'Table' },
            ]}
          />
        </div>

        {categoryChartData.length === 0 ? (
          <EmptyState
            title="No approved category returns yet for this period"
            description="Approve submitted returns below to populate category turnover and trading density metrics."
            icon={BarChart3}
          />
        ) : chartMode === 'chart' ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24364C" opacity={0.35} />
                <XAxis dataKey="category" tick={{ fill: '#9FB0C4', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9FB0C4', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1A2B',
                    borderColor: '#D2B17C',
                    borderRadius: 12,
                    color: '#F7F0E5',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="turnoverM" name="Approved Turnover (R M)" fill="#D2B17C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[#475569] dark:text-[#9FB0C4]">
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Approved Turnover (R M)</th>
                  <th className="py-2 px-3">Trading Density (R/m²)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {categoryChartData.map((row) => (
                  <tr key={row.category}>
                    <td className="py-2.5 px-3 font-medium">{row.category}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">R {row.turnoverM.toFixed(2)}M</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">R {row.densityR.toLocaleString('en-ZA')}/m²</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Completion & Finance Verification Table */}
      <SurfaceCard className="overflow-hidden">
        <div className="p-4 border-b border-[#DCE4EC] dark:border-[#24364C] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
            Store Return Verification Ledger ({filteredReturns.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'submitted', 'approved', 'changes_requested', 'missing'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-[9px] px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#14283C] text-[#F7F0E5] dark:bg-[#D2B17C] dark:text-[#0B1523]'
                    : 'bg-[#F5F7FA] dark:bg-[#18273A] text-[#475569] dark:text-[#9FB0C4]'
                }`}
              >
                {st === 'all' ? 'All' : st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                <th className="py-3 px-4">Store &amp; Unit</th>
                <th className="py-3 px-4">Area</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submitted ZAR</th>
                <th className="py-3 px-4">Submitted</th>
                {canReview && <th className="py-3 px-4 text-right">Finance Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
              {filteredReturns.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                      <span className="font-mono text-xs text-[#8C6730] dark:text-[#D2B17C] mr-1.5">
                        {r.unitCode}
                      </span>
                      {r.retailerName}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">{r.category}</div>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums">{formatSqm(r.areaSqm)}</td>
                  <td className="py-3 px-4">
                    <StatusLabel
                      tone={RETURN_STATUS_META[r.status].tone}
                      label={RETURN_STATUS_META[r.status].label}
                    />
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs">
                    {r.amountCents === null ? (
                      <span className="text-rose-600 dark:text-rose-300">— (Not submitted)</span>
                    ) : (
                      <span className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                        {formatZAR(r.amountCents)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#475569] dark:text-[#9FB0C4]">
                    {r.submittedAt ? formatDateTimeZA(r.submittedAt) : 'Pending'}
                  </td>
                  {canReview && (
                    <td className="py-3 px-4 text-right">
                      {r.status === 'submitted' ? (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <input
                            type="text"
                            aria-label={`Correction note for ${r.retailerName}`}
                            value={reviewNotes[r.id] ?? ''}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                            }
                            placeholder="Note..."
                            className="w-28 rounded-[8px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-2 py-1 text-xs"
                          />
                          <SecondaryButton
                            type="button"
                            onClick={() =>
                              reviewSalesReturn(
                                r.id,
                                'changes_requested',
                                reviewNotes[r.id] || 'Verify POS month-end cut-off against VAT basis.'
                              )
                            }
                            className="text-xs px-2.5 py-1 min-h-[30px]"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Return</span>
                          </SecondaryButton>
                          <PrimaryButton
                            type="button"
                            onClick={() =>
                              reviewSalesReturn(r.id, 'approved', reviewNotes[r.id] || 'Verified.')
                            }
                            className="text-xs px-2.5 py-1 min-h-[30px]"
                          >
                            Approve
                          </PrimaryButton>
                        </div>
                      ) : (
                        <span className="text-xs text-[#64748B] dark:text-[#7E92AA]">
                          {r.reviewerNote ?? '—'}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    </div>
  );
}
