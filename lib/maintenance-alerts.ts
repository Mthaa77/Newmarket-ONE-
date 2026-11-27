import type {
  DemoUser,
  MaintenanceTicket,
  NotificationItem,
  RoleId,
  TicketStatus,
} from './types';
import { getVisibleTickets } from './domain';

export type TicketSlaBucket =
  | 'resolved'
  | 'overdue'
  | 'critical_soon'
  | 'warning_soon'
  | 'on_track';

export interface SlaThresholdConfig {
  warningLeadHours: number;
  criticalLeadHours?: number;
}

export interface TicketSlaEvaluation {
  ticketId: string;
  ticketNumber: string;
  bucket: TicketSlaBucket;
  isAlertable: boolean;
  severity: 'info' | 'warning' | 'urgent';
  minutesRemaining: number;
  hoursRemaining: number;
  countdownLabel: string;
}

export interface SlaAlertSummaryItem {
  alertId: string;
  ticket: MaintenanceTicket;
  evaluation: TicketSlaEvaluation;
}

export const DEFAULT_SLA_WARNING_HOURS = 12;
export const DEFAULT_SLA_CRITICAL_HOURS = 4;

const CLOSED_TICKET_STATUSES: ReadonlySet<TicketStatus> = new Set([
  'resolved',
  'cancelled',
]);

export function resolveCriticalLeadHours(
  warningLeadHours: number,
  explicitCriticalHours?: number
): number {
  const safeWarning = Math.max(1, warningLeadHours);
  if (typeof explicitCriticalHours === 'number' && Number.isFinite(explicitCriticalHours)) {
    return Math.max(1, Math.min(explicitCriticalHours, safeWarning));
  }
  if (safeWarning <= 4) {
    return Math.max(1, Math.floor(safeWarning / 2));
  }
  return Math.min(DEFAULT_SLA_CRITICAL_HOURS, safeWarning);
}

export function formatSlaRemaining(
  minutesRemaining: number,
  bucket: TicketSlaBucket
): string {
  if (bucket === 'resolved') return 'Closed';

  const absMinutes = Math.abs(Math.round(minutesRemaining));
  const days = Math.floor(absMinutes / (24 * 60));
  const hours = Math.floor((absMinutes % (24 * 60)) / 60);
  const mins = absMinutes % 60;

  let durationText: string;
  if (days >= 1) {
    durationText = hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  } else if (hours >= 1) {
    durationText = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  } else {
    durationText = `${Math.max(1, mins)}m`;
  }

  return minutesRemaining < 0 ? `Overdue by ${durationText}` : `Due in ${durationText}`;
}

export function evaluateTicketSlaState(
  ticket: MaintenanceTicket,
  nowIso: string,
  config: SlaThresholdConfig = { warningLeadHours: DEFAULT_SLA_WARNING_HOURS }
): TicketSlaEvaluation {
  if (CLOSED_TICKET_STATUSES.has(ticket.status)) {
    return {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      bucket: 'resolved',
      isAlertable: false,
      severity: 'info',
      minutesRemaining: 0,
      hoursRemaining: 0,
      countdownLabel: 'Closed',
    };
  }

  const nowMs = Date.parse(nowIso);
  const dueMs = Date.parse(ticket.slaDueAt);
  if (!Number.isFinite(nowMs) || !Number.isFinite(dueMs)) {
    return {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      bucket: 'on_track',
      isAlertable: false,
      severity: 'info',
      minutesRemaining: 0,
      hoursRemaining: 0,
      countdownLabel: 'SLA scheduled',
    };
  }

  const diffMs = dueMs - nowMs;
  const minutesRemaining = Math.round(diffMs / 60_000);
  const hoursRemaining = diffMs / 3_600_000;

  const warningLeadHours = Math.max(1, config.warningLeadHours);
  const criticalLeadHours = resolveCriticalLeadHours(
    warningLeadHours,
    config.criticalLeadHours
  );

  let bucket: TicketSlaBucket = 'on_track';
  let severity: 'info' | 'warning' | 'urgent' = 'info';
  let isAlertable = false;

  if (diffMs < 0) {
    bucket = 'overdue';
    severity = 'urgent';
    isAlertable = true;
  } else if (hoursRemaining <= criticalLeadHours) {
    bucket = 'critical_soon';
    severity = 'urgent';
    isAlertable = true;
  } else if (hoursRemaining <= warningLeadHours) {
    bucket = 'warning_soon';
    severity = 'warning';
    isAlertable = true;
  }

  return {
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    bucket,
    isAlertable,
    severity,
    minutesRemaining,
    hoursRemaining,
    countdownLabel: formatSlaRemaining(minutesRemaining, bucket),
  };
}

export function getSlaAlertId(
  ticketId: string,
  bucket: 'overdue' | 'critical_soon' | 'warning_soon'
): string {
  return `sla-alert-${ticketId}-${bucket}`;
}

function buildTargetRolesForTicket(ticket: MaintenanceTicket): RoleId[] {
  const roles = new Set<RoleId>(['centre_manager', 'facilities_lead']);
  if (ticket.occupancyId) {
    roles.add('store_manager');
  }
  if (ticket.assignedContractorId) {
    roles.add('contractor');
  }
  if (ticket.reporterRole === 'security_officer') {
    roles.add('security_officer');
  }
  return Array.from(roles);
}

