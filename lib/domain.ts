import type {
  AppState,
  DemoUser,
  ExhibitionBooking,
  MaintenanceTicket,
  Occupancy,
  RoleId,
  SalesReturn,
  TicketStatus,
  Unit,
} from './types';

export const DEMO_TODAY = '2026-11-26';

/**
 * Format integer cents as South African Rand (ZAR) with space thousand separators.
 */
export function formatZAR(cents: number | null | undefined, showCents = false): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) return '—';
  const rands = cents / 100;
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(rands);
}

export function formatSqm(sqm: number): string {
  return `${new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 }).format(sqm)} m²`;
}

export function formatDateZA(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const normalized = isoOrDate.length === 10 ? `${isoOrDate}T12:00:00+02:00` : isoOrDate;
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('en-ZA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Johannesburg',
  }).format(dt);
}

export function formatDateTimeZA(iso: string): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('en-ZA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Africa/Johannesburg',
  }).format(dt) + ' SAST';
}

export type PermissionAction =
  | 'view:command_centre'
  | 'view:portfolio'
  | 'view:tenants_all'
  | 'edit:tenants'
  | 'view:map'
  | 'create:ticket'
  | 'triage:ticket'
  | 'assign:ticket'
  | 'work:ticket'
  | 'verify:ticket'
  | 'reopen:ticket'
  | 'create:campaign'
  | 'review:campaign'
  | 'submit:campaign'
  | 'publish:notice'
  | 'ack:notice'
  | 'manage:exhibitions'
  | 'submit:turnover'
  | 'review:turnover'
  | 'view:confidential_turnover'
  | 'export:turnover'
  | 'view:leasing'
  | 'manage:compliance'
  | 'view:security'
  | 'manage:security'
  | 'upload:document';

const ROLE_CAPABILITIES: Record<RoleId, PermissionAction[]> = {
  centre_manager: [
    'view:command_centre',
    'view:tenants_all',
    'edit:tenants',
    'view:map',
    'create:ticket',
    'triage:ticket',
    'assign:ticket',
    'verify:ticket',
    'reopen:ticket',
    'create:campaign',
    'review:campaign',
    'publish:notice',
    'manage:exhibitions',
    'view:confidential_turnover',
    'export:turnover',
    'view:leasing',
    'manage:compliance',
    'view:security',
    'manage:security',
    'upload:document',
  ],
  store_manager: [
    'view:map',
    'create:ticket',
    'reopen:ticket',
    'submit:campaign',
    'ack:notice',
    'submit:turnover',
    'upload:document',
  ],
  marketing_lead: [
    'view:command_centre',
    'view:tenants_all',
    'view:map',
    'create:campaign',
    'review:campaign',
    'publish:notice',
    'manage:exhibitions',
    'upload:document',
  ],
  facilities_lead: [
    'view:command_centre',
    'view:tenants_all',
    'view:map',
    'create:ticket',
    'triage:ticket',
    'assign:ticket',
    'verify:ticket',
    'reopen:ticket',
    'publish:notice',
    'view:security',
    'upload:document',
  ],
  contractor: [
    'work:ticket',
    'upload:document',
  ],
  finance_reviewer: [
    'view:command_centre',
    'view:tenants_all',
    'review:turnover',
    'view:confidential_turnover',
    'export:turnover',
    'view:leasing',
    'upload:document',
  ],
  leasing_officer: [
    'view:command_centre',
    'view:tenants_all',
    'edit:tenants',
    'view:map',
    'view:leasing',
    'manage:compliance',
    'manage:exhibitions',
    'upload:document',
  ],
  security_officer: [
    'view:command_centre',
    'view:map',
    'create:ticket',
    'view:security',
    'manage:security',
    'upload:document',
  ],
  executive: [
    'view:command_centre',
    'view:portfolio',
    'view:tenants_all',
    'view:map',
    'view:confidential_turnover',
    'view:leasing',
  ],
};

export function can(user: DemoUser, action: PermissionAction): boolean {
  return ROLE_CAPABILITIES[user.role]?.includes(action) ?? false;
}

export function canViewOccupancyTurnover(
  user: DemoUser,
  occupancyId: string
): boolean {
  if (can(user, 'view:confidential_turnover')) return true;
  if (user.role === 'store_manager' && user.occupancyId === occupancyId) return true;
  return false;
}

export function getVisibleOccupancies(
  user: DemoUser,
  occupancies: Occupancy[],
  propertyId: string
): Occupancy[] {
  const inProp = occupancies.filter((o) => o.propertyId === propertyId);
  if (user.role === 'store_manager') {
    return inProp.filter((o) => o.id === user.occupancyId);
  }
  return inProp;
}

