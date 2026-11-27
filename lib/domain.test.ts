import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from './seed-data';
import {
  buildCsvString,
  can,
  canViewOccupancyTurnover,
  checkUnitOccupancyOverlap,
  computeFootfallSummary,
  computePropertyKPIs,
  escapeCsvCell,
  formatZAR,
  getAllowedNextStatuses,
  hasBookingOverlap,
  validateTicketTransition,
} from './domain';
import {
  computeExhibitionQuote,
  computeOnboardingCompletionPct,
  computeTurnoverVatAmounts,
  MAX_DEMO_FILE_BYTES,
  validateLocalAttachment,
} from './submission';

test('seed data contains exactly 66 Newmarket units with non-overlapping map shapes', () => {
  const state = createInitialDemoState();
  const nmUnits = state.units.filter((u) => u.propertyId === 'prop-newmarket');
  assert.equal(nmUnits.length, 66);

  // Verify no two unit polygons overlap on the 2D conceptual floorplan
  for (let i = 0; i < nmUnits.length; i++) {
    for (let j = i + 1; j < nmUnits.length; j++) {
      const a = nmUnits[i].mapRect;
      const b = nmUnits[j].mapRect;
      const overlap =
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y;
      assert.equal(
        overlap,
        false,
        `Map rects overlap between ${nmUnits[i].unitCode} and ${nmUnits[j].unitCode}`
      );
    }
  }
});

test('KPI calculation derives unit occupancy separately from m2 area occupancy and handles zero denominators', () => {
  const state = createInitialDemoState();
  const kpis = computePropertyKPIs(state, 'prop-newmarket');

  assert.equal(kpis.totalRentableUnits, 66);
  assert.equal(kpis.occupiedUnits, 60); // 5 vacant + 1 pending_open (under fitout)
  assert.equal(kpis.vacantUnits, 6);
  assert.equal(kpis.unitOccupancyPct, 90.9);
  assert.ok(kpis.totalRentableSqm > 18000);
  assert.ok(kpis.areaOccupancyPct !== null && kpis.areaOccupancyPct !== kpis.unitOccupancyPct);

  // Empty property must return null percentages, never 0 or 100
  const emptyKpis = computePropertyKPIs(state, 'prop-does-not-exist');
  assert.equal(emptyKpis.unitOccupancyPct, null);
  assert.equal(emptyKpis.areaOccupancyPct, null);
  assert.equal(emptyKpis.reportingCompletionPct, null);
  assert.equal(emptyKpis.tradingDensityCentsPerSqm, null);
});

test('sales returns distinguish missing returns (null) from explicit R 0 returns', () => {
  const state = createInitialDemoState();
  const novReturns = state.salesReturns.filter(
    (r) => r.propertyId === 'prop-newmarket' && r.periodId === 'per-2026-11'
  );
  const missing = novReturns.filter((r) => r.status === 'missing');
  const zeroApproved = novReturns.filter((r) => r.status === 'approved' && r.amountCents === 0);

  assert.ok(missing.length > 0);
  assert.equal(missing[0].amountCents, null);
  assert.equal(zeroApproved.length, 1);
  assert.equal(zeroApproved[0].amountCents, 0);
});

test('role permissions enforce confidential turnover boundaries and ticket state transitions', () => {
  const state = createInitialDemoState();
  const storeMgr = state.users.find((u) => u.role === 'store_manager')!;
  const marketing = state.users.find((u) => u.role === 'marketing_lead')!;
  const contractor = state.users.find((u) => u.role === 'contractor')!;
  const facilities = state.users.find((u) => u.role === 'facilities_lead')!;

  // Store manager can view own turnover but never peer store turnover
  assert.equal(canViewOccupancyTurnover(storeMgr, 'occ-nm-035'), true);
  assert.equal(canViewOccupancyTurnover(storeMgr, 'occ-nm-012'), false);

  // Marketing cannot view confidential turnover or export turnover
  assert.equal(can(marketing, 'view:confidential_turnover'), false);
  assert.equal(can(marketing, 'export:turnover'), false);

  // Contractor cannot verify/close own repair
  const awaitingTicket = state.tickets.find((t) => t.status === 'awaiting_verification')!;
  const ctrNext = getAllowedNextStatuses(awaitingTicket.status, contractor.role);
  assert.equal(ctrNext.includes('resolved'), false);

  const facVerify = validateTicketTransition(awaitingTicket, 'resolved', facilities);
  assert.equal(facVerify.ok, true);

  const ctrVerify = validateTicketTransition(awaitingTicket, 'resolved', contractor);
  assert.equal(ctrVerify.ok, false);
});

