import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('CLI emits valid JSON', () => {
  const r = spawnSync(process.execPath, ['bin/openapi-mini-lint.js', 'examples/bad.json', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(JSON.parse(r.stdout).summary.errors >= 1);
});

test('CLI fails on errors', () => {
  const r = spawnSync(process.execPath, ['bin/openapi-mini-lint.js', 'examples/bad.json', '--fail-on', 'error'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
});
