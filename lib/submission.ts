import type { RoleId } from './types';

export type AttachmentKind = 'image' | 'document' | 'artwork' | 'all';

export interface AttachmentValidationResult {
  ok: boolean;
  error?: string;
  formattedSize: string;
  extension: string;
  isImage: boolean;
}

export const MAX_DEMO_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateLocalAttachment(
  file: { name: string; size: number; type: string },
  kind: AttachmentKind = 'all'
): AttachmentValidationResult {
  const cleanName = file.name.trim();
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(cleanName);
  const extension = extMatch ? extMatch[1].toLowerCase() : '';
  const mime = (file.type || '').toLowerCase();
  const isImage =
    mime.startsWith('image/') ||
    ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(extension);
  const formattedSize = formatFileSize(file.size);

  if (!cleanName) {
    return {
      ok: false,
      error: 'File must have a valid filename.',
      formattedSize,
      extension,
      isImage,
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: 'Selected file is empty (0 bytes).',
      formattedSize,
      extension,
      isImage,
    };
  }

  if (file.size > MAX_DEMO_FILE_BYTES) {
    return {
      ok: false,
      error: `File exceeds the 10 MB browser preview limit (${formattedSize}).`,
      formattedSize,
      extension,
      isImage,
    };
  }

  if (kind === 'image' && !isImage) {
    return {
      ok: false,
      error: 'Please select an image file (PNG, JPG, WebP, or SVG).',
      formattedSize,
      extension,
      isImage,
    };
  }

  if (kind === 'artwork') {
    const allowedArtwork =
      isImage || mime === 'application/pdf' || ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'svg'].includes(extension);
    if (!allowedArtwork) {
      return {
        ok: false,
        error: 'Campaign artwork must be PNG, JPG, SVG, WebP, or PDF.',
        formattedSize,
        extension,
        isImage,
      };
    }
  }

  if (kind === 'document') {
    const blockedExts = ['exe', 'bat', 'sh', 'msi', 'dll'];
    if (blockedExts.includes(extension)) {
      return {
        ok: false,
        error: 'Executable file types are blocked for security.',
        formattedSize,
        extension,
        isImage,
      };
    }
  }

  return {
    ok: true,
    formattedSize,
    extension,
    isImage,
  };
}

export interface TurnoverVatBreakdown {
  exclVatCents: number;
  vatPortionCents: number;
  inclVatCents: number;
}

export const SA_VAT_RATE = 0.15;

export function computeTurnoverVatAmounts(
  amountRands: number,
  vatBasis: 'excl_vat' | 'incl_vat'
): TurnoverVatBreakdown {
  if (!Number.isFinite(amountRands) || amountRands <= 0) {
    return { exclVatCents: 0, vatPortionCents: 0, inclVatCents: 0 };
  }
  const inputCents = Math.round(amountRands * 100);
  if (vatBasis === 'excl_vat') {
    const vatPortionCents = Math.round(inputCents * SA_VAT_RATE);
    return {
      exclVatCents: inputCents,
      vatPortionCents,
      inclVatCents: inputCents + vatPortionCents,
    };
  }
  const exclVatCents = Math.round(inputCents / (1 + SA_VAT_RATE));
  return {
    exclVatCents,
    vatPortionCents: inputCents - exclVatCents,
    inclVatCents: inputCents,
  };
}

export interface ExhibitionQuoteSummary {
  days: number;
  subtotalCents: number;
  vatCents: number;
  totalInclVatCents: number;
  validRange: boolean;
}

export function computeExhibitionQuote(
  dailyRateCents: number,
  startDate: string,
  endDate: string
): ExhibitionQuoteSummary {
  if (!startDate || !endDate || startDate > endDate) {
    return {
      days: 0,
      subtotalCents: 0,
      vatCents: 0,
      totalInclVatCents: 0,
      validRange: false,
    };
  }
  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return {
      days: 0,
      subtotalCents: 0,
      vatCents: 0,
      totalInclVatCents: 0,
      validRange: false,
    };
  }
  const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 3600 * 24)) + 1);
  const subtotalCents = Math.max(0, dailyRateCents) * days;
  const vatCents = Math.round(subtotalCents * SA_VAT_RATE);
  return {
    days,
    subtotalCents,
    vatCents,
    totalInclVatCents: subtotalCents + vatCents,
    validRange: true,
  };
}

export type OnboardingMissionId =
  | 'upload_document'
  | 'log_maintenance'
  | 'submit_turnover'
  | 'submit_campaign_or_notice'
  | 'book_exhibition_or_compliance';

export interface OnboardingMission {
  id: OnboardingMissionId;
  title: string;
  shortDesc: string;
  route: string;
  recommendedRoles: RoleId[];
}

export const ONBOARDING_MISSIONS: OnboardingMission[] = [
  {
    id: 'upload_document',
    title: 'Upload & Scan a Local File',
    shortDesc: 'Test drag-and-drop preview, metadata tagging, and local scan checks in the Vault.',
    route: '/documents',
    recommendedRoles: ['centre_manager', 'store_manager', 'facilities_lead', 'leasing_officer'],
  },
  {
    id: 'log_maintenance',
    title: 'Submit a Tracked Fault Ticket',
    shortDesc: 'Walk through unit selection, SLA priority, photo attachment, and confirmation.',
    route: '/maintenance',
    recommendedRoles: ['centre_manager', 'store_manager', 'facilities_lead', 'security_officer'],
  },
  {
    id: 'submit_turnover',
    title: 'File a ZAR Turnover Return',
    shortDesc: 'Verify 15% VAT calculations and submit a store monthly sales declaration.',
    route: '/reporting',
    recommendedRoles: ['store_manager', 'finance_reviewer', 'centre_manager'],
  },
  {
    id: 'submit_campaign_or_notice',
    title: 'Launch Campaign or Centre Notice',
    shortDesc: 'Invite tenants, upload artwork creative, or broadcast read-receipt announcements.',
    route: '/campaigns',
    recommendedRoles: ['marketing_lead', 'centre_manager', 'store_manager'],
  },
  {
    id: 'book_exhibition_or_compliance',
    title: 'Court Hold or Compliance Cert',
    shortDesc: 'Place a conflict-checked exhibition hold or upload a statutory compliance certificate.',
    route: '/exhibitions',
    recommendedRoles: ['leasing_officer', 'marketing_lead', 'centre_manager', 'store_manager'],
  },
];

export function computeOnboardingCompletionPct(completedIds: OnboardingMissionId[]): number {
  if (ONBOARDING_MISSIONS.length === 0) return 0;
  const unique = new Set(completedIds);
  return Math.round((unique.size / ONBOARDING_MISSIONS.length) * 100);
}
