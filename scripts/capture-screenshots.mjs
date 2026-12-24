#!/usr/bin/env node
/**
 * Capture the three README showcase screenshots with playwright-core.
 *
 * - Serves the production build (`dist/`) from a throwaway local HTTP server
 *   bound to 127.0.0.1 on an ephemeral port.
 * - Launches headless Chromium from an already-installed browser (Chrome
 *   channel -> Edge channel -> cached Playwright Chromium); it never downloads
 *   browser binaries.
 * - Fails on any console error, uncaught page error or external network
 *   request so the screenshots can never hide a runtime regression.
 * - Writes three Retina PNGs (1440x900 viewport, DPR 2) to docs/screenshots/.
 *
 * Usage: npm run build && npm run screenshots
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SCREENSHOT_DIR = path.join(ROOT, 'docs', 'screenshots');

const VIEWPORT = { width: 1440, height: 900 };
const DEVICE_SCALE_FACTOR = 2;
const MIN_SCREENSHOT_BYTES = 10 * 1024;

const SCREENSHOTS = [
  { name: '01-workspace-zh.png' },
  { name: '02-phrases-en.png' },
  { name: '03-output-ja.png' },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const LOCALE_BUTTON_LABELS = { zh: '中文', en: 'English', ja: '日本語' };
const HTML_LANG = { zh: 'zh-CN', en: 'en', ja: 'ja' };

const ZH_ENV = {
  url: 'https://orders.example.test/orders/ORD-20481',
  pageTitle: '订单管理 — Order Console',
  os: 'Windows 11',
  browser: 'Chrome 131.0',
  language: 'zh-CN',
  timezone: 'Asia/Shanghai',
  viewport: '1440 × 900',
  timestamp: '2026-12-24T10:42:18+08:00',
};

const ZH_REPORT = {
  title: '3-D Secure 验证超时后，订单仍显示「支付失败」且无法重新发起支付',
  severity: 'critical',
  frequency: 'always',
  steps: [
    '打开订单管理页面，进入订单 #ORD-20481 的详情',
    '在支付卡片中查看 3-D Secure 状态，等待验证超时',
    '点击「重试付款」并刷新订单详情页',
  ],
  expected: '3-D Secure 超时后应返回可重试提示，重新发起支付后订单状态更新为「已支付」。',
  actual: '支付卡片持续显示「支付失败 / 決済に失敗しました (timeout)」，订单仍停留在未支付状态。',
  notes: '客户姓名、邮箱与电话等个人信息已用马赛克遮挡。',
};

const EN_ENV = {
  url: 'https://orders.example.test/orders/ORD-20481',
  pageTitle: 'Order Console — Orders',
  os: 'Windows 11',
  browser: 'Chrome 131.0',
  language: 'en-US',
  timezone: 'UTC',
  viewport: '1440 × 900',
  timestamp: '2026-12-24T02:42:18Z',
};

const EN_REPORT = {
  title: 'After 3-D Secure times out, order #ORD-20481 stays "Payment failed" and cannot be retried',
  severity: 'critical',
  frequency: 'always',
  steps: [
    'Open the Order Console and select order #ORD-20481.',
    'Wait for the 3-D Secure check in the Payment card to time out.',
    'Click "Retry payment" and reload the order details.',
  ],
  expected: 'After the timeout the order should allow a retry and update to "Paid" once payment succeeds.',
  actual: 'The Payment card keeps showing "Payment failed", and the order stays unpaid after retrying.',
  notes: 'Customer name, email and phone are masked with mosaic before sharing.',
};

const JA_ENV = {
  url: 'https://orders.example.test/orders/ORD-20481',
  pageTitle: '注文管理 — Order Console',
  os: 'Windows 11',
  browser: 'Chrome 131.0',
  language: 'ja-JP',
  timezone: 'Asia/Tokyo',
  viewport: '1440 × 900',
  timestamp: '2026-12-24T10:42:18+09:00',
};

const JA_REPORT = {
  title: '3-D Secure の認証がタイムアウトすると、決済失敗のまま再決済できない',
  severity: 'critical',
  frequency: 'always',
  steps: [
    '注文管理画面で注文 #ORD-20481 の詳細を開く',
    '支払いカードの 3-D Secure 認証がタイムアウトするまで待つ',
    '「再決済」をクリックし、注文詳細を再読み込みする',
  ],
  expected: '認証タイムアウト後は再試行でき、決済完了後に注文ステータスが「支払い済み」に更新される。',
  actual: '支払いカードに「決済に失敗しました (timeout)」が表示されたままとなり、注文は未払いのまま残る。',
  notes: '',
};

/* ------------------------------ Static server ------------------------------ */

