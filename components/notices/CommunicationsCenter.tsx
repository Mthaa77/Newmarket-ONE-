'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Megaphone,
  Plus,
  Send,
} from 'lucide-react';
import { can, formatDateTimeZA, formatDateZA } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { Announcement, AudienceType, RetailCategory } from '@/lib/types';
import { FeatureHero } from '@/components/ui/FeatureHero';
import {
  DemoBannerNote,
  Drawer,
  EmptyState,
  Modal,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
  StatusLabel,
  SurfaceCard,
} from '@/components/ui/primitives';
import {
  SubmissionReviewCard,
  SubmissionStepBar,
  SubmissionSuccessPanel,
} from '@/components/ui/SubmissionPrimitives';

const CATEGORIES: RetailCategory[] = [
  'Grocery & Anchor',
  'Fashion & Apparel',
  'Dining & Coffee',
  'Health & Beauty',
  'Electronics & Tech',
  'Home & Lifestyle',
  'Banking & Services',
  'Specialty & Kiosk',
];

export function CommunicationsCenter() {
  const {
    state,
    activeUser,
    activeProperty,
    publishAnnouncement,
    acknowledgeAnnouncement,
  } = useAppStore();

  const canPublish = can(activeUser, 'publish:notice');
  const isStoreMgr = activeUser.role === 'store_manager';

  const propNotices = useMemo(() => {
    return state.announcements.filter((a) => {
      if (a.propertyId !== activeProperty.id) return false;
      if (isStoreMgr) {
        if (a.status !== 'published') return false;
        return a.receipts.some((r) => r.occupancyId === activeUser.occupancyId);
      }
      return true;
    });
  }, [state.announcements, activeProperty.id, isStoreMgr, activeUser.occupancyId]);

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [receiptsNoticeId, setReceiptsNoticeId] = useState<string | null>(null);

  // Composer state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Operations');
  const [audienceType, setAudienceType] = useState<AudienceType>('all_tenants');
  const [selectedCategory, setSelectedCategory] = useState<RetailCategory>('Dining & Coffee');
  const [body, setBody] = useState('');
  const [requiresAck, setRequiresAck] = useState(true);
  const [ackDeadline, setAckDeadline] = useState('2026-12-03');
  const [composeStep, setComposeStep] = useState(0);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [publishedOutcome, setPublishedOutcome] = useState<{
    title: string;
    asDraft: boolean;
    targetCount: number;
  } | null>(null);

  const targetStoresCount = useMemo(() => {
    const activeOccs = state.occupancies.filter(
      (o) => o.propertyId === activeProperty.id && o.tradingStatus === 'active'
    );
    if (audienceType === 'all_tenants') return activeOccs.length;
    const retMap = new Map(state.retailers.map((r) => [r.id, r]));
    return activeOccs.filter((o) => retMap.get(o.retailerId)?.category === selectedCategory).length;
  }, [state.occupancies, state.retailers, activeProperty.id, audienceType, selectedCategory]);

  const publishedNoticesCount = useMemo(
    () => propNotices.filter((n) => n.status === 'published').length,
    [propNotices]
  );

  const filteredNotices = useMemo(() => {
    return propNotices.filter((n) => (categoryFilter === 'all' ? true : n.category === categoryFilter));
  }, [propNotices, categoryFilter]);

  const receiptsNotice = useMemo(
    () => propNotices.find((n) => n.id === receiptsNoticeId) ?? null,
    [propNotices, receiptsNoticeId]
  );

  const resetComposer = () => {
    setComposeStep(0);
    setComposeError(null);
    setPublishedOutcome(null);
    setTitle('');
    setBody('');
  };

  const handleComposeNext = () => {
    if (composeStep === 0) {
      if (title.trim().length < 4) {
        setComposeError('Provide a concise notice subject headline (at least 4 characters).');
        return;
      }
      setComposeError(null);
      setComposeStep(1);
      return;
    }
    if (composeStep === 1) {
      if (body.trim().length < 10) {
        setComposeError('Enter operational instructions in the notice body (at least 10 characters).');
        return;
      }
      setComposeError(null);
      setComposeStep(2);
    }
  };

  const handleComposeSubmit = (asDraft: boolean) => {
    if (!title.trim() || !body.trim()) {
      setComposeError('Subject headline and notice body are required.');
      return;
    }
    publishAnnouncement({
      title,
      body,
      category,
      audienceType,
      selectedCategory: audienceType === 'category' ? selectedCategory : undefined,
      requiresAcknowledgement: requiresAck,
      ackDeadline: requiresAck ? ackDeadline : undefined,
      asDraft,
    });
    setPublishedOutcome({
      title: title.trim(),
      asDraft,
      targetCount: targetStoresCount,
    });
    setComposeError(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Tenant Notices & Read Receipts`}
        title="Communications Centre"
        description="Draft operational circulars, target retail categories with live store counts, preview store manager views, and verify acknowledgement receipts."
        illustration="notices"
        onboardingTrack="operations_bookings"
        highlights={[
          { label: 'Published Notices', numericValue: publishedNoticesCount },
          { label: 'Scoped Circulars', numericValue: propNotices.length },
        ]}
        actions={
          canPublish ? (
            <PrimaryButton
              type="button"
              onClick={() => {
                resetComposer();
                setComposeOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Compose Notice</span>
            </PrimaryButton>
          ) : undefined
        }
      />

      <DemoBannerNote text="Simulated tenant communications — publishing a notice generates in-app store receipts locally without dispatching real email or SMS notifications." />

      <SurfaceCard className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto max-w-full">
          <SegmentedControl<string>
            ariaLabel="Filter notices by category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'all', label: 'All Notices' },
              { value: 'Operations', label: 'Operations' },
              { value: 'Trading Hours', label: 'Trading Hours' },
              { value: 'Marketing', label: 'Marketing' },
              { value: 'Facilities Shutdown', label: 'Shutdown' },
              { value: 'Compliance', label: 'Compliance' },
            ]}
          />
        </div>
        <span className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] tabular-nums">
          {filteredNotices.length} {filteredNotices.length === 1 ? 'notice' : 'notices'}
        </span>
      </SurfaceCard>

      {filteredNotices.length === 0 ? (
        <EmptyState
          title="No announcements match this filter"
          description="Select All Notices or compose a new operational update."
          icon={Megaphone}
        />
      ) : (
        <div className="space-y-4">
          {filteredNotices.map((notice) => {
            const totalReceipts = notice.receipts.length;
            const ackedCount = notice.receipts.filter((r) => Boolean(r.acknowledgedAt)).length;
            const readCount = notice.receipts.filter((r) => Boolean(r.readAt)).length;
            const myReceipt = isStoreMgr
              ? notice.receipts.find((r) => r.occupancyId === activeUser.occupancyId)
              : undefined;

            return (
              <SurfaceCard key={notice.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C6730] dark:text-[#D2B17C] font-medium">
                      <span>{notice.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.audienceFilterLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {notice.publishedAt ? `Published ${formatDateTimeZA(notice.publishedAt)}` : 'Draft'}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
                      {notice.title}
                    </h2>
                  </div>

                  <StatusLabel
                    tone={notice.status === 'published' ? 'emerald' : 'slate'}
                    label={notice.status === 'published' ? 'Published' : 'Draft'}
                  />
                </div>

                <p className="text-sm text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                  {notice.body}
                </p>

                <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                    <span>Author: {notice.authorName}</span>
                    {!isStoreMgr && notice.status === 'published' && (
                      <>
                        <span>Read: {readCount}/{totalReceipts}</span>
                        <span className="font-medium text-[#14283C] dark:text-[#F7F0E5]">
                          Acknowledged: {ackedCount}/{totalReceipts}
                        </span>
                      </>
                    )}
                    {notice.ackDeadline && (
                      <span>Acknowledge by {formatDateZA(notice.ackDeadline)}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isStoreMgr && myReceipt && (
                      myReceipt.acknowledgedAt ? (
                        <StatusLabel
                          tone="emerald"
                          label={`Acknowledged ${formatDateZA(myReceipt.acknowledgedAt)}`}
                        />
                      ) : (
                        <PrimaryButton
                          type="button"
                          onClick={() => acknowledgeAnnouncement(notice.id, myReceipt.occupancyId)}
                          className="text-xs px-3.5 py-2"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Acknowledge Receipt</span>
                        </PrimaryButton>
                      )
                    )}
                    {!isStoreMgr && (
                      <SecondaryButton
                        type="button"
                        onClick={() => setReceiptsNoticeId(notice.id)}
                        className="text-xs px-3.5 py-1.5 min-h-[34px]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Read Receipts</span>
                      </SecondaryButton>
                    )}
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Compose Notice 3-Step Modal */}
      <Modal
        open={composeOpen}
        onClose={() => {
          setComposeOpen(false);
          resetComposer();
        }}
        title="Compose Centre Notice"
        subtitle="Create, preview, and simulate tenant notice delivery"
        maxWidth="max-w-2xl"
      >
        {publishedOutcome ? (
          <SubmissionSuccessPanel
            title={publishedOutcome.asDraft ? 'Draft Notice Saved' : 'Notice Published (Simulated)'}
            summary={
              publishedOutcome.asDraft
                ? `"${publishedOutcome.title}" has been saved in drafts for further editing.`
                : `"${publishedOutcome.title}" delivered to ${publishedOutcome.targetCount} active store inboxes with acknowledgement tracking.`
            }
            secondaryLabel="Compose Another Notice"
            onSecondary={resetComposer}
            primaryLabel="Return to Notices"
            onPrimary={() => {
              setComposeOpen(false);
              resetComposer();
            }}
          />
        ) : (
          <div className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'audience', label: 'Audience & Subject' },
                { id: 'message', label: 'Notice & Deadline' },
                { id: 'preview', label: 'Preview & Publish' },
              ]}
              currentStep={composeStep}
              onStepSelect={setComposeStep}
            />

            {composeError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {composeError}
              </div>
            )}

            {composeStep === 0 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="notice-title" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Subject Headline
                  </label>
                  <input
                    id="notice-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Extended Black Friday Loading Bay Schedule"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="notice-cat" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Notice Category
                    </label>
                    <select
                      id="notice-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Announcement['category'])}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="Operations">Operations</option>
                      <option value="Trading Hours">Trading Hours</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Facilities Shutdown">Facilities Shutdown</option>
                      <option value="Compliance">Compliance</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="notice-aud" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Target Audience
                    </label>
                    <select
                      id="notice-aud"
                      value={audienceType}
                      onChange={(e) => setAudienceType(e.target.value as AudienceType)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="all_tenants">All Active Tenants</option>
                      <option value="category">Filter by Retail Category</option>
                    </select>
                  </div>
                </div>

                {audienceType === 'category' && (
                  <div>
                    <label htmlFor="notice-subcat" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Retail Category
                    </label>
                    <select
                      id="notice-subcat"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as RetailCategory)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="rounded-[12px] border border-[#D2B17C]/40 bg-[#D2B17C]/10 px-3.5 py-2.5 text-xs text-[#14283C] dark:text-[#F7F0E5] tabular-nums">
                  Simulated recipient reach: <strong>{targetStoresCount} active store managers</strong> in {activeProperty.name}.
                </div>
              </div>
            )}

            {composeStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="notice-body" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Notice Body
                  </label>
                  <textarea
                    id="notice-body"
                    rows={5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Provide clear operational dates, access gates, and contact escalation instructions..."
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-[#14283C] dark:text-[#F7F0E5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiresAck}
                      onChange={(e) => setRequiresAck(e.target.checked)}
                    />
                    <span>Require store manager acknowledgement</span>
                  </label>
                  {requiresAck && (
                    <input
                      type="date"
                      aria-label="Acknowledgement deadline"
                      value={ackDeadline}
                      onChange={(e) => setAckDeadline(e.target.value)}
                      className="rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-1.5 text-xs text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  )}
                </div>
              </div>
            )}

            {composeStep === 2 && (
              <div className="space-y-3">
                <div className="rounded-[16px] border border-[#AD8551]/40 bg-[#FBF8F3] dark:bg-[#162436] p-5 space-y-2.5">
                  <div className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                    {category} · Store Manager View ({targetStoresCount} recipients)
                  </div>
                  <h3 className="text-lg font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    {title || 'Untitled Notice'}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#9FB0C4] whitespace-pre-wrap">
                    {body}
                  </p>
                  {requiresAck && (
                    <div className="text-xs text-[#8C6730] dark:text-[#D2B17C]">
                      Store manager acknowledgement requested by {formatDateZA(ackDeadline)}.
                    </div>
                  )}
                </div>

                <SubmissionReviewCard
                  heading="Distribution Metadata"
                  rows={[
                    {
                      label: 'Audience Filter',
                      value:
                        audienceType === 'all_tenants'
                          ? `All Active Tenants (${targetStoresCount})`
                          : `${selectedCategory} (${targetStoresCount})`,
                    },
                    {
                      label: 'Read Receipt Rule',
                      value: requiresAck ? `Mandatory by ${formatDateZA(ackDeadline)}` : 'Informational only',
                    },
                  ]}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {composeStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setComposeStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setComposeOpen(false);
                    resetComposer();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              <div className="flex items-center gap-2">
                {composeStep === 2 ? (
                  <>
                    <SecondaryButton type="button" onClick={() => handleComposeSubmit(true)}>
                      Save Draft
                    </SecondaryButton>
                    <PrimaryButton type="button" onClick={() => handleComposeSubmit(false)}>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Publish Notice (Simulated)</span>
                    </PrimaryButton>
                  </>
                ) : (
                  <PrimaryButton type="button" onClick={handleComposeNext}>
                    Continue
                  </PrimaryButton>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Read Receipts Drawer */}
      <Drawer
        open={Boolean(receiptsNotice)}
        onClose={() => setReceiptsNoticeId(null)}
        title={receiptsNotice ? receiptsNotice.title : 'Read Receipts'}
        subtitle={receiptsNotice ? receiptsNotice.audienceFilterLabel : undefined}
      >
        {receiptsNotice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                <div className="text-[#475569] dark:text-[#9FB0C4]">Read Receipts</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                  {receiptsNotice.receipts.filter((r) => r.readAt).length} / {receiptsNotice.receipts.length}
                </div>
              </div>
              <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                <div className="text-[#475569] dark:text-[#9FB0C4]">Acknowledged</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {receiptsNotice.receipts.filter((r) => r.acknowledgedAt).length} / {receiptsNotice.receipts.length}
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#DCE4EC] dark:divide-[#24364C] rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C]">
              {receiptsNotice.receipts.map((r) => (
                <div key={r.occupancyId} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1.5">{r.unitCode}</span>
                    <span className="font-medium text-[#14283C] dark:text-[#F7F0E5]">{r.retailerName}</span>
                  </div>
                  {r.acknowledgedAt ? (
                    <StatusLabel tone="emerald" label={`Ack ${formatDateZA(r.acknowledgedAt)}`} />
                  ) : r.readAt ? (
                    <StatusLabel tone="blue" label="Read" />
                  ) : (
                    <StatusLabel tone="amber" label="Pending" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
