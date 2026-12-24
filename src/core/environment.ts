import type { EnvironmentInfo } from './types';

export interface ParsedUserAgent {
  os: string;
  browser: string;
  browserName: string;
  browserVersion: string;
}

export interface EnvironmentInput {
  url?: string;
  title?: string;
  userAgent?: string | null;
  language?: string | null;
  timezone?: string | null;
  viewport?: { width?: number; height?: number } | string | null;
  now?: Date | string | number | null;
}

const UNKNOWN = 'Unknown';

function firstMatch(value: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

function parseOs(ua: string): string {
  if (!ua) return UNKNOWN;

  // Order matters: iOS UAs contain "like Mac OS X", Android UAs contain "Linux".
  const iosVersion = firstMatch(ua, [/OS (\d+(?:[_.]\d+)*) like Mac OS X/i]);
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return iosVersion ? `iOS ${iosVersion.replace(/_/g, '.')}` : 'iOS';
  }

  if (/Windows Phone/i.test(ua)) return 'Windows Phone';

  const windowsNt = ua.match(/Windows NT (\d+\.\d+)/i);
  if (windowsNt) {
    const map: Record<string, string> = {
      '10.0': 'Windows 10/11',
      '6.3': 'Windows 8.1',
      '6.2': 'Windows 8',
      '6.1': 'Windows 7',
      '6.0': 'Windows Vista',
      '5.1': 'Windows XP',
    };
    return map[windowsNt[1]] ?? `Windows NT ${windowsNt[1]}`;
  }
  if (/\bWindows\b/i.test(ua)) return 'Windows';

  if (/CrOS/i.test(ua)) return 'ChromeOS';

  const androidVersion = firstMatch(ua, [/Android\s+([\d.]+)/i]);
  if (/Android/i.test(ua)) {
    return androidVersion ? `Android ${androidVersion}` : 'Android';
  }

  const macVersion = firstMatch(ua, [/Mac OS X\s+([\d_.]+)/i]);
  if (macVersion) return `macOS ${macVersion.replace(/_/g, '.')}`;
  if (/Macintosh|Mac OS/i.test(ua)) return 'macOS';

  if (/Linux/i.test(ua)) return 'Linux';

  return UNKNOWN;
}

function parseBrowser(ua: string): { name: string; version: string } {
  if (!ua) return { name: UNKNOWN, version: '' };

  // Edge (Chromium and legacy), Opera and Samsung Internet all embed "Chrome/",
  // so they must be checked before Chrome. Safari embeds "Chrome/" too.
  const edge = firstMatch(ua, [/\bEdg(?:A|iOS)?\/([\d.]+)/, /\bEdge\/([\d.]+)/]);
  if (edge !== null) return { name: 'Edge', version: edge };

  const opera = firstMatch(ua, [/\bOPR\/([\d.]+)/, /\bOpera\/([\d.]+)/]);
  if (opera !== null) return { name: 'Opera', version: opera };

  const samsung = firstMatch(ua, [/\bSamsungBrowser\/([\d.]+)/]);
  if (samsung !== null) return { name: 'Samsung Internet', version: samsung };

  const firefox = firstMatch(ua, [/\bFirefox\/([\d.]+)/, /\bFxiOS\/([\d.]+)/]);
  if (firefox !== null) return { name: 'Firefox', version: firefox };

  const chrome = firstMatch(ua, [/\bChrome\/([\d.]+)/, /\bCriOS\/([\d.]+)/]);
  if (chrome !== null) return { name: 'Chrome', version: chrome };

  const safari = firstMatch(ua, [/\bVersion\/([\d.]+).*?\bSafari\//]);
  if (safari !== null) return { name: 'Safari', version: safari };
  if (/\bSafari\//.test(ua)) return { name: 'Safari', version: '' };

  const curl = firstMatch(ua, [/\bcurl\/([\d.]+)/i]);
  if (curl !== null) return { name: 'curl', version: curl };

  return { name: UNKNOWN, version: '' };
}

/**
 * Parse OS + browser name/version from a user-agent string.
 * Never throws: unknown / empty / non-browser UAs return "Unknown".
 */
export function parseUserAgent(userAgent: string | null | undefined): ParsedUserAgent {
  const ua = typeof userAgent === 'string' ? userAgent.trim() : '';
  if (!ua) {
    return { os: UNKNOWN, browser: UNKNOWN, browserName: UNKNOWN, browserVersion: '' };
  }
  const os = parseOs(ua);
  const { name, version } = parseBrowser(ua);
  return {
    os,
    browser: version ? `${name} ${version}` : name,
    browserName: name,
    browserVersion: version,
  };
}

/** Normalize a viewport pair into `width × height`, clamping invalid values to 0. */
export function formatViewport(width: unknown, height: unknown): string {
  const normalize = (value: unknown): number => {
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return 0;
    return Math.round(numeric);
  };
  return `${normalize(width)} × ${normalize(height)}`;
}

/** Normalize a BCP-47-ish language tag, e.g. `zh_cn` → `zh-CN`. */
export function normalizeLanguage(language: string | null | undefined): string {
  const cleaned = typeof language === 'string' ? language.trim().replace(/_/g, '-') : '';
  if (!cleaned) return UNKNOWN;
  const parts = cleaned.split('-').filter(Boolean);
  if (parts.length === 0) return UNKNOWN;

  const [first, ...rest] = parts;
  const normalized = [
    first.toLowerCase(),
    ...rest.map((part) => {
      if (part.length === 2) return part.toUpperCase();
      if (part.length === 4) return part[0].toUpperCase() + part.slice(1).toLowerCase();
      return part.toLowerCase();
    }),
  ];
  return normalized.join('-');
}

/** Return a trimmed IANA time zone or the runtime's best guess (never empty). */
export function normalizeTimezone(timezone: string | null | undefined): string {
  const cleaned = typeof timezone === 'string' ? timezone.trim() : '';
  if (cleaned) return cleaned;
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return detected?.trim() || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Convert any valid date input to ISO-8601; invalid/missing values use `fallback`. */
export function normalizeTimestamp(
  value: Date | string | number | null | undefined,
  fallback: Date = new Date(),
): string {
  if (value === null || value === undefined || value === '') {
    return fallback.toISOString();
  }
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return fallback.toISOString();
  }
  return date.toISOString();
}

function normalizeWhitespace(value: string | null | undefined): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Build a complete, normalized EnvironmentInfo snapshot. */
export function buildEnvironment(input: EnvironmentInput = {}): EnvironmentInfo {
  const parsed = parseUserAgent(input.userAgent);

  let viewport: string;
  if (typeof input.viewport === 'string') {
    viewport = input.viewport.trim() || formatViewport(0, 0);
  } else if (input.viewport && typeof input.viewport === 'object') {
    viewport = formatViewport(input.viewport.width, input.viewport.height);
  } else {
    viewport = formatViewport(0, 0);
  }

  return {
    url: typeof input.url === 'string' ? input.url.trim() : '',
    pageTitle: normalizeWhitespace(input.title),
    os: parsed.os,
    browser: parsed.browser,
    language: normalizeLanguage(input.language),
    timezone: normalizeTimezone(input.timezone),
    viewport,
    timestamp: normalizeTimestamp(input.now),
  };
}

/** Blank environment used when no capture has happened yet. */
export function createEmptyEnvironment(): EnvironmentInfo {
  return {
    url: '',
    pageTitle: '',
    os: '',
    browser: '',
    language: '',
    timezone: '',
    viewport: '',
    timestamp: '',
  };
}
