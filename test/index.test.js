import test from 'node:test';
import assert from 'node:assert/strict';
import { lintOpenApi, formatReport } from '../src/index.js';

const good = { openapi: '3.0.0', info: { title: 'API', version: '1' }, servers: [{ url: 'https://x.test' }], paths: { '/users/{id}': { get: { operationId: 'getUser', summary: 'Get user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } } } };

test('good spec has no errors', () => {
  const report = lintOpenApi(good);
  assert.equal(report.summary.errors, 0);
});

test('detects missing basics', () => {
  const report = lintOpenApi({});
  assert.ok(report.findings.some(f => f.code === 'missing_version'));
  assert.ok(report.findings.some(f => f.code === 'missing_paths'));
});

test('detects path parameter problems', () => {
  const bad = structuredClone(good);
  bad.paths = { '/users/{id}': { get: { responses: { 200: { description: 'OK' } } } } };
  const report = lintOpenApi(bad);
  assert.ok(report.findings.some(f => f.code === 'missing_path_parameter'));
});

test('formats reports', () => {
  const report = lintOpenApi(good);
  assert.match(formatReport(report, 'text'), /OpenAPI Mini/);
  assert.match(formatReport(report, 'markdown'), /OpenAPI Mini Lint Report/);
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
});