export function getVisibleTickets(
  user: DemoUser,
  tickets: MaintenanceTicket[],
  propertyId: string
): MaintenanceTicket[] {
  const inProp = tickets.filter((t) => t.propertyId === propertyId);
  if (user.role === 'store_manager') {
    return inProp.filter((t) => t.occupancyId === user.occupancyId);
  }
  if (user.role === 'contractor') {
    return inProp.filter((t) => t.assignedContractorId === user.contractorId);
  }
  return inProp;
}

export interface PropertyKPIs {
  propertyId: string;
  totalRentableUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  unitOccupancyPct: number | null;
  totalRentableSqm: number;
  occupiedSqm: number;
  areaOccupancyPct: number | null;
  activeTenantsCount: number;
  openTicketsCount: number;
  overdueTicketsCount: number;
  awaitingVerificationCount: number;
  resolvedTicketsCount: number;
  latestPeriodLabel: string;
  latestPeriodId: string | null;
  reportingExpectedCount: number;
  reportingApprovedCount: number;
  reportingSubmittedCount: number;
  reportingChangesRequestedCount: number;
  reportingMissingCount: number;
  reportingCompletionPct: number | null;
  approvedTurnoverCents: number;
  approvedReportingSqm: number;
  tradingDensityCentsPerSqm: number | null;
  campaignParticipationPct: number | null;
  activeCampaignsCount: number;
  expiringCertsCount: number;
}

export function computePropertyKPIs(
  state: AppState,
  propertyId: string,
  nowIso = state.demoClockIso
): PropertyKPIs {
  const propUnits = state.units.filter((u) => u.propertyId === propertyId && u.rentable);
  const activeOccupancies = state.occupancies.filter(
    (o) => o.propertyId === propertyId && o.tradingStatus === 'active'
  );
  const occupiedUnitIds = new Set(activeOccupancies.map((o) => o.unitId));

  const totalRentableUnits = propUnits.length;
  const occupiedUnits = propUnits.filter((u) => occupiedUnitIds.has(u.id)).length;
  const vacantUnits = Math.max(0, totalRentableUnits - occupiedUnits);
  const unitOccupancyPct =
    totalRentableUnits > 0 ? Number(((occupiedUnits / totalRentableUnits) * 100).toFixed(1)) : null;

  const totalRentableSqm = propUnits.reduce((sum, u) => sum + u.areaSqm, 0);
  const occupiedSqm = propUnits
    .filter((u) => occupiedUnitIds.has(u.id))
    .reduce((sum, u) => sum + u.areaSqm, 0);
  const areaOccupancyPct =
    totalRentableSqm > 0 ? Number(((occupiedSqm / totalRentableSqm) * 100).toFixed(1)) : null;

  const propTickets = state.tickets.filter((t) => t.propertyId === propertyId);
  const terminalStatuses: TicketStatus[] = ['resolved', 'cancelled'];
  const openTickets = propTickets.filter((t) => !terminalStatuses.includes(t.status));
  const nowMs = new Date(nowIso).getTime();
  const overdueTickets = openTickets.filter((t) => new Date(t.slaDueAt).getTime() < nowMs);
  const awaitingVerification = openTickets.filter((t) => t.status === 'awaiting_verification');
  const resolvedTickets = propTickets.filter((t) => t.status === 'resolved');

  const propPeriods = state.reportingPeriods
    .filter((p) => p.propertyId === propertyId)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  const latestPeriod = propPeriods[0] ?? null;

  const periodReturns: SalesReturn[] = latestPeriod
    ? state.salesReturns.filter((r) => r.propertyId === propertyId && r.periodId === latestPeriod.id)
    : [];

  const reportingExpectedCount = periodReturns.length;
  const approvedReturns = periodReturns.filter((r) => r.status === 'approved');
  const reportingApprovedCount = approvedReturns.length;
  const reportingSubmittedCount = periodReturns.filter((r) => r.status === 'submitted').length;
  const reportingChangesRequestedCount = periodReturns.filter(
    (r) => r.status === 'changes_requested' || r.status === 'rejected'
  ).length;
  const reportingMissingCount = periodReturns.filter(
    (r) => r.status === 'missing' || r.status === 'draft'
  ).length;
  const reportingCompletionPct =
    reportingExpectedCount > 0
      ? Number(((reportingApprovedCount / reportingExpectedCount) * 100).toFixed(1))
      : null;

  const approvedTurnoverCents = approvedReturns.reduce((sum, r) => sum + (r.amountCents ?? 0), 0);
  const approvedReportingSqm = approvedReturns.reduce((sum, r) => sum + r.areaSqm, 0);
  const tradingDensityCentsPerSqm =
    approvedReportingSqm > 0 ? Math.round(approvedTurnoverCents / approvedReportingSqm) : null;

  const propCampaigns = state.campaigns.filter(
    (c) => c.propertyId === propertyId && (c.status === 'open' || c.status === 'review' || c.status === 'ready')
  );
  const totalInvites = propCampaigns.reduce((s, c) => s + c.invitations.length, 0);
  const respondedInvites = propCampaigns.reduce(
    (s, c) =>
      s +
      c.invitations.filter((inv) => inv.response === 'accepted' || inv.response === 'submitted').length,
    0
  );
  const campaignParticipationPct =
    totalInvites > 0 ? Number(((respondedInvites / totalInvites) * 100).toFixed(1)) : null;

  const expiringCertsCount = state.complianceCerts.filter(
    (c) => c.propertyId === propertyId && (c.status === 'expiring_soon' || c.status === 'expired')
  ).length;

  return {
    propertyId,
    totalRentableUnits,
    occupiedUnits,
    vacantUnits,
    unitOccupancyPct,
    totalRentableSqm,
    occupiedSqm,
    areaOccupancyPct,
    activeTenantsCount: activeOccupancies.length,
    openTicketsCount: openTickets.length,
    overdueTicketsCount: overdueTickets.length,
    awaitingVerificationCount: awaitingVerification.length,
    resolvedTicketsCount: resolvedTickets.length,
    latestPeriodLabel: latestPeriod?.label ?? 'No open period',
    latestPeriodId: latestPeriod?.id ?? null,
    reportingExpectedCount,
    reportingApprovedCount,
    reportingSubmittedCount,
    reportingChangesRequestedCount,
    reportingMissingCount,
    reportingCompletionPct,
    approvedTurnoverCents,
    approvedReportingSqm,
    tradingDensityCentsPerSqm,
    campaignParticipationPct,
    activeCampaignsCount: propCampaigns.length,
    expiringCertsCount,
  };
}

