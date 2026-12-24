import {
  LOCALES,
  type BugReport,
  type EnvironmentInfo,
  type Frequency,
  type Locale,
  type OutputPreset,
  type Severity,
} from './types';

/**
 * BugTri native trilingual renderer.
 *
 * Preset formats (intentionally different, matching how each tracker is used):
 *  - jira     Markdown with `##` sections, blank lines and `- **Label:** value` environment rows.
 *  - backlog  Compact Markdown with `##` headings immediately followed by content and
 *             one environment row per line (Markdown hard breaks, no bullet list).
 *  - redmine  Textile-friendly Redmine markup: `h2.` headings, `#` ordered steps and
 *             `*Label:* value` environment rows. Multi-line steps are joined with spaces so
 *             each Textile list item stays intact.
 *  - slack    Slack mrkdwn: `*bold*` section labels, numbered steps, `•` environment
 *             bullets on a compact line. `&`, `<` and `>` are escaped for Slack.
 *
 * Section names follow each language's real QA convention:
 *  - ZH: 缺陷标题 / 复现步骤 / 预期结果 / 实际结果 / 复现概率 / 环境 / 严重程度
 *  - EN: Summary / Steps to Reproduce / Expected Result / Actual Result / Frequency / Environment / Severity
 *  - JA: 不具合概要 / 再現手順 / 期待結果 / 実際結果 / 発生頻度 / 環境 / 重要度
 */

export interface SectionLabels {
  title: string;
  steps: string;
  expected: string;
  actual: string;
  frequency: string;
  environment: string;
  severity: string;
  notes: string;
  emptyTitle: string;
  emptySteps: string;
  emptyValue: string;
}

export const SECTION_LABELS: Record<Locale, SectionLabels> = {
  zh: {
    title: '缺陷标题',
    steps: '复现步骤',
    expected: '预期结果',
    actual: '实际结果',
    frequency: '复现概率',
    environment: '环境',
    severity: '严重程度',
    notes: '备注',
    emptyTitle: '（未填写标题）',
    emptySteps: '（未填写复现步骤）',
    emptyValue: '（未填写）',
  },
  en: {
    title: 'Summary',
    steps: 'Steps to Reproduce',
    expected: 'Expected Result',
    actual: 'Actual Result',
    frequency: 'Frequency',
    environment: 'Environment',
    severity: 'Severity',
    notes: 'Notes',
    emptyTitle: '(Untitled)',
    emptySteps: '(No steps provided)',
    emptyValue: '(Not provided)',
  },
  ja: {
    title: '不具合概要',
    steps: '再現手順',
    expected: '期待結果',
    actual: '実際結果',
    frequency: '発生頻度',
    environment: '環境',
    severity: '重要度',
    notes: '備考',
    emptyTitle: '（タイトル未入力）',
    emptySteps: '（再現手順未記入）',
    emptyValue: '（未記入）',
  },
};

export const ENVIRONMENT_FIELDS: readonly { key: keyof EnvironmentInfo; labels: Record<Locale, string> }[] = [
  { key: 'url', labels: { zh: 'URL', en: 'URL', ja: 'URL' } },
  { key: 'pageTitle', labels: { zh: '页面标题', en: 'Page title', ja: 'ページタイトル' } },
  { key: 'os', labels: { zh: '操作系统', en: 'OS', ja: 'OS' } },
  { key: 'browser', labels: { zh: '浏览器', en: 'Browser', ja: 'ブラウザ' } },
  { key: 'language', labels: { zh: '语言', en: 'Language', ja: '言語' } },
  { key: 'timezone', labels: { zh: '时区', en: 'Time zone', ja: 'タイムゾーン' } },
  { key: 'viewport', labels: { zh: '视口', en: 'Viewport', ja: 'ビューポート' } },
  { key: 'timestamp', labels: { zh: '采集时间', en: 'Captured', ja: '取得日時' } },
];

