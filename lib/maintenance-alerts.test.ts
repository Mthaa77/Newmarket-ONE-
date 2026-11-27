import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAutomatedSlaNotifications,
  evaluateTicketSlaState,
  formatSlaRemaining,
  getScopedSlaAlerts,
  getSlaAlertId,
} from './maintenance-alerts';
import type { DemoUser, MaintenanceTicket, NotificationItem } from './types';

const NOW_ISO = '2026-11-26T09:15:00+02:00';

function makeTicket(overrides: Partial<MaintenanceTicket> = {}): MaintenanceTicket {
  return {
    id: 'tkt-test',
    ticketNumber: 'NM-2026-0999',
    propertyId: 'prop-newmarket',
    unitId: 'unit-nm-035',
    occupancyId: 'occ-nm-035',
    locationLabel: 'NM-035 · Mugg & Bean',
    title: 'Cold room compressor alarm',
    description: 'Temperature rising above setpoint.',
    category: 'HVAC',
    priority: 'high',
    status: 'in_progress',
    reporterName: 'Naledi Khumalo',
    reporterRole: 'store_manager',
    createdAt: '2026-11-25T10:00:00+02:00',
    updatedAt: '2026-11-26T08:00:00+02:00',
    slaDueAt: '2026-11-26T15:15:00+02:00',
    assignedContractorId: 'ctr-highveld-mech',
    version: 1,
    events: [],
    ...overrides,
  };
}

const CENTRE_MANAGER: DemoUser = {
  id: 'usr-cm',
  name: 'Farhaana Malahlela',
  role: 'centre_manager',
  roleLabel: 'Centre Manager',
  title: 'Centre Manager',
  email: 'thabo@example.com',
  propertyIds: ['prop-newmarket'],
  department: 'Centre Management',
  scopeSummary: 'Full centre access',
};

const STORE_MANAGER_035: DemoUser = {
  id: 'usr-sm-035',
  name: 'Naledi Khumalo',
  role: 'store_manager',
  roleLabel: 'Store Manager',
  title: 'Store Manager',
  email: 'naledi@example.com',
  propertyIds: ['prop-newmarket'],
  occupancyId: 'occ-nm-035',
  department: 'Store Operations',
  scopeSummary: 'NM-035 only',
};

describe('evaluateTicketSlaState', () => {
  it('excludes resolved and cancelled tickets from alerts', () => {
    const resolved = makeTicket({ status: 'resolved', slaDueAt: '2026-11-25T08:00:00+02:00' });
    const cancelled = makeTicket({ status: 'cancelled', slaDueAt: '2026-11-25T08:00:00+02:00' });

    const rEval = evaluateTicketSlaState(resolved, NOW_ISO, { warningLeadHours: 12 });
    const cEval = evaluateTicketSlaState(cancelled, NOW_ISO, { warningLeadHours: 12 });

    assert.equal(rEval.bucket, 'resolved');
    assert.equal(rEval.isAlertable, false);
    assert.equal(cEval.bucket, 'resolved');
    assert.equal(cEval.isAlertable, false);
  });

  it('classifies overdue, critical_soon, warning_soon, and on_track accurately', () => {
    const overdue = makeTicket({ id: 't1', slaDueAt: '2026-11-26T08:00:00+02:00' }); // -1h15m
    const critical = makeTicket({ id: 't2', slaDueAt: '2026-11-26T11:45:00+02:00' }); // +2h30m
    const warning = makeTicket({ id: 't3', slaDueAt: '2026-11-26T17:15:00+02:00' }); // +8h
    const onTrack = makeTicket({ id: 't4', slaDueAt: '2026-11-27T17:15:00+02:00' }); // +32h

    const e1 = evaluateTicketSlaState(overdue, NOW_ISO, { warningLeadHours: 12 });
    const e2 = evaluateTicketSlaState(critical, NOW_ISO, { warningLeadHours: 12 });
    const e3 = evaluateTicketSlaState(warning, NOW_ISO, { warningLeadHours: 12 });
    const e4 = evaluateTicketSlaState(onTrack, NOW_ISO, { warningLeadHours: 12 });

    assert.equal(e1.bucket, 'overdue');
    assert.equal(e1.severity, 'urgent');
    assert.equal(e1.countdownLabel, 'Overdue by 1h 15m');

    assert.equal(e2.bucket, 'critical_soon');
    assert.equal(e2.severity, 'urgent');
    assert.equal(e2.countdownLabel, 'Due in 2h 30m');

    assert.equal(e3.bucket, 'warning_soon');
    assert.equal(e3.severity, 'warning');
    assert.equal(e3.countdownLabel, 'Due in 8h');

    assert.equal(e4.bucket, 'on_track');
    assert.equal(e4.isAlertable, false);
  });

  it('expands alertable window dynamically when warningLeadHours increases to 24h', () => {
    const dueIn18h = makeTicket({ id: 't18', slaDueAt: '2026-11-27T03:15:00+02:00' });
    const at12h = evaluateTicketSlaState(dueIn18h, NOW_ISO, { warningLeadHours: 12 });
    const at24h = evaluateTicketSlaState(dueIn18h, NOW_ISO, { warningLeadHours: 24 });

    assert.equal(at12h.bucket, 'on_track');
    assert.equal(at24h.bucket, 'warning_soon');
    assert.equal(at24h.isAlertable, true);
  });
});