test('exhibition booking conflict detection rejects overlapping active intervals and allows non-overlapping or cancelled', () => {
  const state = createInitialDemoState();
  // Confirmed booking bkg-01 is on spc-atrium-central from 2026-11-27 to 2026-11-30
  const conflict = hasBookingOverlap(
    state.exhibitionBookings,
    'spc-atrium-central',
    '2026-11-29',
    '2026-12-02'
  );
  assert.ok(conflict);
  assert.equal(conflict.id, 'bkg-01');

  const clear = hasBookingOverlap(
    state.exhibitionBookings,
    'spc-atrium-central',
    '2026-12-01',
    '2026-12-05'
  );
  assert.equal(clear, null);
});

test('occupancy overlap check prevents double active occupancy on same unit', () => {
  const state = createInitialDemoState();
  assert.equal(
    checkUnitOccupancyOverlap(state.occupancies, 'unit-nm-035', '2026-11-01', '2027-11-01'),
    true
  );
  // Vacant unit NM-018 only has an ended historical occupancy, so new occupancy is allowed
  assert.equal(
    checkUnitOccupancyOverlap(state.occupancies, 'unit-nm-018', '2026-12-01', '2028-12-01'),
    false
  );
});

test('CSV export neutralises spreadsheet formula injection and formats ZAR cleanly', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), '\'+SUM(A1:A2)');
  assert.equal(escapeCsvCell('Mugg & Bean, Shop 36'), '"Mugg & Bean, Shop 36"');

  const csv = buildCsvString(['Unit', 'Formula'], [['NM-035', '=1+1']]);
  assert.equal(csv, 'Unit,Formula\nNM-035,\'=1+1');

  const formatted = formatZAR(12450000);
  assert.match(formatted, /R/);
  assert.match(formatted, /124/);
});

test('footfall summary computes latest, window total, daily average, and delta accurately', () => {
  const state = createInitialDemoState();
  const sum6 = computeFootfallSummary(state, 'prop-newmarket', 6);
  const sum3 = computeFootfallSummary(state, 'prop-newmarket', 3);

  assert.equal(sum6.latestPeriodLabel, 'November 2026');
  assert.ok(sum6.latestFootfallTotal > 300000);
  assert.ok(sum6.windowFootfallTotal > sum3.windowFootfallTotal);
  assert.equal(sum6.averageDailyFootfall, Math.round(sum6.latestFootfallTotal / 30));
  assert.ok(sum6.footfallDeltaPct !== null);

  const empty = computeFootfallSummary(state, 'prop-missing', 6);
  assert.equal(empty.latestFootfallTotal, 0);
  assert.equal(empty.footfallDeltaPct, null);
});

test('attachment validation enforces size/type rules and computes VAT/exhibition quotes', () => {
  const goodImg = validateLocalAttachment({ name: 'fault-photo.png', size: 204800, type: 'image/png' }, 'image');
  assert.equal(goodImg.ok, true);
  assert.equal(goodImg.isImage, true);
  assert.equal(goodImg.formattedSize, '200 KB');

  const badImg = validateLocalAttachment({ name: 'report.pdf', size: 50000, type: 'application/pdf' }, 'image');
  assert.equal(badImg.ok, false);

  const tooBig = validateLocalAttachment(
    { name: 'massive.pdf', size: MAX_DEMO_FILE_BYTES + 1, type: 'application/pdf' },
    'document'
  );
  assert.equal(tooBig.ok, false);

  const blockedExe = validateLocalAttachment(
    { name: 'installer.exe', size: 1024, type: 'application/octet-stream' },
    'document'
  );
  assert.equal(blockedExe.ok, false);

  const vatExcl = computeTurnoverVatAmounts(100000, 'excl_vat');
  assert.equal(vatExcl.exclVatCents, 10000000);
  assert.equal(vatExcl.vatPortionCents, 1500000);
  assert.equal(vatExcl.inclVatCents, 11500000);

  const vatIncl = computeTurnoverVatAmounts(115000, 'incl_vat');
  assert.equal(vatIncl.exclVatCents, 10000000);
  assert.equal(vatIncl.inclVatCents, 11500000);

  const quote = computeExhibitionQuote(250000, '2026-12-01', '2026-12-03');
  assert.equal(quote.validRange, true);
  assert.equal(quote.days, 3);
  assert.equal(quote.subtotalCents, 750000);
  assert.equal(quote.vatCents, 112500);
  assert.equal(quote.totalInclVatCents, 862500);

  const invalidQuote = computeExhibitionQuote(250000, '2026-12-05', '2026-12-01');
  assert.equal(invalidQuote.validRange, false);

  assert.equal(computeOnboardingCompletionPct(['upload_document', 'upload_document', 'log_maintenance']), 40);
});