export const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  submitted: ['triaged', 'cancelled'],
  triaged: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'triaged'],
  in_progress: ['awaiting_verification', 'assigned'],
  awaiting_verification: ['resolved', 'in_progress'],
  resolved: ['reopened'],
  reopened: ['triaged', 'assigned'],
  cancelled: [],
};

export function getAllowedNextStatuses(
  currentStatus: TicketStatus,
  role: RoleId
): TicketStatus[] {
  const candidates = TICKET_TRANSITIONS[currentStatus] ?? [];
  return candidates.filter((next) => {
    if (next === 'triaged' || next === 'assigned' || next === 'cancelled') {
      return role === 'facilities_lead' || role === 'centre_manager';
    }
    if (next === 'in_progress') {
      if (currentStatus === 'awaiting_verification') {
        return role === 'facilities_lead' || role === 'centre_manager';
      }
      return role === 'contractor' || role === 'facilities_lead';
    }
    if (next === 'awaiting_verification') {
      return role === 'contractor' || role === 'facilities_lead';
    }
    if (next === 'resolved') {
      return role === 'facilities_lead' || role === 'centre_manager';
    }
    if (next === 'reopened') {
      return role === 'store_manager' || role === 'facilities_lead' || role === 'centre_manager';
    }
    return false;
  });
}