export const SEVERITY_LABELS: Record<Locale, Record<Severity, string>> = {
  zh: {
    blocker: '阻断',
    critical: '严重',
    major: '主要',
    minor: '次要',
    trivial: '轻微',
  },
  en: {
    blocker: 'Blocker',
    critical: 'Critical',
    major: 'Major',
    minor: 'Minor',
    trivial: 'Trivial',
  },
  ja: {
    blocker: 'ブロッカー',
    critical: '致命的',
    major: '重大',
    minor: '軽微',
    trivial: '些細',
  },
};

export const FREQUENCY_LABELS: Record<Locale, Record<Frequency, string>> = {
  zh: {
    always: '必现（100%）',
    often: '经常出现',
    sometimes: '偶发',
    rare: '罕见',
    once: '仅出现一次',
  },
  en: {
    always: 'Always (100%)',
    often: 'Often',
    sometimes: 'Sometimes',
    rare: 'Rarely',
    once: 'Once',
  },
  ja: {
    always: '必ず発生',
    often: '頻繁に発生',
    sometimes: '時々発生',
    rare: 'まれに発生',
    once: '1回のみ発生',
  },
};

/** Short, human-readable preset summary shown in the UI and docs. */
export const PRESET_DESCRIPTIONS: Record<OutputPreset, string> = {
  jira: 'Markdown sections with structured environment bullets',
  backlog: 'Compact Markdown headings with one-line environment rows',
  redmine: 'Textile-friendly headings (h2.), # ordered steps',
  slack: 'Slack mrkdwn: bold labels, bullet summary, escaped & < >',
};

function normalizeNewlines(value: string): string {
  return value.replace(/\r\n?/g, '\n');
}

function cleanMultiline(value: string | undefined | null): string {
  return normalizeNewlines(typeof value === 'string' ? value : '').trim();
}

function cleanInline(value: string | undefined | null): string {
  return cleanMultiline(value).replace(/\s+/g, ' ').trim();
}

function cleanSteps(steps: readonly string[] | undefined | null): string[] {
  if (!Array.isArray(steps)) return [];
  return steps.map((step) => cleanMultiline(step)).filter((step) => step.length > 0);
}

function envValue(value: string | undefined | null): string {
  return cleanInline(value) || '—';
}

