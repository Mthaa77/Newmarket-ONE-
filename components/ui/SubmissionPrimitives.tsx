'use client';

import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileCheck2,
  FileText,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { validateLocalAttachment, type AttachmentKind } from '@/lib/submission';
import { cn } from '@/lib/utils';
import { PrimaryButton, SecondaryButton } from './primitives';

export interface SubmissionStep {
  id: string;
  label: string;
}

export function SubmissionStepBar({
  steps,
  currentStep,
  onStepSelect,
}: {
  steps: SubmissionStep[];
  currentStep: number;
  onStepSelect?: (index: number) => void;
}) {
  const railId = useId();
  return (
    <nav aria-label="Submission progress" className="mb-4">
      <ol className="grid grid-cols-3 gap-2 rounded-[14px] border border-[#D5E0EC] dark:border-[#24364C] bg-[#F4F7FB]/85 dark:bg-[#0D1725]/85 p-1.5">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStep;
          const isCompleted = idx < currentStep;
          const clickable = Boolean(onStepSelect && idx < currentStep);
          return (
            <li key={step.id} className="relative">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepSelect?.(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'relative z-10 w-full flex items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-2 text-xs font-medium transition-colors',
                  clickable ? 'cursor-pointer' : 'cursor-default',
                  isCurrent
                    ? 'text-[#F7F0E5] dark:text-[#09121E]'
                    : isCompleted
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#64748B] dark:text-[#7E92AA]'
                )}
              >
                {isCurrent && (
                  <motion.span
                    layoutId={railId}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-[10px] bg-gradient-to-b from-[#172C46] to-[#0E1E32] dark:from-[#E4C795] dark:to-[#C6A065] shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'h-4 w-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0',
                    isCurrent
                      ? 'bg-white/20 dark:bg-[#09121E]/15'
                      : isCompleted
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#DCE4EC] dark:bg-[#1D2E44]'
                  )}
                >
                  {isCompleted ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="truncate">{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface LocalAttachmentPayload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  formattedSize: string;
  previewDataUrl?: string;
}

export function InteractiveFileDropzone({
  kind = 'all',
  value,
  onChange,
  samplePreset,
  label = 'Attach Local File or Evidence',
  hint = 'Drag & drop or browse. Stays strictly in browser memory (max 10 MB).',
}: {
  kind?: AttachmentKind;
  value: LocalAttachmentPayload | null;
  onChange: (next: LocalAttachmentPayload | null) => void;
  samplePreset?: {
    buttonLabel: string;
    payload: LocalAttachmentPayload;
  };
  label?: string;
  hint?: string;
}) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptAttr =
    kind === 'image'
      ? 'image/*'
      : kind === 'artwork'
      ? 'image/*,.pdf'
      : '.pdf,.csv,.xlsx,.png,.jpg,.jpeg,.webp,.svg';

  const processFile = (file: File) => {
    const check = validateLocalAttachment(
      { name: file.name, size: file.size, type: file.type },
      kind
    );
    if (!check.ok) {
      setError(check.error ?? 'Unsupported local file.');
      return;
    }
    setError(null);
    setScanning(true);

    const finalize = (previewDataUrl?: string) => {
      window.setTimeout(() => {
        setScanning(false);
        onChange({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          formattedSize: check.formattedSize,
          previewDataUrl,
        });
      }, 360);
    };

    if (check.isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        finalize(typeof reader.result === 'string' ? reader.result : undefined);
      };
      reader.onerror = () => finalize(undefined);
      reader.readAsDataURL(file);
    } else {
      finalize(undefined);
    }
  };

  const applySample = () => {
    if (!samplePreset) return;
    setError(null);
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      onChange(samplePreset.payload);
    }, 300);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#475569] dark:text-[#9FB0C4]">{label}</span>
        {samplePreset && !value && (
          <button
            type="button"
            onClick={applySample}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#8C6730] dark:text-[#D2B17C] hover:underline cursor-pointer"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{samplePreset.buttonLabel}</span>
          </button>
        )}
      </div>

      {value ? (
        <div className="rounded-[14px] border border-emerald-500/35 bg-emerald-500/[0.06] p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-9 w-9 rounded-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#102033] dark:text-[#F7F0E5] truncate">
                  {value.fileName}
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {value.formattedSize} · Local check passed · Ready
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={`Remove ${value.fileName}`}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
          {value.previewDataUrl && (
            <div className="rounded-[10px] overflow-hidden border border-[#DCE4EC] dark:border-[#24364C] bg-[#0B1523]">
              <img
                src={value.previewDataUrl}
                alt={`Preview of ${value.fileName}`}
                className="w-full h-36 object-cover"
              />
            </div>
          )}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) processFile(dropped);
          }}
          className={cn(
            'flex flex-col items-center justify-center text-center gap-2 rounded-[14px] border border-dashed px-4 py-5 transition-colors cursor-pointer',
            dragging
              ? 'border-[#D2B17C] bg-[#D2B17C]/10'
              : 'border-[#CBD5E1] dark:border-[#2C4058] bg-[#F8FAFC]/70 dark:bg-[#111E30]/70 hover:border-[#D2B17C]'
          )}
        >
          <UploadCloud
            className={cn(
              'h-6 w-6 transition-transform',
              scanning ? 'scale-110 text-emerald-600 dark:text-emerald-300' : 'text-[#8C6730] dark:text-[#D2B17C]'
            )}
            aria-hidden="true"
          />
          <div className="text-xs font-medium text-[#102033] dark:text-[#F7F0E5]">
            {scanning
              ? 'Running local format & size check...'
              : dragging
              ? 'Drop file to attach locally'
              : 'Drag & drop file here, or click to browse'}
          </div>
          <div className="text-[11px] text-[#4A5B6E] dark:text-[#9CB0C6]">{hint}</div>
          <input
            id={inputId}
            type="file"
            accept={acceptAttr}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) processFile(f);
            }}
            className="sr-only"
          />
        </label>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-[10px] border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function SubmissionReviewCard({
  heading = 'Review Submission Summary',
  rows,
  attachmentName,
}: {
  heading?: string;
  rows: Array<{ label: string; value: React.ReactNode }>;
  attachmentName?: string;
}) {
  return (
    <div className="rounded-[16px] border border-[#D5E0EC] dark:border-[#283E58] bg-[#F8FAFC]/80 dark:bg-[#0E1A2A]/85 p-4 space-y-3 text-xs">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8C6730] dark:text-[#D2B17C]">
        {heading}
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
        {rows.map((r) => (
          <div key={r.label} className="min-w-0">
            <dt className="text-[#4A5B6E] dark:text-[#9CB0C6]">{r.label}</dt>
            <dd className="font-medium text-[#102033] dark:text-[#F7F0E5] mt-0.5 break-words">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      {attachmentName && (
        <div className="pt-2.5 border-t border-[#DCE4EC] dark:border-[#24364C] flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Local attachment staged: {attachmentName}</span>
        </div>
      )}
    </div>
  );
}

export function SubmissionSuccessPanel({
  title,
  referenceCode,
  summary,
  primaryLabel = 'Done',
  onPrimary,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  referenceCode?: string;
  summary: string;
  primaryLabel?: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="py-4 text-center space-y-4"
    >
      <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        {referenceCode && (
          <div className="text-xs font-mono font-semibold text-[#8C6730] dark:text-[#D2B17C]">
            {referenceCode}
          </div>
        )}
        <h3 className="font-display text-lg font-semibold text-[#102033] dark:text-[#F7F0E5]">
          {title}
        </h3>
        <p className="text-xs text-[#4A5B6E] dark:text-[#9CB0C6] max-w-md mx-auto leading-relaxed">
          {summary}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
        {secondaryLabel && onSecondary && (
          <SecondaryButton type="button" onClick={onSecondary}>
            {secondaryLabel}
          </SecondaryButton>
        )}
        <PrimaryButton type="button" onClick={onPrimary}>
          {primaryLabel}
        </PrimaryButton>
      </div>
    </motion.div>
  );
}
