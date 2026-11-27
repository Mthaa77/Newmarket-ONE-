import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BLUEPRINT_ID_REGEX,
  BLUEPRINT_LIMITS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  clampText,
  isValidBlueprintId,
  resolveInitialRoleForEmail,
  sanitizeId,
  sanitizeTags,
} from './lib/blueprint-constraints';

const rulesText = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { properties: Record<string, { maxLength?: number; pattern?: string }> }>;
  firestore: Record<string, unknown>;
};

test('firestore.rules enforces global default-deny catch-all and email verification', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.ok(rulesText.includes(BOOTSTRAPPED_ADMIN_EMAIL));
});

test('firestore.rules has matching rule blocks for every collection in firebase-blueprint.json', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/admins/{userId}']);
  assert.ok(blueprint.firestore['/workspaces/{workspaceId}']);
  assert.ok(blueprint.firestore['/workspaces/{workspaceId}/operations/{operationId}']);

  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/admins\/\{userId\}/);
  assert.match(rulesText, /match \/workspaces\/\{workspaceId\}/);
  assert.match(rulesText, /match \/operations\/\{operationId\}/);
});

test('firestore.rules avoids get()/exists() inside allow list and validates parent ownership on subcollections', () => {
  const listLines = rulesText.split('\n').filter((l) => l.includes('allow list:'));
  assert.equal(listLines.length, 4);
  for (const line of listLines) {
    assert.equal(line.includes('get('), false, `allow list must not call get(): ${line}`);
    assert.equal(line.includes('exists('), false, `allow list must not call exists(): ${line}`);
    assert.equal(line.includes('isAdmin('), false, `allow list must not call isAdmin() with exists(): ${line}`);
  }
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/workspaces\/\$\(workspaceId\)\)/);
  assert.match(rulesText, /get\(\/databases\/\$\(database\)\/documents\/workspaces\/\$\(workspaceId\)\)\.data\.ownerId == request\.auth\.uid/);
});

test('blueprint constraints stay synchronized with firebase-blueprint.json and sanitize dirty inputs', () => {
  assert.equal(blueprint.entities.WorkspaceOperation.properties.title.maxLength, BLUEPRINT_LIMITS.titleMax);
  assert.equal(blueprint.entities.WorkspaceOperation.properties.summary.maxLength, BLUEPRINT_LIMITS.summaryMax);
  assert.equal(
    blueprint.entities.UserProfile.properties.uid.pattern,
    '^[a-zA-Z0-9_\\-]+$'
  );
  assert.equal(BLUEPRINT_ID_REGEX.test('uid_123-abc'), true);
  assert.equal(BLUEPRINT_ID_REGEX.test('bad/id$1'), false);
  assert.equal(isValidBlueprintId('x'.repeat(129)), false);
  assert.equal(sanitizeId('bad/id$1!'), 'bad_id_1_');
  assert.equal(clampText('  ' + 'a'.repeat(600), BLUEPRINT_LIMITS.summaryMax).length, BLUEPRINT_LIMITS.summaryMax);
  assert.equal(sanitizeTags(['1', '2', '3', '4', '5', '6', '7', '8']).length, 6);
  assert.equal(resolveInitialRoleForEmail(BOOTSTRAPPED_ADMIN_EMAIL), 'centre_manager');
  assert.equal(resolveInitialRoleForEmail('retailer@example.com'), 'store_manager');
});
