import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from './seed-data';
import { getUnitOccupancyMap } from './domain';
import {
  clampPan,
  clampZoom,
  computeMallUnitVisuals,
  rectToPolygonPoints,
  unitRectToPolygonPoints,
} from './mall-map-utils';

test('rectToPolygonPoints generates an 8-point chamfered polygon string', () => {
  const pts = rectToPolygonPoints(100, 200, 120, 80, 6);
  const pairs = pts.split(' ');
  assert.equal(pairs.length, 8);
  assert.equal(pairs[0], '106,200');
  assert.equal(pairs[2], '220,206');
});

test('clampZoom and clampPan constrain viewport camera within safe boundaries', () => {
  assert.equal(clampZoom(0.2), 0.75);
  assert.equal(clampZoom(5.4), 2.6);
  assert.equal(clampZoom(1.45), 1.45);
  assert.equal(clampZoom(Number.NaN), 1);

  const clamped = clampPan({ x: 2000, y: -2000 }, 1.5);
  assert.equal(clamped.x, 480);
  assert.equal(clamped.y, -330);
});

test('computeMallUnitVisuals produces 66 unit polygons and toggles occupancy, maintenance, and campaign heatmaps accurately', () => {
  const state = createInitialDemoState();
  const units = state.units.filter((u) => u.propertyId === 'prop-newmarket');
  assert.equal(units.length, 66);

  const occByUnit = getUnitOccupancyMap(state.occupancies, 'prop-newmarket');
  const retailersById = new Map(state.retailers.map((r) => [r.id, r]));
  const openTicketsByUnit = new Map<string, typeof state.tickets>();
  for (const t of state.tickets) {
    if (t.propertyId !== 'prop-newmarket' || !t.unitId) continue;
    if (t.status === 'resolved' || t.status === 'cancelled') continue;
    const list = openTicketsByUnit.get(t.unitId) ?? [];
    list.push(t);
    openTicketsByUnit.set(t.unitId, list);
  }
  const activeCampaign =
    state.campaigns.find(
      (c) => c.propertyId === 'prop-newmarket' && (c.status === 'open' || c.status === 'review')
    ) ?? null;

  const occResult = computeMallUnitVisuals({
    units,
    occByUnit,
    retailersById,
    openTicketsByUnit,
    activeCampaign,
    layer: 'occupancy',
    clockIso: state.demoClockIso,
  });
  assert.equal(occResult.visuals.length, 66);
  assert.ok(occResult.visuals.every((v) => v.polygonPoints.split(' ').length === 8));
  assert.equal(
    occResult.legend.reduce((sum, item) => sum + item.count, 0),
    66
  );

  const maintResult = computeMallUnitVisuals({
    units,
    occByUnit,
    retailersById,
    openTicketsByUnit,
    activeCampaign,
    layer: 'maintenance',
    clockIso: state.demoClockIso,
  });
  const flaggedUnits = maintResult.visuals.filter((v) => v.ticketCount > 0);
  assert.ok(flaggedUnits.length > 0);
  assert.equal(
    maintResult.legend.reduce((sum, item) => sum + item.count, 0),
    66
  );

  const campResult = computeMallUnitVisuals({
    units,
    occByUnit,
    retailersById,
    openTicketsByUnit,
    activeCampaign,
    layer: 'campaigns',
    clockIso: state.demoClockIso,
  });
  const participating = campResult.visuals.filter((v) => v.statusBucket !== 'none');
  assert.ok(participating.length > 0);
  assert.equal(
    campResult.legend.reduce((sum, item) => sum + item.count, 0),
    66
  );
});

test('unitRectToPolygonPoints applies outward offset for selection highlight rings', () => {
  const base = unitRectToPolygonPoints({ x: 50, y: 50, w: 100, h: 60, wing: 'Central Atrium' }, 0, 4);
  const expanded = unitRectToPolygonPoints({ x: 50, y: 50, w: 100, h: 60, wing: 'Central Atrium' }, 3, 4);
  assert.notEqual(base, expanded);
  assert.ok(expanded.startsWith('51,47'));
});
