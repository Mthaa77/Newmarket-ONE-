import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEWMARKET_HISTORICAL_MILESTONES,
  NEWMARKET_HISTORIC_ABSENT_BRANDS,
  NEWMARKET_MANAGEMENT_CONTACTS,
  NEWMARKET_MAP_ACCESS_CODES,
  NEWMARKET_PRECINCT_DESTINATIONS,
  NEWMARKET_PRIORITY_ANCHORS_8,
  NEWMARKET_PROPERTY_FACTS,
  NEWMARKET_PUBLIC_DIRECTORY_72,
  NEWMARKET_RECONCILIATION_LOG,
  NEWMARKET_VALIDATION_CHECKLIST,
  computeDirectoryCategoryBreakdown,
  findAnchorProfileByDossierId,
  findDossierEntryById,
} from './newmarket-dossier';

test('NEWMARKET_PUBLIC_DIRECTORY_72 maintains exact 72 dossier records with unique NM-001..NM-072 IDs', () => {
  assert.equal(NEWMARKET_PUBLIC_DIRECTORY_72.length, 72);
  assert.equal(NEWMARKET_PROPERTY_FACTS.directoryEntriesCount, 72);
  const ids = new Set(NEWMARKET_PUBLIC_DIRECTORY_72.map((entry) => entry.dossierId));
  assert.equal(ids.size, 72);
  assert.equal(NEWMARKET_PUBLIC_DIRECTORY_72[0].dossierId, 'NM-001');
  assert.equal(NEWMARKET_PUBLIC_DIRECTORY_72[71].dossierId, 'NM-072');
});

test('computeDirectoryCategoryBreakdown covers all 16 official categories and sums cleanly to 72', () => {
  const breakdown = computeDirectoryCategoryBreakdown();
  assert.equal(breakdown.length, 16);
  const totalCount = breakdown.reduce((sum, row) => sum + row.count, 0);
  assert.equal(totalCount, 72);

  const byCat = new Map(breakdown.map((row) => [row.category, row]));
  assert.equal(byCat.get('Restaurants & takeaways')?.count, 14);
  assert.equal(byCat.get('Clothing & shoes')?.count, 9);
  assert.equal(byCat.get('Health, beauty & fitness')?.count, 8);
  assert.equal(byCat.get('Technology & communications')?.count, 7);
  assert.equal(byCat.get('Speciality')?.count, 7);
  assert.equal(byCat.get('Banking & finance')?.count, 6);
});

test('priority anchors, reconciliation governance, contacts, and precinct boundaries match Master Dossier v1.1', () => {
  assert.equal(NEWMARKET_PRIORITY_ANCHORS_8.length, 8);
  assert.equal(NEWMARKET_RECONCILIATION_LOG.length, 12);
  assert.equal(NEWMARKET_HISTORIC_ABSENT_BRANDS.length, 10);
  assert.equal(NEWMARKET_MANAGEMENT_CONTACTS.length, 7);
  assert.equal(NEWMARKET_PRECINCT_DESTINATIONS.length, 9);
  assert.equal(NEWMARKET_HISTORICAL_MILESTONES.length, 7);
  assert.equal(NEWMARKET_MAP_ACCESS_CODES.length, 7);
  assert.ok(NEWMARKET_VALIDATION_CHECKLIST.some((c) => c.priority === 'P0'));
});

test('findDossierEntryById and findAnchorProfileByDossierId resolve real Newmarket records cleanly', () => {
  const checkers = findDossierEntryById('NM-042');
  assert.ok(checkers);
  assert.equal(checkers.name, 'Checkers Hyper');
  assert.equal(checkers.shopLabel, '11');

  const anchor = findAnchorProfileByDossierId('NM-042');
  assert.ok(anchor);
  assert.equal(anchor.shopLabel, 'Shop 11');

  const makro = findDossierEntryById('NM-044');
  assert.ok(makro);
  assert.equal(makro.isStandalonePrecinct, true);

  assert.equal(findDossierEntryById('UNKNOWN-999'), null);
  assert.equal(findAnchorProfileByDossierId(null), null);
});
