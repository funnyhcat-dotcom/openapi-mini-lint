import fs from 'node:fs';

export function loadSpec(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function lintOpenApi(spec, options = {}) {
  const findings = [];
  if (!spec.openapi && !spec.swagger) findings.push(err('missing_version', '$', 'Missing openapi/swagger version.'));
  if (!spec.info?.title) findings.push(err('missing_info_title', '$.info', 'Missing info.title.'));
  if (!spec.info?.version) findings.push(err('missing_info_version', '$.info', 'Missing info.version.'));
  if (!spec.paths || !Object.keys(spec.paths).length) findings.push(err('missing_paths', '$.paths', 'No paths defined.'));
  if (!Array.isArray(spec.servers) && spec.openapi) findings.push(warn('missing_servers', '$.servers', 'No servers array defined.'));

  for (const [path, item] of Object.entries(spec.paths || {})) {
    if (!path.startsWith('/')) findings.push(err('path_without_slash', `$.paths.${path}`, 'Path should start with /.'));
    const pathParams = [...path.matchAll(/\{([^}]+)\}/g)].map(m => m[1]);
    for (const method of Object.keys(item || {})) {
      if (!HTTP_METHODS.has(method.toLowerCase())) continue;
      const op = item[method];
      const loc = `$.paths.${path}.${method}`;
      if (!op.summary && !op.description) findings.push(warn('missing_operation_summary', loc, 'Operation should have summary or description.'));
      if (!op.operationId) findings.push(warn('missing_operation_id', loc, 'Operation should have operationId.'));
      if (!op.responses || !Object.keys(op.responses).length) findings.push(err('missing_responses', loc, 'Operation has no responses.'));
      else if (!hasSuccessResponse(op.responses)) findings.push(warn('missing_success_response', `${loc}.responses`, 'Operation has no 2xx response.'));
      for (const param of pathParams) {
        const defined = [...(item.parameters || []), ...(op.parameters || [])].some(p => p.name === param && p.in === 'path' && p.required === true);
        if (!defined) findings.push(err('missing_path_parameter', loc, `Path parameter {${param}} is not defined as required path parameter.`));
      }
      for (const p of [...(item.parameters || []), ...(op.parameters || [])]) {
        if (p.in === 'path' && p.required !== true) findings.push(err('path_parameter_not_required', loc, `Path parameter ${p.name} must have required: true.`));
        if (!p.schema && !p.content) findings.push(warn('parameter_without_schema', loc, `Parameter ${p.name || '?'} has no schema/content.`));
      }
      if (op.requestBody) checkContent(op.requestBody.content, `${loc}.requestBody.content`, findings);
      for (const [code, response] of Object.entries(op.responses || {})) checkContent(response.content, `${loc}.responses.${code}.content`, findings, true);
    }
  }
  return { findings, summary: { errors: findings.filter(f => f.level === 'error').length, warnings: findings.filter(f => f.level === 'warning').length }, passed: findings.filter(f => f.level === 'error').length === 0 };
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace']);
function hasSuccessResponse(responses) { return Object.keys(responses).some(c => /^2\d\d$/.test(c)); }
function err(code, path, message) { return { level: 'error', code, path, message }; }
function warn(code, path, message) { return { level: 'warning', code, path, message }; }

function checkContent(content, loc, findings, allowEmpty = false) {
  if (!content) return;
  const json = content['application/json'];
  if (!json && !allowEmpty) findings.push(warn('missing_json_content', loc, 'No application/json media type.'));
  for (const [type, media] of Object.entries(content)) {
    if (!media.schema) findings.push(warn('media_without_schema', `${loc}.${type}`, 'Media type has no schema.'));
  }
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`;
  if (format === 'markdown') {
    const lines = ['# OpenAPI Mini Lint Report', '', `Summary: ${report.summary.errors} errors, ${report.summary.warnings} warnings`, ''];
    if (!report.findings.length) lines.push('✅ OpenAPI spec looks good.');
    for (const f of report.findings) lines.push(`- **${f.level}** \`${f.code}\` at \`${f.path}\`: ${f.message}`);
    return `${lines.join('\n')}\n`;
  }
  const lines = [`OpenAPI Mini Lint: ${report.summary.errors} errors, ${report.summary.warnings} warnings`];
  if (!report.findings.length) lines.push('✓ OpenAPI spec looks good.');
  for (const f of report.findings) lines.push(`${f.level === 'error' ? '✖' : '~'} ${f.level} ${f.code} at ${f.path} — ${f.message}`);
  return `${lines.join('\n')}\n`;
}