describe('buildAutomatedSlaNotifications', () => {
  it('generates deterministic notifications without duplicates and drops resolved alerts', () => {
    const tWarning = makeTicket({
      id: 'tkt-warn',
      ticketNumber: 'NM-2026-0501',
      slaDueAt: '2026-11-26T15:15:00+02:00', // +6h
    });
    const tTrack = makeTicket({
      id: 'tkt-ok',
      ticketNumber: 'NM-2026-0502',
      slaDueAt: '2026-11-28T15:15:00+02:00', // +54h
    });
    const manualNotice: NotificationItem = {
      id: 'notif-manual',
      propertyId: 'prop-newmarket',
      title: 'Manual Notice',
      description: 'Trading hours update',
      targetRoles: ['centre_manager'],
      linkHref: '/notices',
      createdAt: NOW_ISO,
      read: false,
      severity: 'info',
    };

    const first = buildAutomatedSlaNotifications({
      tickets: [tWarning, tTrack],
      existingNotifications: [manualNotice],
      nowIso: NOW_ISO,
      propertyId: 'prop-newmarket',
      warningLeadHours: 12,
    });

    assert.equal(first.activeAlerts.length, 1);
    assert.equal(first.newlyTriggeredAlerts.length, 1);
    assert.equal(first.notifications.length, 2);
    assert.equal(
      first.notifications[0].id,
      getSlaAlertId('tkt-warn', 'warning_soon')
    );

    // Re-running with existing notifications is idempotent (no new triggers, no duplicates)
    const second = buildAutomatedSlaNotifications({
      tickets: [tWarning, tTrack],
      existingNotifications: first.notifications,
      nowIso: NOW_ISO,
      propertyId: 'prop-newmarket',
      warningLeadHours: 12,
    });
    assert.equal(second.newlyTriggeredAlerts.length, 0);
    assert.equal(second.notifications.length, 2);

    // Resolving ticket removes its automated SLA alert cleanly
    const resolvedTickets = [{ ...tWarning, status: 'resolved' as const }, tTrack];
    const third = buildAutomatedSlaNotifications({
      tickets: resolvedTickets,
      existingNotifications: second.notifications,
      nowIso: NOW_ISO,
      propertyId: 'prop-newmarket',
      warningLeadHours: 12,
    });
    assert.equal(third.activeAlerts.length, 0);
    assert.equal(third.notifications.length, 1);
    assert.equal(third.notifications[0].id, 'notif-manual');
  });

  it('preserves dismissed alert state across sweeps', () => {
    const tCrit = makeTicket({
      id: 'tkt-crit',
      slaDueAt: '2026-11-26T11:15:00+02:00', // +2h
    });
    const dismissedId = getSlaAlertId('tkt-crit', 'critical_soon');

    const res = buildAutomatedSlaNotifications({
      tickets: [tCrit],
      existingNotifications: [],
      nowIso: NOW_ISO,
      propertyId: 'prop-newmarket',
      warningLeadHours: 12,
      dismissedAlertIds: [dismissedId],
    });

    assert.equal(res.notifications[0].read, true);

    const scoped = getScopedSlaAlerts({
      user: CENTRE_MANAGER,
      tickets: [tCrit],
      propertyId: 'prop-newmarket',
      nowIso: NOW_ISO,
      warningLeadHours: 12,
      dismissedAlertIds: [dismissedId],
    });
    assert.equal(scoped.length, 0);
  });
});

describe('getScopedSlaAlerts role isolation', () => {
  it('isolates store manager alerts to their own occupancy', () => {
    const ownTicket = makeTicket({
      id: 'tkt-own',
      occupancyId: 'occ-nm-035',
      slaDueAt: '2026-11-26T14:00:00+02:00',
    });
    const peerTicket = makeTicket({
      id: 'tkt-peer',
      occupancyId: 'occ-nm-012',
      locationLabel: 'NM-012 · La-Ve Jewellery',
      slaDueAt: '2026-11-25T11:20:00+02:00',
    });

    const cmAlerts = getScopedSlaAlerts({
      user: CENTRE_MANAGER,
      tickets: [ownTicket, peerTicket],
      propertyId: 'prop-newmarket',
      nowIso: NOW_ISO,
    });
    const smAlerts = getScopedSlaAlerts({
      user: STORE_MANAGER_035,
      tickets: [ownTicket, peerTicket],
      propertyId: 'prop-newmarket',
      nowIso: NOW_ISO,
    });

    assert.equal(cmAlerts.length, 2);
    assert.equal(smAlerts.length, 1);
    assert.equal(smAlerts[0].ticket.id, 'tkt-own');
    assert.equal(formatSlaRemaining(-45, 'overdue'), 'Overdue by 45m');
  });
});
