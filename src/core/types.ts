/**
 * BugTri core schema.
 *
 * Everything in `src/core` is framework-free and runs in the browser, in the
 * Chrome extension, and in Node (Vitest) without DOM access.
 */

export const LOCALES = ['zh', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];

export const OUTPUT_PRESETS = ['jira', 'backlog', 'redmine', 'slack'] as const;
export type OutputPreset = (typeof OUTPUT_PRESETS)[number];

export const SEVERITIES = ['blocker', 'critical', 'major', 'minor', 'trivial'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const FREQUENCIES = ['always', 'often', 'sometimes', 'rare', 'once'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export interface EnvironmentInfo {
  url: string;
  pageTitle: string;
  os: string;
  browser: string;
  language: string;
  timezone: string;
  /** Normalized as `width × height`, e.g. `1440 × 900`. */
  viewport: string;
  /** ISO-8601 timestamp. */
  timestamp: string;
}

/** The author-written content for ONE language. */
export interface ReportContent {
  title: string;
  steps: string[];
  expected: string;
  actual: string;
  notes: string;
}

export interface BugReport {
  schemaVersion: 1;
  id: string;
  createdAt: string;
  updatedAt: string;
  severity: Severity;
  frequency: Frequency;
  environment: EnvironmentInfo;
  /** Each language has its own editable content — BugTri does not machine-translate. */
  contents: Record<Locale, ReportContent>;
}

export interface BugTriDraft {
  schemaVersion: 1;
  savedAt: string;
  uiLocale: Locale;
  activeLocale: Locale;
  preset: OutputPreset;
  report: BugReport;
  /** Manual edits made directly in an output preview tab, keyed by content locale. */
  previewOverrides: Partial<Record<Locale, string>>;
}

export const PHRASE_CATEGORIES = ['ui', 'form', 'network', 'auth', 'data', 'repro'] as const;
export type PhraseCategory = (typeof PHRASE_CATEGORIES)[number];

export interface PhraseCard {
  id: string;
  category: PhraseCategory;
  zh: string;
  en: string;
  ja: string;
  /** Concise warning about a common mistranslation, register issue or tone trap. */
  pitfall: string;
}

export interface PhraseCategoryMeta {
  id: PhraseCategory;
  zh: string;
  en: string;
  ja: string;
  /** Short description used for tooltips and docs. */
  hintZh: string;
  hintEn: string;
  hintJa: string;
}

/* -------------------------------------------------------------------------- */
/* Screenshot annotations (all coordinates are normalized to 0..1)            */
/* -------------------------------------------------------------------------- */

export type AnnotationTool = 'select' | 'rect' | 'arrow' | 'text' | 'mosaic';

export interface NormalizedPoint {
  x: number;
  y: number;
}

interface AnnotationBase {
  id: string;
}

export interface RectAnnotation extends AnnotationBase {
  type: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArrowAnnotation extends AnnotationBase {
  type: 'arrow';
  from: NormalizedPoint;
  to: NormalizedPoint;
}

export interface TextAnnotation extends AnnotationBase {
  type: 'text';
  x: number;
  y: number;
  text: string;
  /** Font size as a fraction of the image height (e.g. 0.045). */
  fontSize: number;
}

export interface MosaicAnnotation extends AnnotationBase {
  type: 'mosaic';
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Annotation = RectAnnotation | ArrowAnnotation | TextAnnotation | MosaicAnnotation;
