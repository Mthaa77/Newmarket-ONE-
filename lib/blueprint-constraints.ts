import type { RoleId } from './types';

/**
 * Synchronized constraints mirroring firebase-blueprint.json and firestore.rules.
 */
export const BLUEPRINT_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  propertyIdMax: 64,
  emailMax: 254,
  displayNameMax: 120,
  photoUrlMax: 512,
  roleMax: 40,
  moduleMax: 32,
  actionTypeMax: 64,
  titleMax: 180,
  summaryMax: 500,
  entityRefMax: 64,
  tagsMaxCount: 6,
  tagItemMax: 32,
} as const;

export const ALLOWED_ROLES: readonly RoleId[] = [
  'centre_manager',
  'store_manager',
  'marketing_lead',
  'facilities_lead',
  'contractor',
  'finance_reviewer',
  'leasing_officer',
  'security_officer',
  'executive',
] as const;

export const ALLOWED_MODULES = [
  'maintenance',
  'tenants',
  'campaigns',
  'notices',
  'exhibitions',
  'reporting',
  'compliance',
  'security',
  'documents',
] as const;

export type BlueprintModule = (typeof ALLOWED_MODULES)[number];

export const BOOTSTRAPPED_ADMIN_EMAIL = 'tshepisokadiaka83@gmail.com';

export function clampText(value: string, maxLen: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.slice(0, maxLen);
}

export function sanitizeId(value: string, maxLen: number = BLUEPRINT_LIMITS.idMax): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned || 'id_default';
}

export function isValidBlueprintId(value: string, maxLen: number = BLUEPRINT_LIMITS.idMax): boolean {
  return value.length >= 1 && value.length <= maxLen && BLUEPRINT_ID_REGEX.test(value);
}

export function sanitizeTags(tags: string[] | undefined): string[] {
  if (!Array.isArray(tags) || tags.length === 0) return [];
  return tags
    .map((t) => clampText(String(t), BLUEPRINT_LIMITS.tagItemMax))
    .filter((t) => t.length > 0)
    .slice(0, BLUEPRINT_LIMITS.tagsMaxCount);
}

export function resolveInitialRoleForEmail(email: string | null | undefined): RoleId {
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return 'centre_manager';
  }
  return 'store_manager';
}