export function validateTicketTransition(
  ticket: MaintenanceTicket,
  nextStatus: TicketStatus,
  user: DemoUser,
  options?: { contractorId?: string | null; note?: string }
): { ok: true } | { ok: false; error: string } {
  const allowed = getAllowedNextStatuses(ticket.status, user.role);
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Role "${user.roleLabel}" cannot transition ticket from "${ticket.status}" to "${nextStatus}".`,
    };
  }
  if (nextStatus === 'assigned' && !options?.contractorId && !ticket.assignedContractorId) {
    return { ok: false, error: 'Select an authorised contractor before assigning this work order.' };
  }
  if (nextStatus === 'awaiting_verification' && !options?.note?.trim() && !ticket.completionNotes?.trim()) {
    return { ok: false, error: 'Completion summary note is required before submitting for verification.' };
  }
  if (nextStatus === 'reopened' && !options?.note?.trim()) {
    return { ok: false, error: 'Please provide a reason to reopen this verified repair.' };
  }
  if (nextStatus === 'cancelled' && !options?.note?.trim()) {
    return { ok: false, error: 'Cancellation requires an explicit reason.' };
  }
  return { ok: true };
}

/**
 * Checks whether [startDate, endDate] inclusive overlaps any active booking for the same exhibition space.
 * Cancelled and rejected bookings do not block availability.
 */
export function hasBookingOverlap(
  bookings: ExhibitionBooking[],
  spaceId: string,
  startDate: string,
  endDate: string,
  excludeBookingId?: string
): ExhibitionBooking | null {
  if (!startDate || !endDate || startDate > endDate) return null;
  const blockingStatuses = new Set(['requested', 'provisional_hold', 'approved', 'confirmed', 'completed']);
  for (const b of bookings) {
    if (b.id === excludeBookingId) continue;
    if (b.spaceId !== spaceId) continue;
    if (!blockingStatuses.has(b.status)) continue;
    // Inclusive interval overlap: A.start <= B.end && B.start <= A.end
    if (startDate <= b.endDate && b.startDate <= endDate) {
      return b;
    }
  }
  return null;
}

/**
 * Prevents CSV / Excel formula injection by prefixing cells starting with =, +, -, @, tab, or CR.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvString(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\n');
}

export function getUnitOccupancyMap(
  occupancies: Occupancy[],
  propertyId: string
): Map<string, Occupancy> {
  const map = new Map<string, Occupancy>();
  for (const occ of occupancies) {
    if (occ.propertyId === propertyId && occ.tradingStatus === 'active') {
      map.set(occ.unitId, occ);
    }
  }
  return map;
}

export function checkUnitOccupancyOverlap(
  occupancies: Occupancy[],
  unitId: string,
  activeFrom: string,
  activeTo: string,
  excludeOccupancyId?: string
): boolean {
  return occupancies.some((o) => {
    if (o.id === excludeOccupancyId) return false;
    if (o.unitId !== unitId || o.tradingStatus === 'ended') return false;
    return activeFrom <= o.activeTo && o.activeFrom <= activeTo;
  });
}

export function isTicketOverdue(ticket: MaintenanceTicket, nowIso = '2026-11-26T09:15:00+02:00'): boolean {
  if (ticket.status === 'resolved' || ticket.status === 'cancelled') return false;
  return new Date(ticket.slaDueAt).getTime() < new Date(nowIso).getTime();
}

export function deriveCategoryMix(
  units: Unit[],
  occupancies: Occupancy[],
  retailersById: Map<string, { category: string }>,
  propertyId: string
): Array<{ category: string; units: number; areaSqm: number }> {
  const occByUnit = getUnitOccupancyMap(occupancies, propertyId);
  const buckets = new Map<string, { units: number; areaSqm: number }>();

  for (const unit of units) {
    if (unit.propertyId !== propertyId || !unit.rentable) continue;
    const occ = occByUnit.get(unit.id);
    const cat = occ ? retailersById.get(occ.retailerId)?.category ?? 'Other' : 'Vacant';
    const current = buckets.get(cat) ?? { units: 0, areaSqm: 0 };
    current.units += 1;
    current.areaSqm += unit.areaSqm;
    buckets.set(cat, current);
  }

  return Array.from(buckets.entries())
    .map(([category, vals]) => ({ category, ...vals }))
    .sort((a, b) => b.areaSqm - a.areaSqm);
}

export interface FootfallSummary {
  latestPeriodLabel: string;
  latestFootfallTotal: number;
  previousFootfallTotal: number | null;
  footfallDeltaPct: number | null;
  windowFootfallTotal: number;
  averageDailyFootfall: number;
}

export function computeFootfallSummary(
  state: AppState,
  propertyId: string,
  windowMonths = 6
): FootfallSummary {
  const periods = state.reportingPeriods
    .filter((p) => p.propertyId === propertyId)
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  if (periods.length === 0) {
    return {
      latestPeriodLabel: 'No period',
      latestFootfallTotal: 0,
      previousFootfallTotal: null,
      footfallDeltaPct: null,
      windowFootfallTotal: 0,
      averageDailyFootfall: 0,
    };
  }

  const sliced = periods.slice(-Math.max(1, windowMonths));
  const latest = sliced[sliced.length - 1];
  const previous = sliced.length >= 2 ? sliced[sliced.length - 2] : null;
  const footfallDeltaPct =
    previous && previous.footfallTotal > 0
      ? Number(
          (((latest.footfallTotal - previous.footfallTotal) / previous.footfallTotal) * 100).toFixed(1)
        )
      : null;

  const windowFootfallTotal = sliced.reduce((sum, p) => sum + p.footfallTotal, 0);
  const averageDailyFootfall = Math.round(latest.footfallTotal / 30);

  return {
    latestPeriodLabel: latest.label,
    latestFootfallTotal: latest.footfallTotal,
    previousFootfallTotal: previous ? previous.footfallTotal : null,
    footfallDeltaPct,
    windowFootfallTotal,
    averageDailyFootfall,
  };
}

