import test from 'node:test';
import assert from 'node:assert/strict';
import { computePropertyKPIs } from './domain';
import {
  getEscalationContactsForRole,
  getRoleDashboardDescriptor,
  getUserCapabilitiesMatrix,
  partitionUsersByProvenance,
} from './profiles';
import { createInitialDemoState } from './seed-data';

test('DEMO_USERS exposes all 6 published Mall at Newmarket & precinct leaders separately from sandbox roles', () => {
  const state = createInitialDemoState();
  const { publishedLeadership, operationalSandbox } = partitionUsersByProvenance(state.users);

  assert.equal(publishedLeadership.length, 6);
  assert.equal(operationalSandbox.length, 5);

  const expectedNames = [
    'Farhaana Malahlela',
    'Sihle Makama',
    'Yvette Pheko',
    'Hennie van Staden',
    'Riaan Jonker',
    'Elmi Jonker van Renssen',
  ];

  for (const name of expectedNames) {
    const match = publishedLeadership.find((u) => u.name === name);
    assert.ok(match, `Missing published leader: ${name}`);
    assert.ok(match.phone && match.phone.length >= 10, `Missing direct phone for ${name}`);
    assert.ok(match.email.includes('@'), `Invalid email for ${name}`);
    assert.ok(match.organization, `Missing organization for ${name}`);
  }

  assert.equal(publishedLeadership.some((u) => u.name === 'Lindiwe Sithole'), false);
  assert.equal(operationalSandbox.every((u) => u.isPublishedLeader === false), true);
});

test('capability matrix enforces POPIA turnover isolation and role scope boundaries', () => {
  const state = createInitialDemoState();
  const storeMgr = state.users.find((u) => u.id === 'user-store-mgr')!;
  const marketing = state.users.find((u) => u.id === 'user-marketing')!;
  const henniesLeasing = state.users.find((u) => u.id === 'user-leasing')!;
  const finance = state.users.find((u) => u.id === 'user-finance')!;

  const smCaps = getUserCapabilitiesMatrix(storeMgr);
  const smTurnover = smCaps.find((c) => c.id === 'cap-turnover')!;
  const smTenants = smCaps.find((c) => c.id === 'cap-tenants')!;
  assert.equal(smTurnover.level, 'scoped');
  assert.equal(smTenants.level, 'scoped');

  const mktCaps = getUserCapabilitiesMatrix(marketing);
  assert.equal(mktCaps.find((c) => c.id === 'cap-turnover')?.level, 'restricted');
  assert.equal(mktCaps.find((c) => c.id === 'cap-marketing')?.level, 'full');

  const leasingCaps = getUserCapabilitiesMatrix(henniesLeasing);
  assert.equal(leasingCaps.find((c) => c.id === 'cap-leasing')?.level, 'full');
  assert.equal(leasingCaps.find((c) => c.id === 'cap-tenants')?.level, 'full');

  const finCaps = getUserCapabilitiesMatrix(finance);
  assert.equal(finCaps.find((c) => c.id === 'cap-turnover')?.level, 'full');
});

test('role dashboard descriptors adapt CTAs and metrics per leader persona', () => {
  const state = createInitialDemoState();
  const kpis = computePropertyKPIs(state, 'prop-newmarket');

  const farhaana = state.users.find((u) => u.id === 'user-centre-mgr')!;
  const hennie = state.users.find((u) => u.id === 'user-leasing')!;
  const yvette = state.users.find((u) => u.id === 'user-exhibitions')!;
  const riaan = state.users.find((u) => u.id === 'user-executive')!;

  const gmDesc = getRoleDashboardDescriptor(farhaana, kpis, 2);
  const leasingDesc = getRoleDashboardDescriptor(hennie, kpis, 2);
  const exhDesc = getRoleDashboardDescriptor(yvette, kpis, 2);
  const execDesc = getRoleDashboardDescriptor(riaan, kpis, 2);

  assert.equal(gmDesc.primaryCtaHref, '/maintenance');
  assert.equal(leasingDesc.primaryCtaHref, '/leasing');
  assert.equal(exhDesc.primaryCtaHref, '/exhibitions');
  assert.equal(execDesc.primaryCtaHref, '/reporting');

  const storeEscalations = getEscalationContactsForRole('store_manager');
  assert.ok(storeEscalations.some((c) => c.name === 'Farhaana Malahlela'));
  assert.ok(storeEscalations.some((c) => c.name === 'Hennie van Staden'));
  assert.ok(storeEscalations.some((c) => c.name === 'Yvette Pheko'));
});
