'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Plus,
  XCircle,
} from 'lucide-react';
import {
  can,
  formatDateZA,
  formatSqm,
  formatZAR,
  hasBookingOverlap,
} from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import {
  NEWMARKET_EXHIBITION_BENCHMARKS,
  NEWMARKET_EXHIBITION_TERMS,
  NEWMARKET_MANAGEMENT_CONTACTS,
} from '@/lib/newmarket-dossier';
import { computeExhibitionQuote } from '@/lib/submission';
import type { BookingStatus } from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  EmptyState,
  Modal,
  PrimaryButton,
  SecondaryButton,
  StatusLabel,
  SurfaceCard,
  type SemanticTone,
} from '@/components/ui/primitives';
import {
  SubmissionReviewCard,
  SubmissionStepBar,
  SubmissionSuccessPanel,
} from '@/components/ui/SubmissionPrimitives';

const BOOKING_STATUS_META: Record<BookingStatus, { label: string; tone: SemanticTone }> = {
  requested: { label: 'Requested', tone: 'blue' },
  provisional_hold: { label: 'Provisional Hold', tone: 'amber' },
  approved: { label: 'Approved', tone: 'gold' },
  confirmed: { label: 'Confirmed', tone: 'emerald' },
  completed: { label: 'Completed', tone: 'slate' },
  rejected: { label: 'Rejected', tone: 'coral' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
};

const CALENDAR_DAYS = [
  '2026-11-26',
  '2026-11-27',
  '2026-11-28',
  '2026-11-29',
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
];

export function ExhibitionsWorkspace() {
  const {
    state,
    activeUser,
    activeProperty,
    createExhibitionBooking,
    transitionExhibitionBooking,
  } = useAppStore();

  const canManage = can(activeUser, 'manage:exhibitions');

  const propSpaces = useMemo(
    () => state.exhibitionSpaces.filter((s) => s.propertyId === activeProperty.id),
    [state.exhibitionSpaces, activeProperty.id]
  );

  const propBookings = useMemo(
    () => state.exhibitionBookings.filter((b) => b.propertyId === activeProperty.id),
    [state.exhibitionBookings, activeProperty.id]
  );

  const [bookingOpen, setBookingOpen] = useState(false);
  const [spaceId, setSpaceId] = useState<string>(propSpaces[0]?.id ?? '');
  const [applicantCompany, setApplicantCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [activationTitle, setActivationTitle] = useState('');
  const [startDate, setStartDate] = useState('2026-11-28');
  const [endDate, setEndDate] = useState('2026-11-30');
  const [notes, setNotes] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingStep, setBookingStep] = useState(0);
  const [confirmedBookingTitle, setConfirmedBookingTitle] = useState<string | null>(null);

  const selectedSpace = useMemo(
    () => propSpaces.find((s) => s.id === spaceId) ?? propSpaces[0] ?? null,
    [propSpaces, spaceId]
  );

  const liveConflict = useMemo(() => {
    if (!spaceId || !startDate || !endDate) return null;
    return hasBookingOverlap(propBookings, spaceId, startDate, endDate);
  }, [propBookings, spaceId, startDate, endDate]);

  const quoteSummary = useMemo(
    () => computeExhibitionQuote(selectedSpace?.indicativeDailyRateCents ?? 250000, startDate, endDate),
    [selectedSpace?.indicativeDailyRateCents, startDate, endDate]
  );

  const provisionalCount = useMemo(
    () => propBookings.filter((b) => b.status === 'provisional_hold' || b.status === 'requested').length,
    [propBookings]
  );

  const confirmedCount = useMemo(
    () => propBookings.filter((b) => b.status === 'confirmed' || b.status === 'approved').length,
    [propBookings]
  );

  const resetBookingWizard = () => {
    setBookingStep(0);
    setBookingError(null);
    setConfirmedBookingTitle(null);
    setApplicantCompany('');
    setContactName('');
    setContactEmail('');
    setActivationTitle('');
    setNotes('');
  };

  const openModalForSpace = (id: string) => {
    resetBookingWizard();
    setSpaceId(id);
    setBookingOpen(true);
  };

  const handleBookingNext = () => {
    if (bookingStep === 0) {
      if (!quoteSummary.validRange) {
        setBookingError('End date must be on or after the start date.');
        return;
      }
      if (liveConflict) {
        setBookingError(
          `Overlap Conflict Detected: ${liveConflict.activationTitle} (${liveConflict.startDate} to ${liveConflict.endDate}) already occupies this court.`
        );
        return;
      }
      setBookingError(null);
      setBookingStep(1);
      return;
    }
    if (bookingStep === 1) {
      if (!activationTitle.trim() || !applicantCompany.trim() || !contactName.trim()) {
        setBookingError('Enter the activation title, exhibitor company, and contact person.');
        return;
      }
      setBookingError(null);
      setBookingStep(2);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createExhibitionBooking({
      spaceId: spaceId || propSpaces[0]?.id || '',
      applicantCompany,
      contactName,
      contactEmail,
      activationTitle,
      startDate,
      endDate,
      notes,
    });
    if (!res.ok) {
      setBookingError(res.error ?? 'Could not create booking.');
      return;
    }
    setConfirmedBookingTitle(activationTitle.trim());
    setBookingError(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Concourse Courts & Activations`}
        title="Exhibition & Pop-Up Courts"
        description="Book mall promotional courts with automatic overlap protection, instant ZAR daily-rate quotes with 15% SA VAT, and provisional hold tracking."
        illustration="exhibitions"
        onboardingTrack="operations_bookings"
        highlights={[
          { label: 'Concourse Courts', numericValue: propSpaces.length },
          { label: 'Approved / Active', numericValue: confirmedCount },
          { label: 'Provisional Holds', numericValue: provisionalCount },
        ]}
        actions={
          canManage ? (
            <PrimaryButton
              type="button"
              onClick={() => openModalForSpace(propSpaces[0]?.id ?? '')}
              disabled={propSpaces.length === 0}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Court Booking</span>
            </PrimaryButton>
          ) : undefined
        }
      />

      <DemoBannerNote text="Simulated exhibition workflow — indicative ZAR rates and manual invoice references only. Real date-overlap protection prevents double-booking active court dates." />

      {propSpaces.length === 0 ? (
        <EmptyState
          title="No exhibition courts configured for this property"
          description="Switch to Mall at Newmarket to inspect the 4 concourse courts and live conflict checks."
          icon={CalendarClock}
        />
      ) : (
        <>
          {/* Court Space Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {propSpaces.map((sp) => {
              const activeBookingsCount = propBookings.filter(
                (b) => b.spaceId === sp.id && b.status !== 'cancelled' && b.status !== 'rejected'
              ).length;
              return (
                <SurfaceCard key={sp.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
                        {sp.code}
                      </span>
                      <span className="text-[#475569] dark:text-[#9FB0C4] font-mono tabular-nums">
                        {formatSqm(sp.areaSqm)}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                      {sp.name}
                    </h2>
                    <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#9FB0C4]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{sp.zone} · {sp.dimensionsM}</span>
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                      Power: {sp.powerSupply}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                      Permitted: {sp.permittedUses.join(' · ')}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">Indicative Rate</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-[#14283C] dark:text-[#F7F0E5]">
                        {formatZAR(sp.indicativeDailyRateCents)} / day
                      </div>
                    </div>
                    {canManage ? (
                      <SecondaryButton
                        type="button"
                        onClick={() => openModalForSpace(sp.id)}
                        className="text-xs px-3 py-1.5 min-h-[34px]"
                      >
                        Book ({activeBookingsCount})
                      </SecondaryButton>
                    ) : (
                      <span className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                        {activeBookingsCount} active
                      </span>
                    )}
                  </div>
                </SurfaceCard>
              );
            })}
          </div>

          {/* 14-Day Availability Matrix */}
          <SurfaceCard className="p-5 space-y-4 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                Court Availability Window (26 Nov – 09 Dec 2026)
              </h2>
              <div className="flex items-center gap-4 text-xs text-[#475569] dark:text-[#9FB0C4]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/80" aria-hidden="true" />
                  Confirmed / Approved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/80" aria-hidden="true" />
                  Provisional Hold
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#24364C]" aria-hidden="true" />
                  Available
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[#475569] dark:text-[#9FB0C4]">
                    <th className="py-2 pr-4 font-semibold whitespace-nowrap">Court</th>
                    {CALENDAR_DAYS.map((d) => (
                      <th key={d} className="py-2 px-1.5 text-center font-mono font-medium">
                        {d.slice(8)}/{d.slice(5, 7)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C]">
                  {propSpaces.map((sp) => (
                    <tr key={sp.id}>
                      <td className="py-2.5 pr-4 font-medium text-[#14283C] dark:text-[#F7F0E5] whitespace-nowrap">
                        <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1.5">{sp.code}</span>
                        {sp.name}
                      </td>
                      {CALENDAR_DAYS.map((day) => {
                        const hit = propBookings.find(
                          (b) =>
                            b.spaceId === sp.id &&
                            b.status !== 'cancelled' &&
                            b.status !== 'rejected' &&
                            day >= b.startDate &&
                            day <= b.endDate
                        );
                        return (
                          <td key={day} className="py-2 px-1 text-center">
                            <div
                              title={hit ? `${hit.activationTitle} (${hit.status})` : 'Available'}
                              className={`h-6 rounded-[6px] ${
                                !hit
                                  ? 'bg-[#EDF2F7] dark:bg-[#19283D]'
                                  : hit.status === 'confirmed' || hit.status === 'approved'
                                  ? 'bg-emerald-600/80'
                                  : 'bg-amber-500/80'
                              }`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Applications & Bookings Table */}
          <SurfaceCard className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DCE4EC] dark:border-[#24364C] flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                Exhibitor Bookings &amp; Applications ({propBookings.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9FB0C4]">
                    <th className="py-3 px-4">Activation &amp; Applicant</th>
                    <th className="py-3 px-4">Court</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Indicative Quote</th>
                    <th className="py-3 px-4">Status</th>
                    {canManage && <th className="py-3 px-4 text-right">Workflow Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] dark:divide-[#24364C] text-sm">
                  {propBookings.map((b) => {
                    const space = propSpaces.find((s) => s.id === b.spaceId);
                    return (
                      <tr key={b.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                            {b.activationTitle}
                          </div>
                          <div className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                            {b.applicantCompany} · {b.contactName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1">
                            {space?.code}
                          </span>
                          {space?.name}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                          {formatDateZA(b.startDate)} — {formatDateZA(b.endDate)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                          <div className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                            {formatZAR(b.quoteAmountCents)}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#7E92AA] capitalize">
                            {b.paymentRefStatus.replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel
                            tone={BOOKING_STATUS_META[b.status].tone}
                            label={BOOKING_STATUS_META[b.status].label}
                          />
                        </td>
                        {canManage && (
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {(b.status === 'requested' || b.status === 'provisional_hold') && (
                                <PrimaryButton
                                  type="button"
                                  onClick={() => transitionExhibitionBooking(b.id, 'approved')}
                                  className="text-xs px-2.5 py-1 min-h-[30px]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Approve</span>
                                </PrimaryButton>
                              )}
                              {b.status === 'approved' && (
                                <PrimaryButton
                                  type="button"
                                  onClick={() => transitionExhibitionBooking(b.id, 'confirmed')}
                                  className="text-xs px-2.5 py-1 min-h-[30px]"
                                >
                                  Confirm Ref
                                </PrimaryButton>
                              )}
                              {b.status !== 'cancelled' && b.status !== 'rejected' && (
                                <SecondaryButton
                                  type="button"
                                  onClick={() => transitionExhibitionBooking(b.id, 'cancelled')}
                                  className="text-xs px-2.5 py-1 min-h-[30px]"
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Cancel</span>
                                </SecondaryButton>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Master Dossier §7: Published Exhibition Tariffs & Governance Reference */}
          <SurfaceCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4EC] dark:border-[#24364C]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Published Exhibition Court Tariffs &amp; Governance Reference (Dossier §7)
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                  Historical August 2024 brochure benchmarks paired with 2026 map pin Court 4 — confirm live pricing with Exhibitions Management before issuing final agreements.
                </p>
              </div>
              {(() => {
                const exMgr = NEWMARKET_MANAGEMENT_CONTACTS.find((c) => c.role === 'Exhibitions Manager');
                return exMgr ? (
                  <div className="text-xs text-right shrink-0">
                    <div className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                      {exMgr.name} · {exMgr.role}
                    </div>
                    <div className="text-[#8C6730] dark:text-[#D2B17C] tabular-nums">
                      {exMgr.phone} · {exMgr.email}
                    </div>
                  </div>
                ) : null;
              })()}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE4EC] dark:border-[#24364C] text-[#475569] dark:text-[#9FB0C4]">
                      <th className="py-2 pr-3 font-medium">Court Location</th>
                      <th className="py-2 px-3 font-medium">Dimensions</th>
                      <th className="py-2 px-3 font-medium text-right">Historic Daily</th>
                      <th className="py-2 px-3 font-medium text-right">Historic Weekly</th>
                      <th className="py-2 pl-3 font-medium">Source Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC]/80 dark:divide-[#24364C]">
                    {NEWMARKET_EXHIBITION_BENCHMARKS.map((row) => (
                      <tr key={row.code}>
                        <td className="py-2.5 pr-3 font-medium text-[#14283C] dark:text-[#F7F0E5]">
                          <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1.5">{row.code}</span>
                          {row.court}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular text-[#475569] dark:text-[#9FB0C4]">
                          {row.dimensions}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {row.historicDailyZar != null ? `R ${row.historicDailyZar.toLocaleString('en-ZA')}` : 'TBC'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {row.historicWeeklyZar != null ? `R ${row.historicWeeklyZar.toLocaleString('en-ZA')}` : 'TBC'}
                        </td>
                        <td className="py-2.5 pl-3 text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                          {row.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 space-y-2 text-xs">
                <div className="font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  Historical Operating Conditions
                </div>
                <ul className="divide-y divide-[#DCE4EC]/80 dark:divide-[#24364C] border-y border-[#DCE4EC]/80 dark:border-[#24364C]">
                  {NEWMARKET_EXHIBITION_TERMS.map((term) => (
                    <li key={term} className="py-2 text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                      {term}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SurfaceCard>
        </>
      )}

      {/* Booking Modal with Conflict Validation & 3-Step Flow */}
      <Modal
        open={bookingOpen}
        onClose={() => {
          setBookingOpen(false);
          resetBookingWizard();
        }}
        title="Book Concourse Exhibition Court"
        subtitle="Automatic overlap conflict check prevents double-booking active court dates"
      >
        {confirmedBookingTitle ? (
          <SubmissionSuccessPanel
            title="Provisional Court Hold Placed"
            summary={`"${confirmedBookingTitle}" has been reserved on ${selectedSpace?.name ?? 'concourse court'} (${formatDateZA(startDate)} – ${formatDateZA(endDate)}).`}
            secondaryLabel="Book Another Court"
            onSecondary={resetBookingWizard}
            primaryLabel="View Availability Matrix"
            onPrimary={() => {
              setBookingOpen(false);
              resetBookingWizard();
            }}
          />
        ) : (
          <form onSubmit={handleBookingSubmit} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'dates', label: 'Court & Dates' },
                { id: 'exhibitor', label: 'Exhibitor Details' },
                { id: 'confirm', label: 'Quote & Hold' },
              ]}
              currentStep={bookingStep}
              onStepSelect={setBookingStep}
            />

            {(bookingError || liveConflict) && (
              <div className="flex items-start gap-2 rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {bookingError ??
                    `Overlap Conflict Detected: ${liveConflict?.activationTitle} (${liveConflict?.startDate} to ${liveConflict?.endDate}) already occupies this court.`}
                </span>
              </div>
            )}

            {bookingStep === 0 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="ex-space" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Exhibition Court
                  </label>
                  <select
                    id="ex-space"
                    value={spaceId}
                    onChange={(e) => {
                      setSpaceId(e.target.value);
                      setBookingError(null);
                    }}
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  >
                    {propSpaces.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.code} · {sp.name} ({formatZAR(sp.indicativeDailyRateCents)}/day)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ex-start" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Start Date
                    </label>
                    <input
                      id="ex-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setBookingError(null);
                      }}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ex-end" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      End Date
                    </label>
                    <input
                      id="ex-end"
                      type="date"
                      value={endDate}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setBookingError(null);
                      }}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>

                {quoteSummary.validRange && !liveConflict && (
                  <div className="rounded-[12px] border border-emerald-500/35 bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                      Window clear · {quoteSummary.days} {quoteSummary.days === 1 ? 'day' : 'days'}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#14283C] dark:text-[#F7F0E5]">
                      Est. {formatZAR(quoteSummary.subtotalCents)} Excl. VAT ({formatZAR(quoteSummary.totalInclVatCents)} Incl. VAT)
                    </span>
                  </div>
                )}
              </div>
            )}

            {bookingStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="ex-title" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Activation Title
                  </label>
                  <input
                    id="ex-title"
                    type="text"
                    required
                    value={activationTitle}
                    onChange={(e) => setActivationTitle(e.target.value)}
                    placeholder="e.g. Alberton Summer Acoustic Pop-Up"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ex-comp" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Exhibitor Company (Demo)
                    </label>
                    <input
                      id="ex-comp"
                      type="text"
                      required
                      value={applicantCompany}
                      onChange={(e) => setApplicantCompany(e.target.value)}
                      placeholder="e.g. South Rand EV Demo"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ex-contact" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Contact Name
                    </label>
                    <input
                      id="ex-contact"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Sipho Ndlovu"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ex-notes" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Setup &amp; Power Requirements
                  </label>
                  <textarea
                    id="ex-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specify bump-in window, cable ramp requirements, and floor protection..."
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>
              </div>
            )}

            {bookingStep === 2 && (
              <SubmissionReviewCard
                heading="Court Provisional Hold & Quote Summary"
                rows={[
                  { label: 'Court', value: `${selectedSpace?.code ?? ''} · ${selectedSpace?.name ?? ''}` },
                  { label: 'Dates', value: `${formatDateZA(startDate)} – ${formatDateZA(endDate)} (${quoteSummary.days} days)` },
                  { label: 'Activation', value: activationTitle },
                  { label: 'Exhibitor', value: `${applicantCompany} (${contactName})` },
                  { label: 'Subtotal (Excl. VAT)', value: formatZAR(quoteSummary.subtotalCents) },
                  { label: 'Estimated Total (Incl. 15% VAT)', value: formatZAR(quoteSummary.totalInclVatCents) },
                ]}
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {bookingStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setBookingStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setBookingOpen(false);
                    resetBookingWizard();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {bookingStep < 2 ? (
                <PrimaryButton type="button" onClick={handleBookingNext} disabled={Boolean(liveConflict)}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Place Provisional Hold</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
