'use client';

import React, { useMemo, useState } from 'react';
import {
  Eye,
  FileText,
  FolderOpen,
  Plus,
  Search,
} from 'lucide-react';
import { can, formatDateTimeZA } from '@/lib/domain';
import { useAppStore } from '@/lib/store';
import type { DocumentItem } from '@/lib/types';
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

const DOC_CATEGORIES: DocumentItem['category'][] = [
  'Operations Manuals',
  'Tenant Policies',
  'Compliance Templates',
  'Campaign Kits',
  'Lease References',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentsLibrary() {
  const { state, activeUser, activeProperty, addDemoDocument } = useAppStore();

  const canUpload = can(activeUser, 'upload:document');

  const scopedDocs = useMemo(() => {
    const isStoreOrContractor =
      activeUser.role === 'store_manager' || activeUser.role === 'contractor';
    const isFinanceOrLeasing =
      activeUser.role === 'centre_manager' ||
      activeUser.role === 'finance_reviewer' ||
      activeUser.role === 'leasing_officer' ||
      activeUser.role === 'executive';

    return state.documents.filter((d) => {
      if (d.propertyId !== activeProperty.id) return false;
      if (d.visibility === 'all_tenants') return true;
      if (isStoreOrContractor) return false;
      if (d.visibility === 'finance_leasing') return isFinanceOrLeasing;
      return true;
    });
  }, [state.documents, activeProperty.id, activeUser.role]);

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  // Upload form
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<DocumentItem['category']>('Tenant Policies');
  const [docVisibility, setDocVisibility] = useState<DocumentItem['visibility']>('all_tenants');
  const [docAttachment, setDocAttachment] = useState<LocalAttachmentPayload | null>(null);
  const [uploadStep, setUploadStep] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedDocTitle, setUploadedDocTitle] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedDocs.filter((d) => {
      if (catFilter !== 'all' && d.category !== catFilter) return false;
      if (q) {
        return (
          d.title.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedDocs, catFilter, query]);

  const docActivities = useMemo(
    () =>
      state.activities
        .filter((a) => a.propertyId === activeProperty.id && a.module === 'documents')
        .slice(0, 6),
    [state.activities, activeProperty.id]
  );

  const resetUploadModal = () => {
    setUploadStep(0);
    setUploadError(null);
    setUploadedDocTitle(null);
    setDocTitle('');
    setDocAttachment(null);
  };

  const handleUploadNext = () => {
    if (uploadStep === 0) {
      if (!docAttachment) {
        setUploadError('Attach a local file or select the sample preset to continue.');
        return;
      }
      if (!docTitle.trim()) {
        setDocTitle(docAttachment.fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' '));
      }
      setUploadError(null);
      setUploadStep(1);
      return;
    }
    if (uploadStep === 1) {
      if (docTitle.trim().length < 3) {
        setUploadError('Provide a document title (at least 3 characters).');
        return;
      }
      setUploadError(null);
      setUploadStep(2);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docAttachment) {
      setUploadError('File attachment and title are required.');
      return;
    }
    addDemoDocument({
      title: docTitle,
      category: docCategory,
      fileName: docAttachment.fileName,
      mimeType: docAttachment.mimeType,
      sizeBytes: docAttachment.sizeBytes,
      visibility: docVisibility,
      previewDataUrl: docAttachment.previewDataUrl,
    });
    setUploadedDocTitle(docTitle.trim());
    setUploadError(null);
  };

  return (
    <div className="space-y-6">
      <FeatureHero
        kicker={`${activeProperty.name} · Scoped Document Vault`}
        title="Documents & Policy Library"
        description="Stage local files with drag-and-drop preview, tag role-based visibility scopes, and inspect centre operations manuals and fit-out guides."
        illustration="documents"
        onboardingTrack="upload_sandbox"
        highlights={[
          { label: 'Scoped Files', numericValue: scopedDocs.length },
          { label: 'Clean Scan Pass', numericValue: scopedDocs.filter((d) => d.scanStatus === 'clean').length },
        ]}
        actions={
          canUpload ? (
            <PrimaryButton
              type="button"
              onClick={() => {
                resetUploadModal();
                setUploadOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Demo Document</span>
            </PrimaryButton>
          ) : undefined
        }
      />

      <DemoBannerNote text="Local preview only — do not upload confidential personal or real commercial documents. Files remain strictly inside local browser demo memory (no external S3 upload)." />

      {/* Search & Category Filter */}
      <SurfaceCard className="p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search manuals, templates, campaign kits..."
            aria-label="Search documents"
            className="w-full rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] pl-9 pr-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
          />
        </div>
        <select
          aria-label="Filter by document category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-[11px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
        >
          <option value="all">All Categories</option>
          {DOC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </SurfaceCard>

      {filteredDocs.length === 0 ? (
        <EmptyState
          title="No documents match your scope or filter"
          description="Clear filters or upload a local demo preview."
          icon={FolderOpen}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <SurfaceCard key={doc.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#8C6730] dark:text-[#D2B17C]">
                    {doc.category}
                  </span>
                  <StatusLabel
                    tone={doc.scanStatus === 'clean' ? 'emerald' : 'amber'}
                    label={doc.scanStatus === 'clean' ? 'Scan Clean' : 'Pending'}
                  />
                </div>
                <h2 className="text-base font-semibold text-[#14283C] dark:text-[#F7F0E5]">
                  {doc.title}
                </h2>
                <div className="flex items-center gap-1.5 text-xs font-mono text-[#475569] dark:text-[#9FB0C4] truncate">
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{doc.fileName}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#9FB0C4]">
                <span className="tabular-nums">
                  {formatBytes(doc.sizeBytes)} · {doc.visibility.replace(/_/g, ' ')}
                </span>
                <SecondaryButton
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="text-xs px-3 py-1.5 min-h-[34px]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect</span>
                </SecondaryButton>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      {docActivities.length > 0 && (
        <SurfaceCard className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#14283C] dark:text-[#F7F0E5]">
            Recent Document Activity
          </h2>
          <div className="space-y-2 text-xs">
            {docActivities.map((act) => (
              <div
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b last:border-b-0 border-[#DCE4EC] dark:border-[#24364C]"
              >
                <span className="text-[#14283C] dark:text-[#F7F0E5]">{act.summary}</span>
                <span className="font-mono text-[#64748B] dark:text-[#7E92AA]">
                  {formatDateTimeZA(act.occurredAt)}
                </span>
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}

      {/* Upload Local Preview 3-Step Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          resetUploadModal();
        }}
        title="Add Local Demo Document"
        subtitle="Creates a simulated file metadata entry and local preview without external storage"
      >
        {uploadedDocTitle ? (
          <SubmissionSuccessPanel
            title="Document Staged in Scoped Vault"
            summary={`"${uploadedDocTitle}" passed local format checks and is visible under ${docVisibility.replace(/_/g, ' ')}.`}
            secondaryLabel="Upload Another File"
            onSecondary={resetUploadModal}
            primaryLabel="Browse Document Vault"
            onPrimary={() => {
              setUploadOpen(false);
              resetUploadModal();
            }}
          />
        ) : (
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <SubmissionStepBar
              steps={[
                { id: 'file', label: 'Stage & Scan File' },
                { id: 'meta', label: 'Metadata & Scope' },
                { id: 'review', label: 'Review & Add' },
              ]}
              currentStep={uploadStep}
              onStepSelect={setUploadStep}
            />

            {uploadError && (
              <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {uploadError}
              </div>
            )}

            {uploadStep === 0 && (
              <InteractiveFileDropzone
                kind="document"
                label="Drop Local File or Use Demo Sample"
                hint="PDF, CSV, XLSX, PNG, JPG, or SVG (max 10 MB, browser memory only)."
                value={docAttachment}
                onChange={(file) => {
                  setDocAttachment(file);
                  setUploadError(null);
                  if (file && !docTitle.trim()) {
                    setDocTitle(file.fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' '));
                  }
                }}
                samplePreset={{
                  buttonLabel: 'Load Sample Fit-Out Guide PDF',
                  payload: {
                    fileName: 'Newmarket_Fitout_Electrical_Spec_2026.pdf',
                    mimeType: 'application/pdf',
                    sizeBytes: 394240,
                    formattedSize: '385 KB',
                  },
                }}
              />
            )}

            {uploadStep === 1 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="doc-title" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                    Document Title
                  </label>
                  <input
                    id="doc-title"
                    type="text"
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g. Store Fit-Out Electrical Spec Guide"
                    className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="doc-cat" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Category
                    </label>
                    <select
                      id="doc-cat"
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value as DocumentItem['category'])}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      {DOC_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="doc-vis" className="block text-xs font-medium text-[#475569] dark:text-[#9FB0C4] mb-1">
                      Visibility Scope
                    </label>
                    <select
                      id="doc-vis"
                      value={docVisibility}
                      onChange={(e) => setDocVisibility(e.target.value as DocumentItem['visibility'])}
                      className="w-full rounded-[10px] border border-[#DCE4EC] dark:border-[#2C4058] bg-[#F5F7FA] dark:bg-[#142234] px-3 py-2 text-sm text-[#14283C] dark:text-[#F7F0E5]"
                    >
                      <option value="all_tenants">All Active Tenants</option>
                      <option value="management_only">Centre Management Only</option>
                      <option value="finance_leasing">Finance &amp; Leasing Only</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {uploadStep === 2 && (
              <SubmissionReviewCard
                heading="Document Vault Filing Summary"
                rows={[
                  { label: 'Title', value: docTitle },
                  { label: 'Category', value: docCategory },
                  { label: 'Visibility Scope', value: docVisibility.replace(/_/g, ' ') },
                  { label: 'File Size', value: docAttachment?.formattedSize ?? '—' },
                ]}
                attachmentName={docAttachment?.fileName}
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {uploadStep > 0 ? (
                <SecondaryButton type="button" onClick={() => setUploadStep((s) => Math.max(0, s - 1))}>
                  Back
                </SecondaryButton>
              ) : (
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setUploadOpen(false);
                    resetUploadModal();
                  }}
                >
                  Cancel
                </SecondaryButton>
              )}

              {uploadStep < 2 ? (
                <PrimaryButton type="button" onClick={handleUploadNext}>
                  Continue
                </PrimaryButton>
              ) : (
                <PrimaryButton type="submit">Add to Demo Library</PrimaryButton>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Metadata / Local Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? 'Document Preview'}
        subtitle={previewDoc ? `${previewDoc.category} · ${previewDoc.fileName}` : undefined}
      >
        {previewDoc && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                <div className="text-[#475569] dark:text-[#9FB0C4]">Uploaded By</div>
                <div className="font-medium text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                  {previewDoc.uploadedBy}
                </div>
              </div>
              <div className="rounded-[12px] bg-[#F5F7FA] dark:bg-[#162436] p-3">
                <div className="text-[#475569] dark:text-[#9FB0C4]">File Size &amp; Scan</div>
                <div className="font-medium text-[#14283C] dark:text-[#F7F0E5] mt-0.5">
                  {formatBytes(previewDoc.sizeBytes)} · {previewDoc.scanStatus}
                </div>
              </div>
            </div>

            {previewDoc.previewDataUrl ? (
              <img
                src={previewDoc.previewDataUrl}
                alt={previewDoc.title}
                className="w-full max-h-72 object-contain rounded-[14px] border border-[#DCE4EC] dark:border-[#24364C]"
              />
            ) : (
              <div className="rounded-[14px] border border-dashed border-[#DCE4EC] dark:border-[#2C4058] p-6 text-center text-[#475569] dark:text-[#9FB0C4]">
                Simulated document placeholder ({previewDoc.mimeType}). In production on AWS Cape Town (af-south-1), short-lived signed S3 URLs stream clean PDFs directly after malware scanning.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
