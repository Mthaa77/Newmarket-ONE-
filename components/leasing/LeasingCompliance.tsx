'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  Plus,
} from 'lucide-react';
import { generateNewmarketPdf } from '@/lib/pdf-export';
import {
  can,
  DEMO_TODAY,
  formatDateZA,
  formatSqm,
  getUnitOccupancyMap,
} from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { ComplianceCertificate } from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  EmptyState,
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

const CERT_TONE: Record<ComplianceCertificate['status'], { label: string; tone: SemanticTone }> = {
  valid: { label: 'Valid', tone: 'emerald' },
  expiring_soon: { label: 'Expiring Soon', tone: 'amber' },
  expired: { label: 'Expired', tone: 'coral' },
  pending_review: { label: 'Pending Review', tone: 'blue' },
};

export function LeasingCompliance() {
  const router = useRouter();
  const {
    state,
    activeUser,
    activeProperty,
    kpis,
    updateComplianceCertStatus,
    submitComplianceCertificate,
  } = useAppStore();

  const isStoreMgr = activeUser.role === 'store_manager';
  const canManageCompliance = can(activeUser, 'manage:compliance');
  const canViewLeasing = can(activeUser, 'view:leasing');

  const [tab, setTab] = useState<'leases' | 'vacancies' | 'compliance'>(
    canViewLeasing ? 'leases' : 'compliance'
  );

  // Compliance certificate submission modal state
  const [certOpen, setCertOpen] = useState(false);
  const [certStep, setCertStep] = useState(0);
  const [certError, setCertError] = useState<string | null>(null);
  const [certOccId, setCertOccId] = useState<string>(activeUser.occupancyId ?? '');
  const [certDocType, setCertDocType] = useState<ComplianceCertificate['docType']>('Electrical COC');
  const [certIssuer, setCertIssuer] = useState('');
  const [certEffective, setCertEffective] = useState('2026-11-26');
  const [certExpiry, setCertExpiry] = useState('2027-11-25');
  const [certFile, setCertFile] = useState<LocalAttachmentPayload | null>(null);
  const [certSubmittedLabel, setCertSubmittedLabel] = useState<string | null>(null);

  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u])), [state.units]);
  const retMap = useMemo(() => new Map(state.retailers.map((r) => [r.id, r])), [state.retailers]);

  const activeOccs = useMemo(() => {
    const todayMs = new Date(`${DEMO_TODAY}T12:00:00Z`).getTime();
    return state.occupancies
      .filter((o) => {
        if (o.propertyId !== activeProperty.id || o.tradingStatus === 'ended') return false;
        if (isStoreMgr) return o.id === activeUser.occupancyId;
        return true;
      })
      .map((occ) => {
        const unit = unitMap.get(occ.unitId);
        const ret = retMap.get(occ.retailerId);
        const endMs = new Date(`${occ.activeTo}T12:00:00Z`).getTime();
        const daysRemaining = Math.round((endMs - todayMs) / (1000 * 3600 * 24));
        return { occ, unit, ret, daysRemaining };
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [state.occupancies, activeProperty.id, isStoreMgr, activeUser.occupancyId, unitMap, retMap]);

  const effectiveCertOccId = certOccId || activeUser.occupancyId || activeOccs[0]?.occ.id || '';
  const selectedCertTarget = activeOccs.find((item) => item.occ.id === effectiveCertOccId);

  const vacantUnits = useMemo(() => {
    const occByUnit = getUnitOccupancyMap(state.occupancies, activeProperty.id);
    return state.units.filter(
      (u) => u.propertyId === activeProperty.id && u.rentable && !occByUnit.has(u.id)
    );
  }, [state.units, state.occupancies, activeProperty.id]);

  const scopedCerts = useMemo(() => {
    return state.complianceCerts.filter((c) => {
      if (c.propertyId !== activeProperty.id) return false;
      if (isStoreMgr) return c.occupancyId === activeUser.occupancyId;
      return true;
    });
  }, [state.complianceCerts, activeProperty.id, isStoreMgr, activeUser.occupancyId]);

  const attentionCertsCount = useMemo(
    () => scopedCerts.filter((c) => c.status === 'expired' || c.status === 'expiring_soon').length,
    [scopedCerts]
  );

  const resetCertModal = () => {
    setCertStep(0);
    setCertError(null);
    setCertSubmittedLabel(null);
    setCertIssuer('');
    setCertFile(null);
  };

  const handleCertNext = () => {
    if (certStep === 0) {
      if (!certIssuer.trim()) {
        setCertError('Enter the issuing authority, accredited inspector, or underwriter name.');
        return;
      }
      if (!certEffective || !certExpiry || certExpiry <= certEffective) {
        setCertError('Expiry date must be after the certificate effective date.');
        return;
      }
      setCertError(null);
      setCertStep(1);
      return;
    }
    if (certStep === 1) {
      setCertError(null);
      setCertStep(2);
    }
  };

  const handleCertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitComplianceCertificate({
      occupancyId: effectiveCertOccId,
      docType: certDocType,
      issuer: certIssuer,
      effectiveDate: certEffective,
      expiryDate: certExpiry,
      fileName: certFile?.fileName,
    });
    if (!res.ok) {
      setCertError(res.error ?? 'Could not submit certificate.');
      return;
    }
    setCertSubmittedLabel(
      `${certDocType} for ${selectedCertTarget?.unit?.unitCode ?? 'Unit'} (${selectedCertTarget?.ret?.displayName ?? 'Store'})`
    );
    setTab('compliance');
    setCertError(null);
  };

  const handleExportCompliancePdf = async () => {
    await generateNewmarketPdf({
      title: 'Lease Milestones & Statutory Compliance Audit',
      subtitle: `${activeProperty.name} — Lease Expiry & Safety Certificates`,
      centreName: activeProperty.name,
      metadata: [
        { label: 'Active Leases', value: String(activeOccs.length) },
        { label: 'Vacant Units', value: String(kpis.vacantUnits) },
        { label: 'Certs Due Attention', value: String(attentionCertsCount) },
        { label: 'Total Scoped Certs', value: String(scopedCerts.length) },
      ],
      sections: [
        {
          heading: 'Leasing Horizon & Vacancies',
          body: `Mall at Newmarket maintains ${activeOccs.length} active retail leases across ${activeProperty.name}. There are currently ${kpis.vacantUnits} vacant or fit-out units available for prospective national tenants.`,
        },
        {
          heading: 'Statutory Compliance Status',
          body: `All electrical COC, public liability, fire equipment, and hygiene certificates are monitored through the Carter Retail OS compliance vault. ${attentionCertsCount} certificates require immediate renewal or underwriter review.`,
        },
      ],
      filename: `Newmarket_Leasing_Compliance_Audit.pdf`,
    });
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Lease Milestones & Statutory Compliance`}
        title="Leasing & Compliance"
        description="Monitor lease expiry horizons, inspect rentable vacancies, and submit or verify tenant COC, public liability, fire, and hygiene certificates."
        illustration="leasing"
        onboardingTrack="operations_bookings"
        highlights={[
          { label: 'Active Leases', numericValue: activeOccs.length },
          { label: 'Vacant Units', numericValue: kpis.vacantUnits },
          { label: 'Certs Due Attention', numericValue: attentionCertsCount },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton type="button" onClick={() => void handleExportCompliancePdf()}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export PDF Audit</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => {
                resetCertModal();
                setCertOpen(true);
              }}
              disabled={activeOccs.length === 0}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Submit Compliance Cert</span>
            </PrimaryButton>
          </div>
        }
      />

      <DemoBannerNote text="Operational reference only — lease reference numbers and dates are not legal or financial source-of-truth records (defer to formal MRI/MDA agreements)." />

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <SegmentedControl<'leases' | 'vacancies' | 'compliance'>
          ariaLabel="Leasing and compliance views"
          value={tab}
          onChange={setTab}
          options={
            canViewLeasing
              ? [
                  { value: 'leases', label: `Lease Horizon (${activeOccs.length})` },
                  { value: 'vacancies', label: `Vacant Units (${kpis.vacantUnits})` },
                  { value: 'compliance', label: `Compliance Certs (${scopedCerts.length})` },
                ]
              : [{ value: 'compliance', label: `Compliance Certs (${scopedCerts.length})` }]
          }
        />
      </div>

      {tab === 'leases' && canViewLeasing && (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                  <th className="py-3 px-4">Unit &amp; Retailer</th>
                  <th className="py-3 px-4">MRI Ref ID</th>
                  <th className="py-3 px-4">Area</th>
                  <th className="py-3 px-4">Lease Term</th>
                  <th className="py-3 px-4">Horizon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {activeOccs.slice(0, 28).map(({ occ, unit, ret, daysRemaining }) => (
                  <tr
                    key={occ.id}
                    onClick={() => router.push(`/tenants?unit=${unit?.unitCode ?? ''}`)}
                    className="hover:bg-[#F5F7FA] dark:hover:bg-[#17263A] cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                        <span className="font-mono text-xs text-[#8C6730] dark:text-[#D2B17C] mr-1.5">
                          {unit?.unitCode}
                        </span>
                        {ret?.displayName}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">{ret?.category}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] dark:text-[#9FB0C4]">
                      {occ.leaseRefId}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">
                      {unit ? formatSqm(unit.areaSqm) : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                      {formatDateZA(occ.activeFrom)} — {formatDateZA(occ.activeTo)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel
                        tone={daysRemaining <= 180 ? 'amber' : 'emerald'}
                        label={daysRemaining <= 0 ? 'Due Renewal' : `${daysRemaining} days left`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      {tab === 'vacancies' && canViewLeasing && (
        vacantUnits.length === 0 ? (
          <EmptyState
            title="100% Unit Occupancy"
            description="All rentable units in this property currently have an active occupancy."
            icon={Building2}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vacantUnits.map((u) => (
              <SurfaceCard key={u.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                    {u.unitCode}
                  </span>
                  <StatusLabel
                    tone={u.status === 'under_fitout' ? 'amber' : 'coral'}
                    label={u.status === 'under_fitout' ? 'Under Fit-out' : 'Vacant'}
                  />
                </div>
                <div className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  {u.zone}
                </div>
                <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#9FB0C4]">
                  <span>Type: {u.unitType.replace('_', ' ')}</span>
                  <span className="font-mono tabular-nums font-medium">{formatSqm(u.areaSqm)}</span>
                </div>
                <div className="flex gap-2 pt-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => router.push(`/map?unit=${u.unitCode}`)}
                    className="flex-1 text-xs py-1.5 min-h-[34px]"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Locate on Map</span>
                  </SecondaryButton>
                  <PrimaryButton
                    type="button"
                    onClick={() => router.push(`/tenants?unit=${u.unitCode}`)}
                    className="flex-1 text-xs py-1.5 min-h-[34px]"
                  >
                    <span>Inspect Unit</span>
                  </PrimaryButton>
                </div>
              </SurfaceCard>
            ))}
          </div>
        )
      )}

      {tab === 'compliance' && (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                  <th className="py-3 px-4">Store &amp; Unit</th>
                  <th className="py-3 px-4">Certificate Type</th>
                  <th className="py-3 px-4">Issuer</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Status</th>
                  {canManageCompliance && <th className="py-3 px-4 text-right">Verification</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                {scopedCerts.map((cert) => (
                  <tr key={cert.id}>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                        <span className="font-mono text-xs text-[#8C6730] dark:text-[#D2B17C] mr-1.5">
                          {cert.unitCode}
                        </span>
                        {cert.retailerName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-[#8C6730] dark:text-[#D2B17C] shrink-0" aria-hidden="true" />
                      <span>{cert.docType}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#9FB0C4]">{cert.issuer}</td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">{formatDateZA(cert.expiryDate)}</td>
                    <td className="py-3.5 px-4">
                      <StatusLabel
                        tone={CERT_TONE[cert.status].tone}
                        label={CERT_TONE[cert.status].label}
                      />
                    </td>
                    {canManageCompliance && (
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {cert.status !== 'valid' && (
                            <PrimaryButton
                              type="button"
                              onClick={() => updateComplianceCertStatus(cert.id, 'valid')}
                              className="text-xs px-2.5 py-1 min-h-[30px]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Verify Valid</span>
                            </PrimaryButton>
                          )}
                          {cert.status === 'valid' && (
                            <SecondaryButton
                              type="button"
                              onClick={() => updateComplianceCertStatus(cert.id, 'expiring_soon')}
                              className="text-xs px-2.5 py-1 min-h-[30px]"
                            >
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Flag Renewal</span>
                            </SecondaryButton>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      {/* Submit Compliance Certificate Modal */}
      <Modal
        open={certOpen}
        onClose={() => {
          setCertOpen(false);
          resetCertModal();
        }}
        title="Submit Statutory Compliance Certificate"
        subtitle="Creates a pending-review statutory record with local document staging"
      >
        {certSubmittedLabel ? (
          <SubmissionSuccessPanel
            title="Certificate Submitted for Verification"
            summary={`${certSubmittedLabel} has been logged as Pending Review in the Compliance Register.`}
            secondaryLabel="Submit Another Cert"
            onSecondary={resetCertModal}
            primaryLabel="View Compliance Register"
            onPrimary={() => {
              setCertOpen(false);
              resetCertModal();
            }}
          />
        ) : (
          <form onSubmit={handleCertSubmit} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'details', label: 'Store & Cert Details' },
                { id: 'file', label: 'Certificate File' },
                { id: 'review', label: 'Review & Submit' },
              ]}
              currentStep={certStep}
              onStepSelect={setCertStep}
            />

            {certError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {certError}
              </div>
            )}

            {certStep === 0 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="cert-occ" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Tenant Store
                  </label>
                  <select
                    id="cert-occ"
                    value={effectiveCertOccId}
                    onChange={(e) => setCertOccId(e.target.value)}
                    disabled={isStoreMgr}
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  >
                    {activeOccs.map((item) => (
                      <option key={item.occ.id} value={item.occ.id}>
                        {item.unit?.unitCode} · {item.ret?.displayName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cert-type" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Certificate Type
                    </label>
                    <select
                      id="cert-type"
                      value={certDocType}
                      onChange={(e) => setCertDocType(e.target.value as ComplianceCertificate['docType'])}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="Electrical COC">Electrical COC</option>
                      <option value="Public Liability Insurance">Public Liability Insurance</option>
                      <option value="Fire Safety Certificate">Fire Safety Certificate</option>
                      <option value="Food Hygiene Certificate">Food Hygiene Certificate</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cert-issuer" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Issuer / Underwriter
                    </label>
                    <input
                      id="cert-issuer"
                      type="text"
                      required
                      value={certIssuer}
                      onChange={(e) => setCertIssuer(e.target.value)}
                      placeholder="e.g. Gauteng Accredited Electrical"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cert-eff" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Effective Date
                    </label>
                    <input
                      id="cert-eff"
                      type="date"
                      value={certEffective}
                      onChange={(e) => setCertEffective(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cert-exp" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Expiry Date
                    </label>
                    <input
                      id="cert-exp"
                      type="date"
                      value={certExpiry}
                      onChange={(e) => setCertExpiry(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>
              </div>
            )}

            {certStep === 1 && (
              <InteractiveFileDropzone
                kind="document"
                label="Attach Scanned Certificate (Optional)"
                hint="PDF or image copy stays strictly inside local browser demo memory."
                value={certFile}
                onChange={setCertFile}
                samplePreset={{
                  buttonLabel: 'Stage Sample COC PDF',
                  payload: {
                    fileName: 'Electrical_COC_Signed_Demo_2026.pdf',
                    mimeType: 'application/pdf',
                    sizeBytes: 286720,
                    formattedSize: '280 KB',
                  },
                }}
              />
            )}

            {certStep === 2 && (
              <SubmissionReviewCard
                heading="Statutory Compliance Submission"
                rows={[
                  {
                    label: 'Store',
                    value: `${selectedCertTarget?.unit?.unitCode ?? ''} · ${selectedCertTarget?.ret?.displayName ?? ''}`,
                  },
                  { label: 'Certificate Type', value: certDocType },
                  { label: 'Issuer / Underwriter', value: certIssuer },
                  { label: 'Validity Window', value: `${formatDateZA(certEffective)} – ${formatDateZA(certExpiry)}` },
                ]}
                attachmentName={certFile?.fileName}
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {certStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setCertStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setCertOpen(false);
                    resetCertModal();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {certStep < 2 ? (
                <PrimaryButton type="button" onClick={handleCertNext}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Submit Certificate</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
