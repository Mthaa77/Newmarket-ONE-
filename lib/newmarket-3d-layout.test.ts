import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from './seed-data';
import {
  CONTEXT_PADS,
  ENTRANCE_MARKERS,
  generateParkingStalls,
  mapUnitsToNewmarket3DSlots,
  NEWMARKET_BLUEPRINT_SLOTS,
  ROAD_SEGMENTS,
} from './newmarket-3d-layout';

test('NEWMARKET_BLUEPRINT_SLOTS matches all 66 Newmarket units without missing anchors or kiosks', () => {
  assert.equal(NEWMARKET_BLUEPRINT_SLOTS.length, 66);

  const state = createInitialDemoState();
  const nmVisuals = state.units
    .filter((u) => u.propertyId === 'prop-newmarket')
    .map((unit) => ({ unit, colorHex: '#2E8B6E', label: unit.unitCode }));

  const mapped = mapUnitsToNewmarket3DSlots(nmVisuals, 'prop-newmarket');
  assert.equal(mapped.length, 66);

  const uniqueSlotIds = new Set(mapped.map((m) => m.slot.slotId));
  assert.equal(uniqueSlotIds.size, 66);

  const uniqueUnitIds = new Set(mapped.map((m) => m.visual.unit.id));
  assert.equal(uniqueUnitIds.size, 66);

  // Verify flagship reference brands appear on key anchor slots
  const brandBadges = new Set(mapped.map((m) => m.slot.brandBadge).filter(Boolean));
  assert.ok(brandBadges.has('Checkers Hyper'));
  assert.ok(brandBadges.has('Builders Warehouse'));
  assert.ok(brandBadges.has('Outdoor Warehouse'));
  assert.ok(brandBadges.has('Mr Price Home'));
  assert.ok(brandBadges.has('Dis-Chem'));
  assert.ok(brandBadges.has("Food Lover's"));
  assert.ok(brandBadges.has('Virgin Active'));
});

test('Entrance markers A-H, roads, and context pads cover the complete site layout', () => {
  assert.deepEqual(
    ENTRANCE_MARKERS.map((m) => m.code),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  );
  assert.ok(ROAD_SEGMENTS.length >= 6);
  const contextIds = new Set(CONTEXT_PADS.map((p) => p.id));
  assert.ok(contextIds.has('pad-makro'));
  assert.ok(contextIds.has('pad-pegasus'));
  assert.ok(contextIds.has('pad-nupay'));
  assert.ok(contextIds.has('pad-hospital'));
});

test('Parking bay generator produces valid finite stalls across the crescent', () => {
  const stalls = generateParkingStalls();
  assert.ok(stalls.length >= 180, `Expected >= 180 stall dividers, got ${stalls.length}`);
  for (const s of stalls) {
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z) && Number.isFinite(s.rotY));
    assert.ok(s.len > 0.5);
  }
});

test('Fallback mapping handles non-Newmarket portfolio properties cleanly', () => {
  const state = createInitialDemoState();
  const acVisuals = state.units
    .filter((u) => u.propertyId === 'prop-alberton-crossing')
    .map((unit) => ({ unit, colorHex: '#475569', label: unit.unitCode }));

  const mapped = mapUnitsToNewmarket3DSlots(acVisuals, 'prop-alberton-crossing');
  assert.equal(mapped.length, acVisuals.length);
  for (const m of mapped) {
    assert.ok(m.slot.w > 0 && m.slot.d > 0);
  }
});
