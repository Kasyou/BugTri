import { createEmptyEnvironment } from './environment';
import {
  FREQUENCIES,
  LOCALES,
  OUTPUT_PRESETS,
  SEVERITIES,
  type BugReport,
  type BugTriDraft,
  type EnvironmentInfo,
  type Frequency,
  type Locale,
  type OutputPreset,
  type ReportContent,
  type Severity,
} from './types';

export function createId(prefix = 'bug'): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // Fall through to the non-crypto fallback (e.g. insecure standalone context).
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyContent(): ReportContent {
  return { title: '', steps: [''], expected: '', actual: '', notes: '' };
}

export function createEmptyReport(now: Date = new Date()): BugReport {
  const timestamp = now.toISOString();
  return {
    schemaVersion: 1,
    id: createId('bug'),
    createdAt: timestamp,
    updatedAt: timestamp,
    severity: 'major',
    frequency: 'sometimes',
    environment: createEmptyEnvironment(),
    contents: {
      zh: createEmptyContent(),
      en: createEmptyContent(),
      ja: createEmptyContent(),
    },
  };
}

export function createEmptyDraft(uiLocale: Locale = 'zh', now: Date = new Date()): BugTriDraft {
  return {
    schemaVersion: 1,
    savedAt: now.toISOString(),
    uiLocale,
    activeLocale: uiLocale,
    preset: 'jira',
    report: createEmptyReport(now),
    previewOverrides: {},
  };
}

export function cloneContent(content: ReportContent): ReportContent {
  return {
    title: content.title,
    steps: [...content.steps],
    expected: content.expected,
    actual: content.actual,
    notes: content.notes,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function isOutputPreset(value: unknown): value is OutputPreset {
  return typeof value === 'string' && (OUTPUT_PRESETS as readonly string[]).includes(value);
}

export function isSeverity(value: unknown): value is Severity {
  return typeof value === 'string' && (SEVERITIES as readonly string[]).includes(value);
}

export function isFrequency(value: unknown): value is Frequency {
  return typeof value === 'string' && (FREQUENCIES as readonly string[]).includes(value);
}

function parseContent(raw: unknown): ReportContent | null {
  if (!isRecord(raw)) return null;
  const { title, steps, expected, actual, notes } = raw;
  if (
    typeof title !== 'string' ||
    typeof expected !== 'string' ||
    typeof actual !== 'string' ||
    typeof notes !== 'string' ||
    !Array.isArray(steps) ||
    !steps.every((step): step is string => typeof step === 'string')
  ) {
    return null;
  }
  return {
    title,
    steps: steps.length > 0 ? [...steps] : [''],
    expected,
    actual,
    notes,
  };
}

function parseEnvironment(raw: unknown): EnvironmentInfo | null {
  if (!isRecord(raw)) return null;
  const keys: (keyof EnvironmentInfo)[] = [
    'url',
    'pageTitle',
    'os',
    'browser',
    'language',
    'timezone',
    'viewport',
    'timestamp',
  ];
  for (const key of keys) {
    if (typeof raw[key] !== 'string') return null;
  }
  return {
    url: raw.url as string,
    pageTitle: raw.pageTitle as string,
    os: raw.os as string,
    browser: raw.browser as string,
    language: raw.language as string,
    timezone: raw.timezone as string,
    viewport: raw.viewport as string,
    timestamp: raw.timestamp as string,
  };
}

function parseReport(raw: unknown): BugReport | null {
  if (!isRecord(raw)) return null;
  if (raw.schemaVersion !== 1) return null;
  if (
    typeof raw.id !== 'string' ||
    raw.id.trim() === '' ||
    typeof raw.createdAt !== 'string' ||
    typeof raw.updatedAt !== 'string' ||
    !isSeverity(raw.severity) ||
    !isFrequency(raw.frequency)
  ) {
    return null;
  }

  const environment = parseEnvironment(raw.environment);
  if (!environment) return null;

  if (!isRecord(raw.contents)) return null;
  const contents = {} as Record<Locale, ReportContent>;
  for (const locale of LOCALES) {
    const parsed = parseContent(raw.contents[locale]);
    if (!parsed) return null;
    contents[locale] = parsed;
  }

  return {
    schemaVersion: 1,
    id: raw.id,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    severity: raw.severity,
    frequency: raw.frequency,
    environment,
    contents,
  };
}

/**
 * Validate a parsed value as a BugTri draft. Returns a clean copy or null.
 * Used after JSON.parse so corrupted / foreign storage never crashes the UI.
 */
export function parseDraft(raw: unknown): BugTriDraft | null {
  if (!isRecord(raw)) return null;
  if (raw.schemaVersion !== 1) return null;
  if (typeof raw.savedAt !== 'string') return null;
  if (!isLocale(raw.uiLocale) || !isLocale(raw.activeLocale) || !isOutputPreset(raw.preset)) return null;

  const report = parseReport(raw.report);
  if (!report) return null;

  const previewOverrides: Partial<Record<Locale, string>> = {};
  if (raw.previewOverrides !== undefined) {
    if (!isRecord(raw.previewOverrides)) return null;
    for (const locale of LOCALES) {
      const value = raw.previewOverrides[locale];
      if (value === undefined) continue;
      if (typeof value !== 'string') return null;
      previewOverrides[locale] = value;
    }
  }

  return {
    schemaVersion: 1,
    savedAt: raw.savedAt,
    uiLocale: raw.uiLocale,
    activeLocale: raw.activeLocale,
    preset: raw.preset,
    report,
    previewOverrides,
  };
}