export function buildAutomatedSlaNotifications(params: {
  tickets: MaintenanceTicket[];
  existingNotifications: NotificationItem[];
  nowIso: string;
  propertyId: string;
  warningLeadHours?: number;
  criticalLeadHours?: number;
  dismissedAlertIds?: string[];
}): {
  notifications: NotificationItem[];
  activeAlerts: SlaAlertSummaryItem[];
  newlyTriggeredAlerts: SlaAlertSummaryItem[];
} {
  const {
    tickets,
    existingNotifications,
    nowIso,
    propertyId,
    warningLeadHours = DEFAULT_SLA_WARNING_HOURS,
    criticalLeadHours,
    dismissedAlertIds = [],
  } = params;

  const dismissedSet = new Set(dismissedAlertIds);
  const existingById = new Map(existingNotifications.map((n) => [n.id, n]));
  const legacyNotif1 = existingById.get('notif-1');

  const activeAlerts: SlaAlertSummaryItem[] = [];
  const generatedNotifications: NotificationItem[] = [];
  const newlyTriggeredAlerts: SlaAlertSummaryItem[] = [];

  const sortedPropertyTickets = tickets
    .filter((t) => t.propertyId === propertyId)
    .slice()
    .sort((a, b) => Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt));

  for (const ticket of sortedPropertyTickets) {
    const evaluation = evaluateTicketSlaState(ticket, nowIso, {
      warningLeadHours,
      criticalLeadHours,
    });

    if (
      evaluation.bucket !== 'overdue' &&
      evaluation.bucket !== 'critical_soon' &&
      evaluation.bucket !== 'warning_soon'
    ) {
      continue;
    }

    const alertId = getSlaAlertId(ticket.id, evaluation.bucket);
    const alertItem: SlaAlertSummaryItem = {
      alertId,
      ticket,
      evaluation,
    };
    activeAlerts.push(alertItem);

    const existing = existingById.get(alertId);
    const inheritsLegacyRead = ticket.id === 'tkt-102' && legacyNotif1?.read === true;
    const isRead =
      dismissedSet.has(alertId) || existing?.read === true || inheritsLegacyRead;

    const bucketTitlePrefix =
      evaluation.bucket === 'overdue'
        ? 'SLA Overdue'
        : evaluation.bucket === 'critical_soon'
        ? 'Critical SLA Window'
        : 'Approaching SLA Due';

    const notification: NotificationItem = {
      id: alertId,
      propertyId: ticket.propertyId,
      title: `${bucketTitlePrefix}: ${ticket.ticketNumber}`,
      description: `${ticket.locationLabel} · ${ticket.title} (${evaluation.countdownLabel})`,
      targetRoles: buildTargetRolesForTicket(ticket),
      targetOccupancyId: ticket.occupancyId ?? undefined,
      targetContractorId: ticket.assignedContractorId ?? undefined,
      autoSource: 'maintenance_sla',
      ticketId: ticket.id,
      slaBucket: evaluation.bucket,
      linkHref: `/maintenance?ticket=${ticket.id}`,
      createdAt: existing?.createdAt ?? nowIso,
      read: isRead,
      severity: evaluation.severity,
    };

    generatedNotifications.push(notification);

    if (!existing && !(ticket.id === 'tkt-102' && legacyNotif1)) {
      newlyTriggeredAlerts.push(alertItem);
    }
  }

  // Keep non-SLA notifications (and other properties' SLA notifications) while removing stale automated alerts for this property and legacy notif-1 once superseded
  const hasTkt102Managed = generatedNotifications.some((n) => n.ticketId === 'tkt-102');
  const preservedNotifications = existingNotifications.filter((n) => {
    if (n.propertyId === propertyId && n.autoSource === 'maintenance_sla') {
      return false;
    }
    if (hasTkt102Managed && propertyId === 'prop-newmarket' && n.id === 'notif-1') {
      return false;
    }
    return true;
  });

  return {
    notifications: [...generatedNotifications, ...preservedNotifications],
    activeAlerts,
    newlyTriggeredAlerts,
  };
}

export function getScopedSlaAlerts(params: {
  user: DemoUser;
  tickets: MaintenanceTicket[];
  propertyId: string;
  nowIso: string;
  warningLeadHours?: number;
  criticalLeadHours?: number;
  dismissedAlertIds?: string[];
}): SlaAlertSummaryItem[] {
  const {
    user,
    tickets,
    propertyId,
    nowIso,
    warningLeadHours = DEFAULT_SLA_WARNING_HOURS,
    criticalLeadHours,
    dismissedAlertIds = [],
  } = params;

  const dismissedSet = new Set(dismissedAlertIds);
  const visible = getVisibleTickets(user, tickets, propertyId);

  return visible
    .map((ticket) => {
      const evaluation = evaluateTicketSlaState(ticket, nowIso, {
        warningLeadHours,
        criticalLeadHours,
      });
      if (
        evaluation.bucket !== 'overdue' &&
        evaluation.bucket !== 'critical_soon' &&
        evaluation.bucket !== 'warning_soon'
      ) {
        return null;
      }
      const alertId = getSlaAlertId(ticket.id, evaluation.bucket);
      if (dismissedSet.has(alertId)) return null;
      return {
        alertId,
        ticket,
        evaluation,
      };
    })
    .filter((item): item is SlaAlertSummaryItem => item !== null)
    .sort((a, b) => a.evaluation.minutesRemaining - b.evaluation.minutesRemaining);
}
