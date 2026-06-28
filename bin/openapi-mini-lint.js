#!/usr/bin/env node
import { loadSpec, lintOpenApi, formatReport } from '../src/index.js';

function help() {
  return `openapi-mini-lint\n\nTiny OpenAPI linter for common documentation quality issues.\n\nUsage:\n  openapi-mini-lint <openapi.json> [options]\n  oas-mini-lint <openapi.json> [options]\n\nOptions:\n  --format <text|json|markdown> Output format (default: text)\n  --fail-on <none|warn|error>   Exit non-zero for warnings/errors (default: none)\n  -h, --help                    Show help\n\nExamples:\n  openapi-mini-lint openapi.json\n  openapi-mini-lint openapi.json --fail-on error\n  openapi-mini-lint openapi.json --format markdown > OPENAPI_LINT.md\n`;
}
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help') || !args.length) { process.stdout.write(help()); process.exit(0); }
let file = null, format = 'text', failOn = 'none';
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--format') format = args[++i] || format;
  else if (a === '--fail-on') failOn = args[++i] || failOn;
  else if (!a.startsWith('-') && !file) file = a;
  else { console.error(`Unknown option: ${a}`); process.exit(2); }
}
if (!['text', 'json', 'markdown'].includes(format)) { console.error('Invalid --format'); process.exit(2); }
if (!['none', 'warn', 'error'].includes(failOn)) { console.error('Invalid --fail-on'); process.exit(2); }
try {
  const report = lintOpenApi(loadSpec(file));
  process.stdout.write(formatReport(report, format));
  if (failOn === 'error' && report.summary.errors) process.exit(1);
  if (failOn === 'warn' && (report.summary.errors || report.summary.warnings)) process.exit(1);
} catch (err) {
  console.error(`openapi-mini-lint: ${err.message}`);
  process.exit(1);
}
