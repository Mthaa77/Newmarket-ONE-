'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Compass, X } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { PrimaryButton, SecondaryButton } from '@/components/ui/primitives';

const TOUR_STEPS = [
  {
    title: '01. Management Command Centre',
    roleId: 'user-centre-mgr',
    route: '/',
    body: 'Start as General Manager Farhaana Malahlela. All occupancy (by unit count and m²), maintenance counts, and reporting completion percentages are derived live from the 66-unit Mall at Newmarket registry.',
  },
  {
    title: '02. Interactive Mall Map & 3D Twin',
    roleId: 'user-centre-mgr',
    route: '/map',
    body: 'Inspect the 66-unit conceptual floor plan across Occupancy, Maintenance, Leasing, and Campaign layers, or switch to the 3D Architectural Twin concept view.',
  },
  {
    title: '03. Store Manager Mobile Portal',
    roleId: 'user-store-mgr',
    route: '/',
    body: 'Switch to Naledi Khumalo (Mugg & Bean, NM-035 · Shop 36). Store managers only see their own tickets, notices, campaign offers, and November 2026 turnover submission.',
  },
  {
    title: '04. Facilities & Contractor Verification',
    roleId: 'user-facilities',
    route: '/maintenance',
    body: 'As Facilities Lead, triage tickets, assign contractors, and verify repairs completed by Highveld Mechanical. Contractors cannot close their own jobs.',
  },
  {
    title: '05. Marketing Studio & Approval Queue',
    roleId: 'user-marketing',
    route: '/campaigns',
    body: 'Review retailer promotional submissions for Festive Golden Summer 2026, request revisions, or approve and simulate publication.',
  },
  {
    title: '06. Confidential Turnover & Finance Review',
    roleId: 'user-finance',
    route: '/reporting',
    body: 'As Finance Reviewer, inspect November 2026 ZAR returns, distinguish Missing from R 0, approve revisions, and export formula-safe CSVs.',
  },
];

export function GuidedTour() {
  const { state, setGuidedStep, switchRole } = useAppStore();
  const router = useRouter();
  const stepIndex = state.guidedStep;

  if (stepIndex === null || stepIndex < 0 || stepIndex >= TOUR_STEPS.length) {
    return null;
  }

  const current = TOUR_STEPS[stepIndex];

  const handleGo = (idx: number) => {
    const next = TOUR_STEPS[idx];
    if (!next) {
      setGuidedStep(null);
      return;
    }
    switchRole(next.roleId);
    router.push(next.route);
    setGuidedStep(idx);
  };

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-[min(390px,calc(100vw-2rem))] rounded-[20px] border border-[#AD8551]/45 dark:border-[#D2B17C]/45 bg-white dark:bg-[#121E2D] shadow-2xl p-5"
      role="region"
      aria-label="Leadership showcase walkthrough"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>Leadership Showcase · Step {stepIndex + 1} of {TOUR_STEPS.length}</span>
        </div>
        <button
          type="button"
          onClick={() => setGuidedStep(null)}
          aria-label="Close guided tour"
          className="rounded-md p-1 text-[#475569] dark:text-[#9FB0C4] hover:bg-[#EDF2F7] dark:hover:bg-[#1D2E42] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <h3 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-2">
        {current.title}
      </h3>
      <p className="text-xs leading-relaxed text-[#475569] dark:text-[#9FB0C4] mt-1.5">
        {current.body}
      </p>
      <div className="flex items-center justify-between gap-2 mt-4">
        <SecondaryButton
          type="button"
          onClick={() => setGuidedStep(null)}
          className="px-3 py-1.5 text-xs min-h-[34px]"
        >
          Exit Tour
        </SecondaryButton>
        <div className="flex items-center gap-2">
          {stepIndex > 0 && (
            <SecondaryButton
              type="button"
              onClick={() => handleGo(stepIndex - 1)}
              className="px-3 py-1.5 text-xs min-h-[34px]"
            >
              Back
            </SecondaryButton>
          )}
          <PrimaryButton
            type="button"
            onClick={() =>
              stepIndex + 1 < TOUR_STEPS.length ? handleGo(stepIndex + 1) : setGuidedStep(null)
            }
            className="px-3.5 py-1.5 text-xs min-h-[34px]"
          >
            <span>{stepIndex + 1 < TOUR_STEPS.length ? 'Next Step' : 'Finish Tour'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
