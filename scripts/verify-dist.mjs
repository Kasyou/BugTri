#!/usr/bin/env node
/**
 * Post-build sanity check for the MV3 bundle:
 *  - dist/manifest.json exists and parses as valid JSON
 *  - permissions are EXACTLY ["activeTab", "storage", "sidePanel"]
 *  - no host permissions / content scripts / externally_connectable
 *  - every file referenced by manifest.json exists in dist/
 *  - every local script/stylesheet/icon referenced by dist/index.html exists
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const REQUIRED_PERMISSIONS = ['activeTab', 'storage', 'sidePanel'];
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

function isInsideDist(target) {
  const resolved = resolve(target);
  return resolved === DIST || resolved.startsWith(DIST + '\\') || resolved.startsWith(DIST + '/');
}

function checkDistFile(relativePath, label) {
  if (typeof relativePath !== 'string' || relativePath.trim() === '') {
    errors.push(`${label}: expected a non-empty path`);
    return;
  }
  if (/^[a-z]+:/i.test(relativePath) || relativePath.startsWith('//')) {
    errors.push(`${label}: remote URL is not allowed (${relativePath})`);
    return;
  }
  const target = resolve(DIST, relativePath.replace(/^\.?\//, ''));
  if (!isInsideDist(target)) {
    errors.push(`${label}: path escapes dist/ (${relativePath})`);
    return;
  }
  if (!existsSync(target) || !statSync(target).isFile()) {
    errors.push(`${label}: referenced file is missing in dist/ (${relativePath})`);
  }
}

const manifestPath = join(DIST, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('[verify-dist] FAIL: dist/manifest.json does not exist. Run `npm run build` first.');
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (error) {
  console.error(`[verify-dist] FAIL: dist/manifest.json is not valid JSON: ${error.message}`);
  process.exit(1);
}

check(manifest.manifest_version === 3, 'manifest_version must be 3');
check(typeof manifest.name === 'string' && manifest.name.length > 0, 'name must be a non-empty string');
check(typeof manifest.version === 'string' && /^\d+(\.\d+){0,3}$/.test(manifest.version), 'version must be valid');

check(Array.isArray(manifest.permissions), 'permissions must be an array');
const permissions = Array.isArray(manifest.permissions) ? manifest.permissions : [];
check(
  permissions.length === REQUIRED_PERMISSIONS.length &&
    REQUIRED_PERMISSIONS.every((permission) => permissions.includes(permission)),
  `permissions must be exactly ${JSON.stringify(REQUIRED_PERMISSIONS)}; got ${JSON.stringify(permissions)}`,
);

for (const forbidden of [
  'host_permissions',
  'optional_host_permissions',
  'optional_permissions',
  'content_scripts',
  'externally_connectable',
  'web_accessible_resources',
  'declarative_net_request',
  'chrome_url_overrides',
]) {
  check(!(forbidden in manifest), `manifest must not contain "${forbidden}"`);
}

check(manifest.background && typeof manifest.background.service_worker === 'string', 'background.service_worker is required');
check(manifest.side_panel && typeof manifest.side_panel.default_path === 'string', 'side_panel.default_path is required');
check(manifest.action && typeof manifest.action === 'object', 'action is required');
check(manifest.action?.default_title, 'action.default_title is recommended/required for this build');

let referencedFiles = 0;
function checkManifestRef(path, label) {
  referencedFiles += 1;
  checkDistFile(path, label);
}

if (manifest.background?.service_worker) {
  checkManifestRef(manifest.background.service_worker, 'background.service_worker');
}
if (manifest.side_panel?.default_path) {
  checkManifestRef(manifest.side_panel.default_path, 'side_panel.default_path');
}
for (const [key, iconPath] of Object.entries(manifest.icons ?? {})) {
  checkManifestRef(iconPath, `icons.${key}`);
}
for (const [key, iconPath] of Object.entries(manifest.action?.default_icon ?? {})) {
  checkManifestRef(iconPath, `action.default_icon.${key}`);
}
if (manifest.action?.default_popup) checkManifestRef(manifest.action.default_popup, 'action.default_popup');
if (manifest.options_page) checkManifestRef(manifest.options_page, 'options_page');
if (manifest.options_ui?.page) checkManifestRef(manifest.options_ui.page, 'options_ui.page');

// Verify local assets referenced by the side panel HTML.
const htmlPath = join(DIST, 'index.html');
if (!existsSync(htmlPath)) {
  errors.push('dist/index.html is missing');
} else {
  const html = readFileSync(htmlPath, 'utf8');
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]);
  for (const ref of refs) {
    if (/^(?:data:|https?:|mailto:|#)/i.test(ref)) continue;
    checkDistFile(ref.split(/[?#]/)[0], 'index.html asset');
  }
  check(refs.some((ref) => /assets\/index-.*\.js$/.test(ref)), 'index.html should reference a built JS bundle');
}

if (errors.length > 0) {
  console.error('[verify-dist] FAIL:');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `[verify-dist] OK: dist/manifest.json (Manifest V3 v${manifest.version}), permissions ${JSON.stringify(permissions)}, ${referencedFiles} manifest references + index.html assets present.`,
);