function escapeSlack(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface PreparedContent {
  labels: SectionLabels;
  title: string;
  steps: string[];
  expected: string;
  actual: string;
  notes: string;
  frequencyLabel: string;
  severityLabel: string;
  envRows: { label: string; value: string }[];
}

function prepare(report: BugReport, locale: Locale): PreparedContent {
  const labels = SECTION_LABELS[locale];
  const content = report.contents[locale];
  const steps = cleanSteps(content.steps);
  const expected = cleanMultiline(content.expected);
  const actual = cleanMultiline(content.actual);
  const notes = cleanMultiline(content.notes);
  const env = report.environment ?? ({} as Partial<EnvironmentInfo>);

  return {
    labels,
    title: cleanInline(content.title) || labels.emptyTitle,
    steps,
    expected: expected || labels.emptyValue,
    actual: actual || labels.emptyValue,
    notes,
    frequencyLabel: FREQUENCY_LABELS[locale][report.frequency],
    severityLabel: SEVERITY_LABELS[locale][report.severity],
    envRows: ENVIRONMENT_FIELDS.map((field) => ({
      label: field.labels[locale],
      value: envValue(env[field.key]),
    })),
  };
}

/** Markdown numbered list; continuation lines are indented three spaces. */
function markdownSteps(steps: string[], emptyPlaceholder: string): string {
  if (steps.length === 0) return emptyPlaceholder;
  return steps
    .map((step, index) => {
      const lines = step
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const [first = '', ...rest] = lines;
      return [`${index + 1}. ${first}`, ...rest.map((line) => `   ${line}`)].join('\n');
    })
    .join('\n');
}

function flattenStep(step: string, separator: string): string {
  return step
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(separator);
}

function renderJira(report: BugReport, locale: Locale): string {
  const p = prepare(report, locale);
  const sections: string[] = [
    `## ${p.labels.title}\n\n${p.title}`,
    `## ${p.labels.steps}\n\n${markdownSteps(p.steps, p.labels.emptySteps)}`,
    `## ${p.labels.expected}\n\n${p.expected}`,
    `## ${p.labels.actual}\n\n${p.actual}`,
    `## ${p.labels.frequency}\n\n${p.frequencyLabel}`,
    `## ${p.labels.environment}\n\n${p.envRows.map((row) => `- **${row.label}:** ${row.value}`).join('\n')}`,
    `## ${p.labels.severity}\n\n${p.severityLabel}`,
  ];
  if (p.notes) {
    sections.push(`## ${p.labels.notes}\n\n${p.notes}`);
  }
  return `${sections.join('\n\n')}\n`;
}

function renderBacklog(report: BugReport, locale: Locale): string {
  const p = prepare(report, locale);
  // Environment rows use Markdown hard breaks (two trailing spaces): compact and valid.
  const env = p.envRows.map((row) => `${row.label}: ${row.value}`).join('  \n');
  const sections: string[] = [
    `## ${p.labels.title}\n${p.title}`,
    `## ${p.labels.steps}\n${markdownSteps(p.steps, p.labels.emptySteps)}`,
    `## ${p.labels.expected}\n${p.expected}`,
    `## ${p.labels.actual}\n${p.actual}`,
    `## ${p.labels.frequency}\n${p.frequencyLabel}`,
    `## ${p.labels.environment}\n${env}`,
    `## ${p.labels.severity}\n${p.severityLabel}`,
  ];
  if (p.notes) {
    sections.push(`## ${p.labels.notes}\n${p.notes}`);
  }
  return `${sections.join('\n\n')}\n`;
}

function renderRedmine(report: BugReport, locale: Locale): string {
  const p = prepare(report, locale);
  const steps =
    p.steps.length === 0
      ? p.labels.emptySteps
      : p.steps.map((step) => `# ${flattenStep(step, ' ')}`).join('\n');
  const env = p.envRows.map((row) => `*${row.label}:* ${row.value}`).join('\n');

  const sections: string[] = [
    `h2. ${p.labels.title}\n\n${p.title}`,
    `h2. ${p.labels.steps}\n\n${steps}`,
    `h2. ${p.labels.expected}\n\n${p.expected}`,
    `h2. ${p.labels.actual}\n\n${p.actual}`,
    `h2. ${p.labels.frequency}\n\n${p.frequencyLabel}`,
    `h2. ${p.labels.environment}\n\n${env}`,
    `h2. ${p.labels.severity}\n\n${p.severityLabel}`,
  ];
  if (p.notes) {
    sections.push(`h2. ${p.labels.notes}\n\n${p.notes}`);
  }
  return `${sections.join('\n\n')}\n`;
}

function renderSlack(report: BugReport, locale: Locale): string {
  const p = prepare(report, locale);
  // p.prepare() already substitutes placeholders for empty title/expected/actual.
  const md = (value: string): string => escapeSlack(value);
  const envBullets = [
    `• ${p.envRows[2].label}: ${md(p.envRows[2].value)} · ${p.envRows[3].label}: ${md(p.envRows[3].value)}`,
    `• ${p.envRows[4].label}: ${md(p.envRows[4].value)} · ${p.envRows[5].label}: ${md(p.envRows[5].value)} · ${p.envRows[6].label}: ${md(p.envRows[6].value)}`,
    `• ${p.envRows[0].label}: ${md(p.envRows[0].value)}`,
    `• ${p.envRows[1].label}: ${md(p.envRows[1].value)}`,
    `• ${p.envRows[7].label}: ${md(p.envRows[7].value)}`,
  ];

  const stepLines =
    p.steps.length === 0
      ? [md(p.labels.emptySteps)]
      : p.steps.map((step, index) => `${index + 1}. ${md(flattenStep(step, ' / '))}`);

  const lines: string[] = [
    `*${p.labels.title}*`,
    md(p.title),
    `*${p.labels.steps}*`,
    ...stepLines,
    `*${p.labels.expected}*`,
    md(p.expected),
    `*${p.labels.actual}*`,
    md(p.actual),
    `*${p.labels.frequency}*`,
    md(p.frequencyLabel),
    `*${p.labels.environment}*`,
    ...envBullets,
    `*${p.labels.severity}*`,
    md(p.severityLabel),
  ];
  if (p.notes) {
    lines.push(`*${p.labels.notes}*`, md(p.notes));
  }
  return `${lines.join('\n')}\n`;
}

/** Render one language of the report for one output preset. */
export function renderReport(report: BugReport, locale: Locale, preset: OutputPreset): string {
  switch (preset) {
    case 'jira':
      return renderJira(report, locale);
    case 'backlog':
      return renderBacklog(report, locale);
    case 'redmine':
      return renderRedmine(report, locale);
    case 'slack':
      return renderSlack(report, locale);
    default: {
      const exhaustive: never = preset;
      throw new Error(`Unsupported preset: ${String(exhaustive)}`);
    }
  }
}

/** Resolve rendered Markdown, honoring a manual preview override when present. */
export function resolveMarkdown(
  report: BugReport,
  locale: Locale,
  preset: OutputPreset,
  override?: string,
): string {
  return override !== undefined ? override : renderReport(report, locale, preset);
}

export interface RenderAllOptions {
  overrides?: Partial<Record<Locale, string>>;
}

/**
 * Combine all three languages into one Markdown file for "Copy All 3 Languages"
 * and "Download .md". HTML comments make locale boundaries invisible when rendered.
 */
export function renderAllLocales(
  report: BugReport,
  preset: OutputPreset,
  options: RenderAllOptions = {},
): string {
  const overrides = options.overrides ?? {};
  return (
    LOCALES.map((locale) => {
      const markdown = resolveMarkdown(report, locale, preset, overrides[locale]).trimEnd();
      return `<!-- locale: ${locale} -->\n\n${markdown}`;
    }).join('\n\n---\n\n') + '\n'
  );
}

export interface RenderedDocument {
  locale: Locale;
  title: string;
  severity: Severity;
  severityLabel: string;
  frequency: Frequency;
  frequencyLabel: string;
  stepsToReproduce: string[];
  expectedResult: string;
  actualResult: string;
  notes: string;
  markdown: string;
}

export interface RenderJsonOptions {
  /** Defaults to all three locales in the order zh, en, ja. */
  locales?: readonly Locale[];
  /** Defaults to `report.updatedAt`. */
  exportedAt?: string;
  overrides?: Partial<Record<Locale, string>>;
}

export interface RenderedJsonPayload {
  schema: 'bugtri.report.v1';
  exportedAt: string;
  preset: OutputPreset;
  severity: Severity;
  frequency: Frequency;
  environment: EnvironmentInfo;
  documents: Partial<Record<Locale, RenderedDocument>>;
}

function buildDocument(report: BugReport, locale: Locale, preset: OutputPreset, override?: string): RenderedDocument {
  const content = report.contents[locale];
  const steps = cleanSteps(content.steps);
  return {
    locale,
    title: cleanInline(content.title),
    severity: report.severity,
    severityLabel: SEVERITY_LABELS[locale][report.severity],
    frequency: report.frequency,
    frequencyLabel: FREQUENCY_LABELS[locale][report.frequency],
    stepsToReproduce: steps,
    expectedResult: cleanMultiline(content.expected),
    actualResult: cleanMultiline(content.actual),
    notes: cleanMultiline(content.notes),
    markdown: resolveMarkdown(report, locale, preset, override),
  };
}

/**
 * Structured JSON export. `documents.<locale>.markdown` is byte-for-byte identical
 * to `renderReport(report, locale, preset)` unless a preview override is supplied.
 */
export function renderJson(
  report: BugReport,
  preset: OutputPreset,
  options: RenderJsonOptions = {},
): string {
  const locales = options.locales ?? LOCALES;
  const overrides = options.overrides ?? {};
  const documents: Partial<Record<Locale, RenderedDocument>> = {};
  for (const locale of locales) {
    documents[locale] = buildDocument(report, locale, preset, overrides[locale]);
  }

  const payload: RenderedJsonPayload = {
    schema: 'bugtri.report.v1',
    exportedAt: options.exportedAt ?? report.updatedAt,
    preset,
    severity: report.severity,
    frequency: report.frequency,
    environment: { ...report.environment },
    documents,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}
