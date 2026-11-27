'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  List,
  Plus,
  Send,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import { can, formatDateTimeZA, formatDateZA } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { CampaignStatus } from '@/lib/types';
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

const CAMPAIGN_STATUS_META: Record<CampaignStatus, { label: string; tone: SemanticTone }> = {
  draft: { label: 'Draft', tone: 'slate' },
  open: { label: 'Open for Submissions', tone: 'amber' },
  review: { label: 'In Review', tone: 'gold' },
  ready: { label: 'Ready to Publish', tone: 'blue' },
  published: { label: 'Published (Simulated)', tone: 'emerald' },
  completed: { label: 'Completed', tone: 'slate' },
};

const AVAILABLE_CHANNELS = [
  'Digital Totems',
  'Mall App',
  'Website Offers',
  'Atrium Banners',
  'Social Demo Kit',
];

const ARTWORK_SWATCHES = [
  { label: 'Champagne Gold', hex: '#D2B17C' },
  { label: 'Emerald Grove', hex: '#2E8B6E' },
  { label: 'Terracotta Ember', hex: '#C05621' },
  { label: 'Sapphire Dusk', hex: '#2563EB' },
];

export function MarketingStudio() {
  const {
    state,
    activeUser,
    activeProperty,
    createCampaign,
    respondCampaignInvite,
    submitCampaignOffer,
    reviewCampaignSubmission,
    publishCampaign,
  } = useAppStore();

  const propCampaigns = useMemo(
    () => state.campaigns.filter((c) => c.propertyId === activeProperty.id),
    [state.campaigns, activeProperty.id]
  );

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(propCampaigns[0]?.id ?? '');
  const [createOpen, setCreateOpen] = useState(false);

  // Create campaign form
  const activeOccs = useMemo(() => {
    const retMap = new Map(state.retailers.map((r) => [r.id, r]));
    const unitMap = new Map(state.units.map((u) => [u.id, u]));
    return state.occupancies
      .filter((o) => o.propertyId === activeProperty.id && o.tradingStatus === 'active')
      .map((o) => ({
        occ: o,
        retailerName: retMap.get(o.retailerId)?.displayName ?? 'Store',
        unitCode: unitMap.get(o.unitId)?.unitCode ?? 'UNIT',
      }))
      .sort((a, b) => a.unitCode.localeCompare(b.unitCode));
  }, [state.occupancies, state.retailers, state.units, activeProperty.id]);

  const [newName, setNewName] = useState('');
  const [newSeason, setNewSeason] = useState('Summer 2026/27');
  const [newBrief, setNewBrief] = useState('');
  const [newStart, setNewStart] = useState('2026-12-05');
  const [newEnd, setNewEnd] = useState('2026-12-31');
  const [newDeadline, setNewDeadline] = useState('2026-12-01');
  const [newChannels, setNewChannels] = useState<string[]>(['Digital Totems', 'Website Offers']);
  const [invitedIds, setInvitedIds] = useState<string[]>(() => activeOccs.slice(0, 10).map((x) => x.occ.id));
  const [campaignWizardStep, setCampaignWizardStep] = useState(0);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [launchedCampaignName, setLaunchedCampaignName] = useState<string | null>(null);

  // Store Manager Offer Form
  const [offerHeadline, setOfferHeadline] = useState('');
  const [offerDetails, setOfferDetails] = useState('');
  const [offerArtworkLabel, setOfferArtworkLabel] = useState('Festive_Promotional_Card_v1.png');
  const [offerArtworkFile, setOfferArtworkFile] = useState<LocalAttachmentPayload | null>(null);
  const [offerColor, setOfferColor] = useState('#D2B17C');
  const [offerChannels, setOfferChannels] = useState<string[]>(['Digital Totems', 'Website Offers']);
  const [offerSubmittedHeadline, setOfferSubmittedHeadline] = useState<string | null>(null);

  // Reviewer Notes keyed by submission id
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const selectedCampaign = useMemo(
    () => propCampaigns.find((c) => c.id === selectedCampaignId) ?? propCampaigns[0] ?? null,
    [propCampaigns, selectedCampaignId]
  );

  const canCreate = can(activeUser, 'create:campaign');
  const canReview = can(activeUser, 'review:campaign');
  const isStoreMgr = activeUser.role === 'store_manager';

  const myInvite = useMemo(() => {
    if (!selectedCampaign || !activeUser.occupancyId) return null;
    return selectedCampaign.invitations.find((i) => i.occupancyId === activeUser.occupancyId) ?? null;
  }, [selectedCampaign, activeUser.occupancyId]);

  const totalSubmittedOffers = useMemo(
    () => propCampaigns.reduce((sum, c) => sum + c.submissions.length, 0),
    [propCampaigns]
  );
  const totalApprovedOffers = useMemo(
    () =>
      propCampaigns.reduce(
        (sum, c) => sum + c.submissions.filter((s) => s.reviewStatus === 'approved').length,
        0
      ),
    [propCampaigns]
  );

  const resetCampaignModal = () => {
    setCampaignWizardStep(0);
    setCampaignError(null);
    setLaunchedCampaignName(null);
    setNewName('');
    setNewBrief('');
  };

  const handleCampaignNext = () => {
    if (campaignWizardStep === 0) {
      if (!newName.trim() || !newBrief.trim()) {
        setCampaignError('Enter both a campaign name and retailer brief before continuing.');
        return;
      }
      if (newStart > newEnd) {
        setCampaignError('Campaign end date must be on or after start date.');
        return;
      }
      setCampaignError(null);
      setCampaignWizardStep(1);
      return;
    }
    if (campaignWizardStep === 1) {
      if (newChannels.length === 0) {
        setCampaignError('Select at least one placement channel.');
        return;
      }
      setCampaignError(null);
      setCampaignWizardStep(2);
    }
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newBrief.trim()) {
      setCampaignError('Campaign name and brief are required.');
      setCampaignWizardStep(0);
      return;
    }
    const created = createCampaign({
      name: newName,
      seasonTag: newSeason,
      brief: newBrief,
      startDate: newStart,
      endDate: newEnd,
      submissionDeadline: newDeadline,
      channels: newChannels.length > 0 ? newChannels : ['Website Offers'],
      invitedOccupancyIds: invitedIds.length > 0 ? invitedIds : activeOccs.slice(0, 8).map((x) => x.occ.id),
    });
    setSelectedCampaignId(created.id);
    setLaunchedCampaignName(created.name);
    setCampaignError(null);
  };

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign || !activeUser.occupancyId || !offerHeadline.trim()) return;
    const submittedName = offerHeadline.trim();
    submitCampaignOffer({
      campaignId: selectedCampaign.id,
      occupancyId: activeUser.occupancyId,
      offerHeadline: submittedName,
      offerDetails,
      artworkLabel: offerArtworkFile?.fileName ?? offerArtworkLabel,
      artworkColor: offerColor,
      channels: offerChannels,
    });
    setOfferSubmittedHeadline(submittedName);
    setOfferHeadline('');
    setOfferDetails('');
    setOfferArtworkFile(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Seasonal Retail Campaigns`}
        title="Marketing Studio"
        description="Coordinate seasonal mall campaigns, collect store offers with artwork previews, run creative approvals, and simulate omnichannel centre publishing."
        illustration="campaigns"
        onboardingTrack="store_submissions"
        highlights={[
          { label: 'Active Campaigns', numericValue: propCampaigns.length },
          { label: 'Offers Submitted', numericValue: totalSubmittedOffers },
          { label: 'Approved Creative', numericValue: totalApprovedOffers },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<'list' | 'calendar'>
              ariaLabel="Marketing studio view"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'list', label: 'Studio View', icon: List },
                { value: 'calendar', label: 'Calendar', icon: Calendar },
              ]}
            />
            {canCreate && (
              <PrimaryButton
                type="button"
                onClick={() => {
                  resetCampaignModal();
                  setCreateOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Campaign</span>
              </PrimaryButton>
            )}
          </div>
        }
      />

      <DemoBannerNote text="Simulation Mode — tenant invitations, artwork approvals, and channel publications update local prototype state only. No external emails or social media posts are dispatched." />

      {propCampaigns.length === 0 ? (
        <EmptyState
          title="No seasonal campaigns created"
          description="Launch a seasonal mall campaign to invite retailers and collect promotional creative."
          icon={Sparkles}
        />
      ) : viewMode === 'calendar' ? (
        <SurfaceCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
              Seasonal Campaign Schedule (Nov 2026 – Feb 2027)
            </h2>
            <span className="text-xs text-[#475569] dark:text-[#9FB0C4]">
              Click a campaign bar to inspect offers &amp; approvals
            </span>
          </div>
          <div className="space-y-3">
            {propCampaigns.map((camp) => (
              <button
                key={camp.id}
                type="button"
                onClick={() => {
                  setSelectedCampaignId(camp.id);
                  setViewMode('list');
                }}
                className="w-full text-left rounded-[16px] border border-[#DCE4EC] dark:border-[#24364C] p-4 hover:border-[#D2B17C]/60 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C]">
                      {camp.seasonTag} · {formatDateZA(camp.startDate)} — {formatDateZA(camp.endDate)}
                    </div>
                    <div className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                      {camp.name}
                    </div>
                  </div>
                  <StatusLabel
                    tone={CAMPAIGN_STATUS_META[camp.status].tone}
                    label={CAMPAIGN_STATUS_META[camp.status].label}
                  />
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-[#EDF2F7] dark:bg-[#19283D] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(
                        12,
                        Math.round(
                          (camp.invitations.filter((i) => i.response === 'submitted' || i.response === 'accepted').length /
                            Math.max(1, camp.invitations.length)) *
                            100
                        )
                      )}%`,
                      backgroundColor: camp.accentHex,
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between text-xs text-[#475569] dark:text-[#9FB0C4]">
                  <span>
                    Submission cutoff: {formatDateZA(camp.submissionDeadline)}
                  </span>
                  <span className="tabular-nums">
                    {camp.submissions.length} offers submitted · {camp.invitations.length} stores invited
                  </span>
                </div>
              </button>
            ))}
          </div>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Campaign Selector List */}
          <div className="lg:col-span-4 space-y-3">
            {propCampaigns.map((camp) => {
              const active = selectedCampaign?.id === camp.id;
              const acceptedOrSub = camp.invitations.filter(
                (i) => i.response === 'accepted' || i.response === 'submitted'
              ).length;
              return (
                <SurfaceCard
                  key={camp.id}
                  onClick={() => setSelectedCampaignId(camp.id)}
                  className={`p-4 ${
                    active
                      ? 'border-[#8C6730] dark:border-[#D2B17C] bg-[#FBF8F3] dark:bg-[#17263A]'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#8C6730] dark:text-[#D2B17C]">
                      {camp.seasonTag}
                    </span>
                    <StatusLabel
                      tone={CAMPAIGN_STATUS_META[camp.status].tone}
                      label={CAMPAIGN_STATUS_META[camp.status].label}
                    />
                  </div>
                  <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5] mt-1.5">
                    {camp.name}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#9FB0C4] mt-1 line-clamp-2">
                    {camp.brief}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-center justify-between text-xs text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                    <span>{formatDateZA(camp.startDate)}</span>
                    <span>
                      {acceptedOrSub}/{camp.invitations.length} participating
                    </span>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>

          {/* Active Campaign Detail Studio */}
          {selectedCampaign && (
            <div className="lg:col-span-8 space-y-5">
              {/* Hero Promotional Card */}
              <SurfaceCard className="overflow-hidden">
                <div
                  className="p-6 text-[#F7F0E5] relative"
                  style={{
                    background: `linear-gradient(135deg, #121E2D 0%, #1B2D44 60%, ${selectedCampaign.accentHex}33 100%)`,
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-xs font-medium text-[#D2B17C]">
                        {selectedCampaign.seasonTag} · {formatDateZA(selectedCampaign.startDate)} —{' '}
                        {formatDateZA(selectedCampaign.endDate)}
                      </div>
                      <h2 className="text-2xl font-semibold tracking-tight">{selectedCampaign.name}</h2>
                      <p className="text-xs sm:text-sm text-[#C7D3E3] leading-relaxed">
                        {selectedCampaign.brief}
                      </p>
                    </div>
                    <StatusLabel
                      tone={CAMPAIGN_STATUS_META[selectedCampaign.status].tone}
                      label={CAMPAIGN_STATUS_META[selectedCampaign.status].label}
                    />
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs">
                    <div className="text-[#C7D3E3]">
                      Channels: <span className="text-[#F7F0E5] font-medium">{selectedCampaign.channels.join(' · ')}</span>
                    </div>
                    {canReview && selectedCampaign.status !== 'published' && (
                      <PrimaryButton
                        type="button"
                        onClick={() => publishCampaign(selectedCampaign.id)}
                        className="bg-[#D2B17C] text-[#0B1523] hover:bg-[#DFC394] text-xs px-3.5 py-2"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Simulate Campaign Publish</span>
                      </PrimaryButton>
                    )}
                  </div>
                </div>
              </SurfaceCard>

              {/* Store Manager Invitation & Offer Submission Card */}
              {isStoreMgr && (
                <SurfaceCard className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                        Your Store Participation ({activeUser.name})
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#9FB0C4]">
                        {myInvite
                          ? `Current invitation status: ${myInvite.response.toUpperCase()} · Cutoff ${formatDateZA(selectedCampaign.submissionDeadline)}`
                          : 'Your store is not included in this campaign invite list.'}
                      </p>
                    </div>
                    {myInvite && myInvite.response === 'invited' && (
                      <div className="flex items-center gap-2">
                        <SecondaryButton
                          type="button"
                          onClick={() =>
                            respondCampaignInvite(selectedCampaign.id, myInvite.occupancyId, 'declined')
                          }
                          className="text-xs py-1.5"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </SecondaryButton>
                        <PrimaryButton
                          type="button"
                          onClick={() =>
                            respondCampaignInvite(selectedCampaign.id, myInvite.occupancyId, 'accepted')
                          }
                          className="text-xs py-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Accept Invite</span>
                        </PrimaryButton>
                      </div>
                    )}
                  </div>

                  {myInvite && myInvite.response !== 'declined' && (
                    offerSubmittedHeadline ? (
                      <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C]">
                        <SubmissionSuccessPanel
                          title="Promotional Offer Submitted for Review"
                          summary={`"${offerSubmittedHeadline}" is now in the Marketing Studio approval queue for ${selectedCampaign.name}.`}
                          primaryLabel="Submit Another Revision"
                          onPrimary={() => setOfferSubmittedHeadline(null)}
                        />
                      </div>
                    ) : (
                      <form
                        onSubmit={handleOfferSubmit}
                        className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] space-y-3.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="offer-headline" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                              Promotional Offer Headline
                            </label>
                            <input
                              id="offer-headline"
                              type="text"
                              required
                              value={offerHeadline}
                              onChange={(e) => setOfferHeadline(e.target.value)}
                              placeholder="e.g. 20% Off Summer Linen Collection"
                              className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                            />
                          </div>
                          <div>
                            <label htmlFor="offer-artwork" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                              Artwork Reference Filename
                            </label>
                            <input
                              id="offer-artwork"
                              type="text"
                              value={offerArtworkFile?.fileName ?? offerArtworkLabel}
                              onChange={(e) => setOfferArtworkLabel(e.target.value)}
                              className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                            />
                          </div>
                        </div>

                        <InteractiveFileDropzone
                          kind="artwork"
                          label="Creative Artwork Upload (PNG, JPG, WebP, SVG, or PDF)"
                          hint="Stage promotional creative locally before submitting for Mall Marketing sign-off."
                          value={offerArtworkFile}
                          onChange={(file) => {
                            setOfferArtworkFile(file);
                            if (file) setOfferArtworkLabel(file.fileName);
                          }}
                          samplePreset={{
                            buttonLabel: 'Stage Sample Totem Card',
                            payload: {
                              fileName: 'Summer_Totem_Hero_1080x1920.png',
                              mimeType: 'image/png',
                              sizeBytes: 312000,
                              formattedSize: '305 KB',
                            },
                          }}
                        />

                        <div>
                          <label htmlFor="offer-details" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                            Offer Terms &amp; In-Store Redemption Copy
                          </label>
                          <textarea
                            id="offer-details"
                            rows={2}
                            required
                            value={offerDetails}
                            onChange={(e) => setOfferDetails(e.target.value)}
                            placeholder="Valid at Mall at Newmarket store only while demo stock lasts."
                            className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                          />
                        </div>

                        <div>
                          <div className="text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1.5">
                            Target Placement Channels
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {AVAILABLE_CHANNELS.slice(0, 4).map((ch) => {
                              const checked = offerChannels.includes(ch);
                              return (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() =>
                                    setOfferChannels((prev) =>
                                      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                                    )
                                  }
                                  className={`rounded-[9px] border px-2.5 py-1 text-xs cursor-pointer ${
                                    checked
                                      ? 'border-[#8C6730] dark:border-[#D2B17C] bg-[#D2B17C]/15 text-[#14283C] dark:text-[#F7F0E5]'
                                      : 'border-[#DCE4EC] dark:border-[#2C4058] text-[#475569] dark:text-[#9FB0C4]'
                                  }`}
                                >
                                  {ch}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[#475569] dark:text-[#9FB0C4]">Card Theme:</span>
                            {ARTWORK_SWATCHES.map((sw) => (
                              <button
                                key={sw.hex}
                                type="button"
                                aria-label={sw.label}
                                onClick={() => setOfferColor(sw.hex)}
                                className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                                  offerColor === sw.hex ? 'border-white scale-110' : 'border-transparent'
                                }`}
                                style={{ backgroundColor: sw.hex }}
                              />
                            ))}
                          </div>
                          <PrimaryButton type="submit" className="text-xs">
                            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Submit Offer for Approval</span>
                          </PrimaryButton>
                        </div>
                      </form>
                    )
                  )}
                </SurfaceCard>
              )}

              {/* Approval Queue & Artwork Preview Cards */}
              <SurfaceCard className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    Promotional Offer Approval Queue ({selectedCampaign.submissions.length})
                  </h3>
                  <span className="text-xs text-[#475569] dark:text-[#9FB0C4] tabular-nums">
                    {selectedCampaign.submissions.filter((s) => s.reviewStatus === 'approved').length} approved
                  </span>
                </div>

                {selectedCampaign.submissions.length === 0 ? (
                  <EmptyState
                    title="No store offers submitted yet"
                    description="Switch to Store Manager (Lebo Mokoena) or wait for participating stores to submit promotional artwork."
                  />
                ) : (
                  <div className="space-y-4">
                    {selectedCampaign.submissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-[16px] border border-[#DCE4EC] dark:border-[#24364C] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                      >
                        {/* Original Promotional Card Preview */}
                        <div
                          className="md:col-span-5 rounded-[14px] p-4 text-[#F7F0E5] border border-white/10"
                          style={{
                            background: `linear-gradient(145deg, #0E1826 10%, ${sub.artworkColor}40 100%)`,
                          }}
                        >
                          <div className="text-[10px] font-mono uppercase tracking-wider text-[#D2B17C]">
                            {sub.unitCode} · {sub.retailerName}
                          </div>
                          <div className="text-base font-semibold mt-1.5 leading-snug">
                            {sub.offerHeadline}
                          </div>
                          <div className="text-[11px] text-[#C7D3E3] mt-2">
                            Asset: {sub.artworkLabel} (Rev {sub.revision})
                          </div>
                        </div>

                        {/* Review Metadata & Actions */}
                        <div className="md:col-span-7 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusLabel
                              tone={
                                sub.reviewStatus === 'approved'
                                  ? 'emerald'
                                  : sub.reviewStatus === 'changes_requested'
                                  ? 'coral'
                                  : 'amber'
                              }
                              label={sub.reviewStatus.replace('_', ' ').toUpperCase()}
                            />
                            <span className="text-[11px] text-[#64748B] dark:text-[#7E92AA]">
                              Submitted {formatDateTimeZA(sub.submittedAt)}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
                            {sub.offerDetails}
                          </p>
                          <div className="text-[11px] text-[#475569] dark:text-[#9FB0C4]">
                            Channels: {sub.channels.join(' · ')}
                          </div>
                          {sub.reviewerNote && (
                            <div className="rounded-[10px] bg-[#F5F7FA] dark:bg-[#162436] px-3 py-2 text-xs text-[#14283C] dark:text-[#F7F0E5]">
                              Reviewer note: {sub.reviewerNote}
                            </div>
                          )}

                          {canReview && (
                            <div className="pt-2 flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={reviewNotes[sub.id] ?? ''}
                                onChange={(e) =>
                                  setReviewNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                                }
                                placeholder="Optional revision / approval note..."
                                aria-label={`Review note for ${sub.retailerName}`}
                                className="flex-1 rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-1.5 text-xs text-[#14283C] dark:text-[#F7F0E5]"
                              />
                              <div className="flex items-center gap-1.5">
                                <SecondaryButton
                                  type="button"
                                  onClick={() =>
                                    reviewCampaignSubmission(
                                      selectedCampaign.id,
                                      sub.id,
                                      'changes_requested',
                                      reviewNotes[sub.id] || 'Please adjust offer legibility for digital totems.'
                                    )
                                  }
                                  className="text-xs px-3 py-1.5 min-h-[34px]"
                                >
                                  Request Revisions
                                </SecondaryButton>
                                <PrimaryButton
                                  type="button"
                                  onClick={() =>
                                    reviewCampaignSubmission(
                                      selectedCampaign.id,
                                      sub.id,
                                      'approved',
                                      reviewNotes[sub.id] || 'Approved for Mall at Newmarket seasonal kit.'
                                    )
                                  }
                                  className="text-xs px-3 py-1.5 min-h-[34px]"
                                >
                                  Approve
                                </PrimaryButton>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SurfaceCard>

              {/* Store Invitation Participation Tracker */}
              {!isStoreMgr && (
                <SurfaceCard className="p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                    Invited Retailer Participation ({selectedCampaign.invitations.length} stores)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedCampaign.invitations.map((inv) => (
                      <div
                        key={inv.occupancyId}
                        className="flex items-center justify-between gap-2 rounded-[12px] border border-[#DCE4EC] dark:border-[#24364C] px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[#8C6730] dark:text-[#D2B17C] mr-1.5">
                            {inv.unitCode}
                          </span>
                          <span className="font-medium text-[#14283C] dark:text-[#F7F0E5] truncate">
                            {inv.retailerName}
                          </span>
                        </div>
                        <StatusLabel
                          tone={
                            inv.response === 'submitted'
                              ? 'emerald'
                              : inv.response === 'accepted'
                              ? 'blue'
                              : inv.response === 'declined'
                              ? 'coral'
                              : 'amber'
                          }
                          label={inv.response}
                        />
                      </div>
                    ))}
                  </div>
                </SurfaceCard>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create Campaign 3-Step Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          resetCampaignModal();
        }}
        title="Launch Seasonal Campaign"
        subtitle={`Invite ${activeProperty.name} retailers (simulated invitations only)`}
        maxWidth="max-w-2xl"
      >
        {launchedCampaignName ? (
          <SubmissionSuccessPanel
            title="Seasonal Campaign Launched (Simulated)"
            summary={`"${launchedCampaignName}" is now open for retailer submissions across ${newChannels.join(', ')}.`}
            primaryLabel="Open Campaign Studio"
            onPrimary={() => {
              setCreateOpen(false);
              resetCampaignModal();
            }}
          />
        ) : (
          <form onSubmit={handleCreateCampaign} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'brief', label: 'Brief & Schedule' },
                { id: 'audience', label: 'Channels & Invites' },
                { id: 'review', label: 'Review & Launch' },
              ]}
              currentStep={campaignWizardStep}
              onStepSelect={setCampaignWizardStep}
            />

            {campaignError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {campaignError}
              </div>
            )}

            {campaignWizardStep === 0 && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cmp-name" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Campaign Name
                    </label>
                    <input
                      id="cmp-name"
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Back to School & Tech Expo 2027"
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cmp-season" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Season Tag
                    </label>
                    <input
                      id="cmp-season"
                      type="text"
                      value={newSeason}
                      onChange={(e) => setNewSeason(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cmp-brief" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Campaign Brief
                  </label>
                  <textarea
                    id="cmp-brief"
                    rows={3}
                    required
                    value={newBrief}
                    onChange={(e) => setNewBrief(e.target.value)}
                    placeholder="Outline hero promotional mechanics, artwork sizing, and mall concourse placement..."
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="cmp-start" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Start Date
                    </label>
                    <input
                      id="cmp-start"
                      type="date"
                      value={newStart}
                      onChange={(e) => setNewStart(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cmp-end" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      End Date
                    </label>
                    <input
                      id="cmp-end"
                      type="date"
                      value={newEnd}
                      onChange={(e) => setNewEnd(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cmp-cutoff" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Offer Cutoff
                    </label>
                    <input
                      id="cmp-cutoff"
                      type="date"
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    />
                  </div>
                </div>
              </div>
            )}

            {campaignWizardStep === 1 && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1.5">Channels</div>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_CHANNELS.map((ch) => {
                      const checked = newChannels.includes(ch);
                      return (
                        <label
                          key={ch}
                          className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-xs cursor-pointer ${
                            checked
                              ? 'border-[#8C6730] dark:border-[#D2B17C] bg-[#D2B17C]/15 text-[#14283C] dark:text-[#F7F0E5]'
                              : 'border-[#DCE4EC] dark:border-[#2C4058] text-[#475569] dark:text-[#9FB0C4]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewChannels((prev) =>
                                prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                              )
                            }
                            className="sr-only"
                          />
                          <span>{ch}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-[#475569] dark:text-[#9FB0C4]">
                      Invite Stores ({invitedIds.length} selected)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setInvitedIds(
                          invitedIds.length === activeOccs.length ? [] : activeOccs.map((x) => x.occ.id)
                        )
                      }
                      className="text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
                    >
                      {invitedIds.length === activeOccs.length ? 'Clear All' : 'Select All Active Stores'}
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-[12px] border border-[#DCE4EC] dark:border-[#2C4058] p-2.5">
                    {activeOccs.map((item) => {
                      const selected = invitedIds.includes(item.occ.id);
                      return (
                        <label
                          key={item.occ.id}
                          className="flex items-center gap-2 text-xs text-[#14283C] dark:text-[#F7F0E5] cursor-pointer py-0.5"
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              setInvitedIds((prev) =>
                                prev.includes(item.occ.id)
                                  ? prev.filter((id) => id !== item.occ.id)
                                  : [...prev, item.occ.id]
                              )
                            }
                          />
                          <span className="font-mono text-[#8C6730] dark:text-[#D2B17C]">{item.unitCode}</span>
                          <span className="truncate">{item.retailerName}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {campaignWizardStep === 2 && (
              <SubmissionReviewCard
                heading="Campaign Launch Summary"
                rows={[
                  { label: 'Campaign', value: `${newName} (${newSeason})` },
                  { label: 'Active Window', value: `${formatDateZA(newStart)} – ${formatDateZA(newEnd)}` },
                  { label: 'Submission Cutoff', value: formatDateZA(newDeadline) },
                  { label: 'Invited Stores', value: `${invitedIds.length || Math.min(8, activeOccs.length)} tenants` },
                  { label: 'Placement Channels', value: newChannels.join(', ') },
                ]}
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {campaignWizardStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setCampaignWizardStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    resetCampaignModal();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {campaignWizardStep < 2 ? (
                <PrimaryButton type="button" onClick={handleCampaignNext}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Launch Campaign (Simulated)</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