async function handleStaticRequest(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    const requestUrl = new URL(req.url || '/', 'http://127.0.0.1');
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const relativePath = pathname.replace(/^\/+/, '');
  const filePath = path.resolve(DIST, relativePath);
  if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let fileStat;
  try {
    fileStat = await stat(filePath);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  if (!fileStat.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fileStat.size,
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

async function startStaticServer() {
  const server = createServer((req, res) => {
    handleStaticRequest(req, res).catch(() => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to resolve the local server port.');
  }

  return {
    origin: `http://127.0.0.1:${address.port}`,
    async close() {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

/* ------------------------------ Browser launch ----------------------------- */

function listSubdirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function findCachedChromium() {
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (!process.env.LOCALAPPDATA || !existsSync(base)) return [];

  let entries;
  try {
    entries = readdirSync(base, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirNames = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const versionOf = (name) => {
    const match = /-(\d+)$/.exec(name);
    return match ? Number(match[1]) : 0;
  };
  const candidates = [];

  const fullDirs = dirNames
    .filter((name) => /^chromium-\d+$/.test(name))
    .sort((a, b) => versionOf(b) - versionOf(a));
  for (const dirName of fullDirs) {
    const top = path.join(base, dirName);
    const subdirs = listSubdirs(top).sort((a, b) => {
      const rank = (name) => (/^chrome-win(64)?$/.test(name) ? 0 : /^chrome-(linux|mac)/.test(name) ? 1 : 2);
      return rank(a) - rank(b);
    });
    for (const sub of subdirs) {
      if (sub.startsWith('chrome-win')) {
        const exe = path.join(top, sub, 'chrome.exe');
        if (existsSync(exe)) candidates.push(exe);
      } else if (sub.startsWith('chrome-linux')) {
        const exe = path.join(top, sub, 'chrome');
        if (existsSync(exe)) candidates.push(exe);
      } else if (sub.startsWith('chrome-mac')) {
        for (const exeName of ['Chromium', 'Google Chrome for Testing']) {
          const exe = path.join(top, sub, exeName);
          if (existsSync(exe)) candidates.push(exe);
        }
      }
    }
  }

  const shellDirs = dirNames
    .filter((name) => /^chromium_headless_shell-\d+$/.test(name))
    .sort((a, b) => versionOf(b) - versionOf(a));
  for (const dirName of shellDirs) {
    const top = path.join(base, dirName);
    const subdirs = listSubdirs(top).sort((a, b) => {
      const rank = (name) => {
        if (/^chrome-win(64)?$/.test(name)) return 0;
        if (/^chrome-headless-shell-win/.test(name)) return 1;
        if (/^chrome-(headless-shell-)?linux/.test(name)) return 2;
        return 3;
      };
      return rank(a) - rank(b);
    });
    for (const sub of subdirs) {
      const exeNames = sub.includes('win')
        ? ['headless_shell.exe', 'chrome-headless-shell.exe']
        : ['headless_shell', 'chrome-headless-shell'];
      for (const exeName of exeNames) {
        const exe = path.join(top, sub, exeName);
        if (existsSync(exe) && !candidates.includes(exe)) candidates.push(exe);
      }
    }
  }

  return candidates;
}

async function launchBrowser() {
  const attempts = [
    { label: 'Chrome channel', options: { channel: 'chrome' } },
    { label: 'Edge channel', options: { channel: 'msedge' } },
  ];
  for (const executablePath of findCachedChromium()) {
    attempts.push({ label: `cached Chromium (${executablePath})`, options: { executablePath } });
  }

  const failures = [];
  for (const attempt of attempts) {
    try {
      const browser = await chromium.launch({ headless: true, ...attempt.options });
      console.log(`[screenshots] Launched headless Chromium via ${attempt.label}`);
      return browser;
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
      failures.push(`${attempt.label}: ${message}`);
    }
  }

  throw new Error(
    `Unable to launch a headless Chromium browser. Install Chrome or Edge, or a cached Playwright Chromium.\nTried:\n  - ${failures.join('\n  - ')}`,
  );
}

/* ---------------------------- Runtime guards ------------------------------ */

const violations = [];

function guardPage(page) {
  page.on('console', (message) => {
    if (message.type() === 'error') {
      violations.push(`console error: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => {
    violations.push(`uncaught page error: ${error.message}`);
  });
}

function attachRuntimeGuards(context, origin) {
  context.on('page', guardPage);
  context.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      violations.push(`external request: ${url}`);
    }
  });
}

function assertNoViolations(stage) {
  if (violations.length === 0) return;
  const details = [...new Set(violations)].join('\n  - ');
  violations.length = 0;
  throw new Error(`[screenshots] Browser runtime error detected during ${stage}:\n  - ${details}`);
}

/* ------------------------------ App helpers -------------------------------- */

async function openApp(browser, origin, { locale, timezoneId }) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
    locale,
    timezoneId,
    colorScheme: 'light',
  });
  attachRuntimeGuards(context, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(`${origin}/`, { waitUntil: 'load' });
  await page.locator('#screenshot-heading').waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  assertNoViolations(`loading app (${locale})`);
  return { context, page };
}

async function switchUiLocale(page, locale) {
  const label = LOCALE_BUTTON_LABELS[locale];
  await page.locator('.locale-button', { hasText: label }).click();
  await page.waitForFunction(
    ({ expectedLabel, expectedLang }) => {
      const active = document.querySelector('.locale-button.is-active');
      return (
        Boolean(active) &&
        active.textContent?.trim() === expectedLabel &&
        document.documentElement.lang === expectedLang
      );
    },
    { expectedLabel: label, expectedLang: HTML_LANG[locale] },
  );
}

async function loadSampleScreenshot(page) {
  await page.getByRole('button', { name: '载入示例截图', exact: true }).click();
  const canvas = page.locator('.annotator-canvas');
  await canvas.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const element = document.querySelector('.annotator-canvas');
    return Boolean(element && element.width === 1280 && element.height === 800);
  });
}

async function fillReport(page, report) {
  await page.locator('#bug-title').fill(report.title);
  await page.locator('#bug-severity').selectOption(report.severity);
  await page.locator('#bug-frequency').selectOption(report.frequency);

  const targetSteps = report.steps.length;
  while ((await page.locator('.step-input').count()) < targetSteps) {
    const before = await page.locator('.step-input').count();
    await page.locator('.add-step').click();
    await page.waitForFunction(
      (expected) => document.querySelectorAll('.step-input').length >= expected,
      before + 1,
    );
  }
  for (let index = 0; index < targetSteps; index += 1) {
    await page.locator('.step-input').nth(index).fill(report.steps[index]);
  }

  await page.locator('#bug-expected').fill(report.expected);
  await page.locator('#bug-actual').fill(report.actual);
  await page.locator('#bug-notes').fill(report.notes);
}

async function fillEnvironment(page, environment) {
  for (const [key, value] of Object.entries(environment)) {
    await page.locator(`#env-${key}`).fill(value);
  }
}

async function waitForSaved(page) {
  await page.waitForTimeout(500);
  await page.locator('.save-pill.status-saved').waitFor({ state: 'visible', timeout: 5_000 });
}

/**
 * Align the 1280x800 canvas just below the sticky header so every normalized
 * point between 0.4 and 0.7 is inside the viewport and not covered by chrome.
 */
async function alignCanvasNearTop(page) {
  await page.evaluate(() => {
    const canvas = document.querySelector('.annotator-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    window.scrollBy(0, rect.top - 84);
  });
  await page.waitForTimeout(80);
}

async function drawAnnotation(page, { toolLabel, from, to, expectedCount }) {
  const tool = page.locator('.canvas-toolbar .tool-button', { hasText: toolLabel });
  await tool.click();
  await page.locator('.canvas-toolbar .tool-button.is-active', { hasText: toolLabel }).waitFor();
  await alignCanvasNearTop(page);

  const canvas = page.locator('.annotator-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error(`Canvas is not visible while drawing ${toolLabel}.`);
  const start = { x: box.x + from[0] * box.width, y: box.y + from[1] * box.height };
  const end = { x: box.x + to[0] * box.width, y: box.y + to[1] * box.height };
  const coords = [start.x, start.y, end.x, end.y];
  if (coords.some((value) => !Number.isFinite(value))) {
    throw new Error(`Invalid canvas coordinates while drawing ${toolLabel}.`);
  }
  if (coords.some((value, index) => value < 0 || value > (index % 2 === 0 ? VIEWPORT.width : VIEWPORT.height))) {
    throw new Error(`Annotation target for ${toolLabel} falls outside the viewport.`);
  }

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 16 });
  await page.mouse.up();

  await page.waitForFunction(
    (expected) => {
      const count = document.querySelector('.annotation-count');
      const match = count ? /(\d+)/.exec(count.textContent || '') : null;
      return Boolean(match && Number(match[1]) === expected);
    },
    expectedCount,
  );
}

/**
 * Capture a single UI panel plus a small margin of its surrounding card.
 * Uses a full-page clip in document coordinates so the sticky header can never
 * overlap the panel and tall panels beyond the 900px viewport are captured in
 * full.
 */
async function captureElementPanel(page, selector, fileName, padding = 16) {
  const locator = page.locator(selector);
  await locator.waitFor({ state: 'visible' });
  const rect = await locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return {
      x: box.left + window.scrollX,
      y: box.top + window.scrollY,
      width: box.width,
      height: box.height,
    };
  });
  if (!(rect.width > 0 && rect.height > 0)) {
    throw new Error(`Element "${selector}" has an empty bounding box.`);
  }
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, fileName),
    fullPage: true,
    clip: {
      x: Math.max(0, rect.x - padding),
      y: Math.max(0, rect.y - padding),
      width: rect.width + padding * 2,
      height: rect.height + padding * 2,
    },
    animations: 'disabled',
  });
}

/* ------------------------------- Captures ---------------------------------- */

async function captureWorkspaceZh(browser, origin) {
  const { context, page } = await openApp(browser, origin, {
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  });
  try {
    await switchUiLocale(page, 'zh');
    await loadSampleScreenshot(page);
    await fillReport(page, ZH_REPORT);
    await fillEnvironment(page, ZH_ENV);

    // Rectangle around the payment timeout banner, arrow pointing at it, and a
    // real mosaic drag over the sample's fake email + phone (PII) lines.
    await drawAnnotation(page, {
      toolLabel: '矩形',
      from: [0.756, 0.54],
      to: [0.966, 0.615],
      expectedCount: 1,
    });
    await drawAnnotation(page, {
      toolLabel: '箭头',
      from: [0.728, 0.505],
      to: [0.762, 0.572],
      expectedCount: 2,
    });
    await drawAnnotation(page, {
      toolLabel: '马赛克',
      from: [0.322, 0.5125],
      to: [0.486, 0.586],
      expectedCount: 3,
    });

    const annotationCount = (await page.locator('.annotation-count').innerText()).trim();
    if (!annotationCount.includes('3')) {
      throw new Error(`Expected 3 annotations on the canvas, got "${annotationCount}".`);
    }
    if ((await page.locator('#bug-title').inputValue()) !== ZH_REPORT.title) {
      throw new Error('Chinese bug title was not populated in the form.');
    }
    if ((await page.locator('.step-input').count()) !== ZH_REPORT.steps.length) {
      throw new Error('Chinese reproduction steps were not populated in the form.');
    }
    if ((await page.locator('#bug-expected').inputValue()) !== ZH_REPORT.expected) {
      throw new Error('Chinese expected result was not populated in the form.');
    }
    if ((await page.locator('#bug-actual').inputValue()) !== ZH_REPORT.actual) {
      throw new Error('Chinese actual result was not populated in the form.');
    }

    await waitForSaved(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    assertNoViolations('01-workspace-zh preparation');

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-workspace-zh.png'),
      fullPage: true,
      animations: 'disabled',
    });
    assertNoViolations('01-workspace-zh screenshot');
  } finally {
    await context.close();
  }
}

async function capturePhrasesEn(browser, origin) {
  const { context, page } = await openApp(browser, origin, {
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  try {
    await switchUiLocale(page, 'en');
    await fillReport(page, EN_REPORT);
    await fillEnvironment(page, EN_ENV);

    const panel = page.locator('.phrases-panel');
    await panel.waitFor({ state: 'visible' });
    const totalLabel = (await panel.locator('.total-chip').innerText()).trim();
    if (!totalLabel.includes('36')) {
      throw new Error(`Expected the phrase panel to announce 36 cards, got "${totalLabel}".`);
    }
    const cardCount = await panel.locator('.phrase-card').count();
    const pitfallCount = await panel.locator('.phrase-pitfall').count();
    if (cardCount !== 36 || pitfallCount !== 36) {
      throw new Error(`Expected 36 phrase cards with pitfalls, got ${cardCount} cards / ${pitfallCount} pitfalls.`);
    }
    await panel.locator('.phrase-pitfall').first().waitFor({ state: 'visible' });

    await waitForSaved(page);
    assertNoViolations('02-phrases-en preparation');

    await captureElementPanel(page, '.phrases-panel', '02-phrases-en.png');
    assertNoViolations('02-phrases-en screenshot');
  } finally {
    await context.close();
  }
}

async function captureOutputJa(browser, origin) {
  const { context, page } = await openApp(browser, origin, {
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
  });
  try {
    await switchUiLocale(page, 'ja');
    await fillReport(page, JA_REPORT);
    await fillEnvironment(page, JA_ENV);

    const jiraButton = page.locator('.preset-segmented .segment-button', { hasText: 'Jira' });
    await jiraButton.click();
    await page.locator('.preset-segmented .segment-button.is-active', { hasText: 'Jira' }).waitFor();

    const preview = page.locator('.output-preview');
    const markdown = await preview.inputValue();
    const requiredHeadings = ['不具合概要', '再現手順', '期待結果', '実際結果', '発生頻度', '環境', '重要度'];
    for (const heading of requiredHeadings) {
      if (!markdown.includes(`## ${heading}`)) {
        throw new Error(`Japanese preview is missing the native section "## ${heading}".`);
      }
    }
    const activeTab = (await page.locator('.output-tab.is-active').innerText()).trim();
    if (!activeTab.includes('日本語')) {
      throw new Error(`Expected the Japanese output tab to be active, got "${activeTab}".`);
    }

    await waitForSaved(page);

    // The live preview is a user-resizable textarea; expand it before the shot
    // so all seven Japanese report sections are visible at once.
    const previewSize = await preview.evaluate((element) => {
      element.style.maxHeight = 'none';
      element.style.height = 'auto';
      const needed = element.scrollHeight;
      element.style.height = `${needed + 4}px`;
      element.scrollTop = 0;
      return { needed, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight };
    });
    if (previewSize.clientHeight + 1 < previewSize.scrollHeight) {
      throw new Error(
        `Japanese preview is still clipped (${previewSize.clientHeight}px visible of ${previewSize.scrollHeight}px).`,
      );
    }

    await page.waitForTimeout(120);
    assertNoViolations('03-output-ja preparation');

    await captureElementPanel(page, '.output-panel', '03-output-ja.png');
    assertNoViolations('03-output-ja screenshot');
  } finally {
    await context.close();
  }
}

/* ------------------------------- Verification ------------------------------ */

function verifyScreenshots() {
  const results = [];
  for (const shot of SCREENSHOTS) {
    const filePath = path.join(SCREENSHOT_DIR, shot.name);
    if (!existsSync(filePath)) {
      throw new Error(`[screenshots] Missing expected screenshot: ${filePath}`);
    }
    const fileStat = statSync(filePath);
    if (!fileStat.isFile()) {
      throw new Error(`[screenshots] Screenshot is not a file: ${filePath}`);
    }
    if (fileStat.size <= MIN_SCREENSHOT_BYTES) {
      throw new Error(
        `[screenshots] ${shot.name} is only ${fileStat.size} bytes (expected > ${MIN_SCREENSHOT_BYTES}).`,
      );
    }
    const header = readFileSync(filePath).subarray(0, 24);
    const isPng =
      header.length === 24 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a;
    if (!isPng) {
      throw new Error(`[screenshots] ${shot.name} is not a valid PNG file.`);
    }
    results.push({
      name: shot.name,
      size: fileStat.size,
      width: header.readUInt32BE(16),
      height: header.readUInt32BE(20),
    });
  }
  return results;
}

/* ---------------------------------- Main ----------------------------------- */

async function main() {
  if (!existsSync(path.join(DIST, 'index.html'))) {
    throw new Error('[screenshots] dist/index.html not found. Run "npm run build" first.');
  }

  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  for (const shot of SCREENSHOTS) {
    const filePath = path.join(SCREENSHOT_DIR, shot.name);
    if (existsSync(filePath)) unlinkSync(filePath);
  }

  let serverHandle = null;
  let browser = null;
  try {
    serverHandle = await startStaticServer();
    console.log(`[screenshots] Serving dist/ at ${serverHandle.origin}`);
    browser = await launchBrowser();

    await captureWorkspaceZh(browser, serverHandle.origin);
    await capturePhrasesEn(browser, serverHandle.origin);
    await captureOutputJa(browser, serverHandle.origin);
    assertNoViolations('final capture check');
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        console.warn(`[screenshots] Warning: browser close failed: ${error instanceof Error ? error.message : error}`);
      }
    }
    if (serverHandle) {
      try {
        await serverHandle.close();
      } catch (error) {
        console.warn(`[screenshots] Warning: server close failed: ${error instanceof Error ? error.message : error}`);
      }
    }
  }

  const results = verifyScreenshots();
  assertNoViolations('verification');
  console.log('[screenshots] Verified:');
  for (const result of results) {
    console.log(
      `  - ${result.name}: ${result.width}×${result.height}px, ${(result.size / 1024).toFixed(1)} KB (${result.size} bytes)`,
    );
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : error);
  process.exitCode = 1;
});
