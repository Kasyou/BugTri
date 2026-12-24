import { describe, expect, it } from 'vitest';
import {
  ENVIRONMENT_FIELDS,
  FREQUENCY_LABELS,
  PRESET_DESCRIPTIONS,
  renderAllLocales,
  renderJson,
  renderReport,
  resolveMarkdown,
  SECTION_LABELS,
  SEVERITY_LABELS,
  type RenderedJsonPayload,
} from '../src/core/renderer';
import {
  FREQUENCIES,
  LOCALES,
  OUTPUT_PRESETS,
  SEVERITIES,
  type BugReport,
  type Locale,
  type OutputPreset,
  type ReportContent,
} from '../src/core/types';

/* --------------------------------- Fixtures -------------------------------- */

const CONTENT: Record<Locale, ReportContent> = {
  zh: {
    title: '点击「导出」后接口返回 500',
    steps: ['打开订单列表', '选择订单 #20481\n点击「导出」按钮\n等待响应'],
    expected: '导出文件开始下载，并提示成功。\n文件名包含订单号。',
    actual: '页面提示「服务器错误」，没有文件下载。',
    notes: '临时规避：刷新页面后重试可以成功导出。',
  },
  en: {
    title: 'Export API returns 500 after clicking Export',
    steps: ['Open the order list', 'Select order #20481\nClick "Export"\nWait for the response'],
    expected: 'The export file downloads and a success message appears.\nThe filename includes the order number.',
    actual: 'The page shows "Server error" and no file is downloaded.',
    notes: 'Workaround: refresh the page and retry the export.',
  },
  ja: {
    title: '「エクスポート」クリック後に API が 500 を返す',
    steps: ['注文一覧を開く', '注文 #20481 を選択する\n「エクスポート」をクリックする\n応答を待つ'],
    expected:
      'エクスポートファイルがダウンロードされ、成功メッセージが表示されます。\nファイル名に注文番号が含まれます。',
    actual: '画面に「サーバーエラー」と表示され、ファイルはダウンロードされません。',
    notes: '回避策：ページを再読み込みして再試行すると成功します。',
  },
};

function cloneContent(content: ReportContent): ReportContent {
  return { ...content, steps: [...content.steps] };
}

function makeReport(overrides: Partial<BugReport> = {}): BugReport {
  return {
    schemaVersion: 1,
    id: 'bug-fixture-1',
    createdAt: '2026-12-24T07:00:00.000Z',
    updatedAt: '2026-12-24T07:15:22.994Z',
    severity: 'critical',
    frequency: 'sometimes',
    environment: {
      url: 'https://shop.example.test/orders/20481?q=<test>&x=1',
      pageTitle: 'Order #20481 — <Admin> & "QA"',
      os: 'Windows 10/11',
      browser: 'Chrome 131.0.0.0',
      language: 'ja-JP',
      timezone: 'Asia/Tokyo',
      viewport: '1440 × 900',
      timestamp: '2026-12-24T07:15:22.994Z',
    },
    contents: {
      zh: cloneContent(CONTENT.zh),
      en: cloneContent(CONTENT.en),
      ja: cloneContent(CONTENT.ja),
    },
    ...overrides,
  };
}

function withContent(report: BugReport, locale: Locale, patch: Partial<ReportContent>): BugReport {
  return {
    ...report,
    contents: {
      ...report.contents,
      [locale]: { ...cloneContent(report.contents[locale]), ...patch },
    },
  };
}

const MANDATED_LABELS: Record<
  Locale,
  { title: string; steps: string; expected: string; actual: string; frequency: string; environment: string; severity: string }
> = {
  zh: {
    title: '缺陷标题',
    steps: '复现步骤',
    expected: '预期结果',
    actual: '实际结果',
    frequency: '复现概率',
    environment: '环境',
    severity: '严重程度',
  },
  en: {
    title: 'Summary',
    steps: 'Steps to Reproduce',
    expected: 'Expected Result',
    actual: 'Actual Result',
    frequency: 'Frequency',
    environment: 'Environment',
    severity: 'Severity',
  },
  ja: {
    title: '不具合概要',
    steps: '再現手順',
    expected: '期待結果',
    actual: '実際結果',
    frequency: '発生頻度',
    environment: '環境',
    severity: '重要度',
  },
};

const REQUIRED_KEYS = [
  'title',
  'steps',
  'expected',
  'actual',
  'frequency',
  'environment',
  'severity',
] as const;

function headingFor(preset: OutputPreset, label: string): string {
  if (preset === 'redmine') return `h2. ${label}`;
  if (preset === 'slack') return `*${label}*`;
  return `## ${label}`;
}

/* ---------------------------------- Tests ---------------------------------- */

describe('section labels', () => {
  it('uses the mandated field names for every language', () => {
    for (const locale of LOCALES) {
      for (const key of REQUIRED_KEYS) {
        expect(SECTION_LABELS[locale][key]).toBe(MANDATED_LABELS[locale][key]);
      }
      expect(SECTION_LABELS[locale].notes.length).toBeGreaterThan(0);
      expect(SECTION_LABELS[locale].emptyTitle.length).toBeGreaterThan(0);
      expect(SECTION_LABELS[locale].emptySteps.length).toBeGreaterThan(0);
      expect(SECTION_LABELS[locale].emptyValue.length).toBeGreaterThan(0);
    }
  });

  it('has localized severity, frequency and environment labels with no empty values', () => {
    for (const locale of LOCALES) {
      for (const severity of SEVERITIES) {
        expect(SEVERITY_LABELS[locale][severity].trim().length).toBeGreaterThan(0);
      }
      for (const frequency of FREQUENCIES) {
        expect(FREQUENCY_LABELS[locale][frequency].trim().length).toBeGreaterThan(0);
      }
    }
    expect(SEVERITY_LABELS.ja.critical).toBe('致命的');
    expect(FREQUENCY_LABELS.ja.always).toBe('必ず発生');
    expect(SEVERITY_LABELS.zh.blocker).toBe('阻断');
    expect(FREQUENCY_LABELS.en.rare).toBe('Rarely');

    expect(ENVIRONMENT_FIELDS.map((field) => field.key)).toEqual([
      'url',
      'pageTitle',
      'os',
      'browser',
      'language',
      'timezone',
      'viewport',
      'timestamp',
    ]);
    for (const field of ENVIRONMENT_FIELDS) {
      for (const locale of LOCALES) {
        expect(field.labels[locale].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('documents all four presets', () => {
    for (const preset of OUTPUT_PRESETS) {
      expect(PRESET_DESCRIPTIONS[preset].trim().length).toBeGreaterThan(0);
    }
    expect(PRESET_DESCRIPTIONS.redmine).toContain('Textile');
    expect(PRESET_DESCRIPTIONS.slack).toContain('mrkdwn');
  });
});

describe.each(LOCALES)('renderer for locale %s', (locale) => {
  const report = makeReport();
  const content = report.contents[locale];
  const labels = MANDATED_LABELS[locale];

  it.each(OUTPUT_PRESETS)('renders native headings and localized content for preset %s', (preset) => {
    const markdown = renderReport(report, locale, preset);

    expect(typeof markdown).toBe('string');
    expect(markdown.length).toBeGreaterThan(100);
    expect(markdown.endsWith('\n')).toBe(true);
    expect(markdown.endsWith('\n\n')).toBe(false);

    for (const key of REQUIRED_KEYS) {
      expect(markdown).toContain(headingFor(preset, labels[key]));
    }
    expect(markdown).toContain(headingFor(preset, SECTION_LABELS[locale].notes));

    // Title and fields come from the requested locale only: no fallback to another language.
    expect(markdown).toContain(content.title);
    expect(markdown).toContain(content.actual);
    for (const line of content.expected.split('\n')) {
      expect(markdown).toContain(line);
    }
    for (const step of content.steps) {
      const [firstLine, ...rest] = step.split('\n');
      expect(markdown).toContain(firstLine);
      for (const line of rest) {
        expect(markdown).toContain(line.trim());
      }
    }
    expect(markdown).toContain(content.notes);

    // Localized metadata labels.
    expect(markdown).toContain(SEVERITY_LABELS[locale][report.severity]);
    expect(markdown).toContain(FREQUENCY_LABELS[locale][report.frequency]);
    expect(markdown).toContain(report.environment.os);
    expect(markdown).toContain(report.environment.browser);
    expect(markdown).toContain(report.environment.viewport);
    expect(markdown).toContain(report.environment.timestamp);

    // Never leak headings or content from another language.
    for (const other of LOCALES.filter((item) => item !== locale)) {
      expect(markdown).not.toContain(headingFor(preset, MANDATED_LABELS[other].title));
      expect(markdown).not.toContain(report.contents[other].title);
    }
  });

  it.each(OUTPUT_PRESETS)('keeps all seven required sections in order for preset %s', (preset) => {
    const markdown = renderReport(report, locale, preset);
    const indexes = REQUIRED_KEYS.map((key) => markdown.indexOf(headingFor(preset, labels[key])));
    for (const index of indexes) expect(index).toBeGreaterThanOrEqual(0);
    const sorted = [...indexes].sort((a, b) => a - b);
    expect(indexes).toEqual(sorted);
    expect(markdown.indexOf(headingFor(preset, SECTION_LABELS[locale].notes))).toBeGreaterThan(
      indexes[indexes.length - 1],
    );
  });

  it.each(OUTPUT_PRESETS)('omits the notes section when notes are blank for preset %s', (preset) => {
    const withoutNotes = withContent(report, locale, { notes: '   \n  ' });
    const markdown = renderReport(withoutNotes, locale, preset);
    expect(markdown).not.toContain(headingFor(preset, SECTION_LABELS[locale].notes));
    expect(markdown).not.toContain(content.notes);
  });

  it.each(OUTPUT_PRESETS)('renders an empty draft gracefully for preset %s', (preset) => {
    const empty = makeReport();
    const emptyContent: ReportContent = { title: '', steps: [''], expected: '', actual: '', notes: '' };
    empty.contents = { zh: { ...emptyContent }, en: { ...emptyContent }, ja: { ...emptyContent } };
    empty.environment = {
      url: '',
      pageTitle: '',
      os: '',
      browser: '',
      language: '',
      timezone: '',
      viewport: '',
      timestamp: '',
    };

    const markdown = renderReport(empty, locale, preset);
    expect(markdown).not.toMatch(/undefined|null|NaN|\[object Object\]/);
    expect(markdown).toContain(SECTION_LABELS[locale].emptyTitle);
    expect(markdown).toContain(SECTION_LABELS[locale].emptySteps);
    expect(markdown.split(SECTION_LABELS[locale].emptyValue).length - 1).toBeGreaterThanOrEqual(2);
    expect(markdown).toContain('—');
    expect(markdown).not.toContain(headingFor(preset, SECTION_LABELS[locale].notes));

    for (const key of REQUIRED_KEYS) {
      expect(markdown).toContain(headingFor(preset, labels[key]));
    }
  });

  it.each(OUTPUT_PRESETS)('is deterministic and pure for preset %s', (preset) => {
    const before = JSON.stringify(report);
    const first = renderReport(report, locale, preset);
    const second = renderReport(report, locale, preset);
    expect(first).toBe(second);
    expect(JSON.stringify(report)).toBe(before);
  });
});

describe('preset-specific formats', () => {
  const report = makeReport();

  it('Jira: Markdown sections, numbered steps with indented continuations and environment bullets', () => {
    const md = renderReport(report, 'en', 'jira');
    expect(md.startsWith('## Summary\n\nExport API returns 500 after clicking Export')).toBe(true);
    expect(md).toContain('1. Open the order list\n2. Select order #20481\n   Click "Export"\n   Wait for the response');
    expect(md).toContain('## Environment\n\n');
    expect(md).toContain('- **URL:** https://shop.example.test/orders/20481?q=<test>&x=1');
    expect(md).toContain('- **Page title:** Order #20481 — <Admin> & "QA"');
    expect(md).toContain('- **OS:** Windows 10/11');
    expect(md).toContain('- **Browser:** Chrome 131.0.0.0');
    expect(md).toContain('- **Language:** ja-JP');
    expect(md).toContain('- **Time zone:** Asia/Tokyo');
    expect(md).toContain('- **Viewport:** 1440 × 900');
    expect(md).toContain('- **Captured:** 2026-12-24T07:15:22.994Z');
    expect(md).toContain('## Frequency\n\nSometimes');
    expect(md).toContain('## Severity\n\nCritical');
    expect(md).toContain('## Notes\n\nWorkaround: refresh the page and retry the export.');
    expect(md).not.toContain('h2.');
    expect(md).not.toContain('*Summary*');
  });

  it('Backlog: compact headings immediately followed by content and hard-break environment rows', () => {
    const md = renderReport(report, 'ja', 'backlog');
    expect(md.startsWith('## 不具合概要\n「エクスポート」クリック後に API が 500 を返す')).toBe(true);
    expect(md).toContain('## 再現手順\n1. 注文一覧を開く');
    expect(md).toContain('## 期待結果\nエクスポートファイルがダウンロードされ');
    expect(md).toContain('## 実際結果\n画面に「サーバーエラー」と表示され');
    expect(md).toContain('## 発生頻度\n時々発生');
    expect(md).toContain('## 重要度\n致命的');
    expect(md).toContain(
      '## 環境\nURL: https://shop.example.test/orders/20481?q=<test>&x=1  \nページタイトル: Order #20481 — <Admin> & "QA"  \nOS: Windows 10/11  \nブラウザ: Chrome 131.0.0.0  \n言語: ja-JP  \nタイムゾーン: Asia/Tokyo  \nビューポート: 1440 × 900  \n取得日時: 2026-12-24T07:15:22.994Z\n\n## 重要度',
    );
    expect(md).not.toContain('- **');
    expect(md).not.toContain('h2.');
    expect(md).not.toContain('*不具合概要*');
  });

  it('Redmine: Textile-friendly h2. headings, # ordered steps and *label:* environment rows', () => {
    const md = renderReport(report, 'zh', 'redmine');
    expect(md.startsWith('h2. 缺陷标题\n\n点击「导出」后接口返回 500')).toBe(true);
    expect(md).toContain(
      'h2. 复现步骤\n\n# 打开订单列表\n# 选择订单 #20481 点击「导出」按钮 等待响应',
    );
    expect(md).toContain('h2. 预期结果\n\n导出文件开始下载，并提示成功。\n文件名包含订单号。');
    expect(md).toContain('*URL:* https://shop.example.test/orders/20481?q=<test>&x=1');
    expect(md).toContain('*操作系统:* Windows 10/11');
    expect(md).toContain('*浏览器:* Chrome 131.0.0.0');
    expect(md).toContain('*视口:* 1440 × 900');
    expect(md).toContain('*采集时间:* 2026-12-24T07:15:22.994Z');
    expect(md).toContain('h2. 严重程度\n\n严重');
    expect(md).toContain('h2. 备注\n\n临时规避');
    expect(md).not.toContain('## 缺陷标题');
    expect(md).not.toContain('**URL:**');
  });

  it('Slack: compact bold labels, bullet environment summary and flattened steps', () => {
    const md = renderReport(report, 'en', 'slack');
    expect(md.startsWith('*Summary*\nExport API returns 500 after clicking Export\n*Steps to Reproduce*')).toBe(true);
    expect(md).toContain('*Steps to Reproduce*\n1. Open the order list\n2. Select order #20481 / Click "Export" / Wait for the response');
    expect(md).toContain('*Expected Result*\nThe export file downloads and a success message appears.\nThe filename includes the order number.');
    expect(md).toContain('*Actual Result*\nThe page shows "Server error" and no file is downloaded.');
    expect(md).toContain('*Frequency*\nSometimes');
    expect(md).toContain('*Environment*');
    expect(md).toContain('• OS: Windows 10/11 · Browser: Chrome 131.0.0.0');
    expect(md).toContain('• Language: ja-JP · Time zone: Asia/Tokyo · Viewport: 1440 × 900');
    expect(md).toContain('• URL: https://shop.example.test/orders/20481?q=&lt;test&gt;&amp;x=1');
    expect(md).toContain('• Page title: Order #20481 — &lt;Admin&gt; &amp; "QA"');
    expect(md).toContain('• Captured: 2026-12-24T07:15:22.994Z');
    expect(md).toContain('*Severity*\nCritical');
    expect(md).toContain('*Notes*\nWorkaround: refresh the page and retry the export.');
    expect(md).not.toContain('\n\n');
    expect(md).not.toContain('## Summary');
    expect(md).not.toContain('h2.');
  });
});

describe('steps, whitespace and special characters', () => {
  it('filters blank steps, trims whitespace and numbers the remaining steps consecutively', () => {
    const report = withContent(makeReport(), 'en', {
      steps: ['  First step  ', '   ', '', 'Second step\n  continued line', '\n'],
    });
    const jira = renderReport(report, 'en', 'jira');
    expect(jira).toContain('1. First step\n2. Second step\n   continued line');
    expect(jira).not.toContain('3. ');

    const backlog = renderReport(report, 'en', 'backlog');
    expect(backlog).toContain('## Steps to Reproduce\n1. First step\n2. Second step\n   continued line');

    const redmine = renderReport(report, 'en', 'redmine');
    expect(redmine).toContain('# First step\n# Second step continued line');

    const slack = renderReport(report, 'en', 'slack');
    expect(slack).toContain('1. First step\n2. Second step / continued line');
  });

  it('handles an empty steps array like a blank step list', () => {
    const report = withContent(makeReport(), 'en', { steps: [] });
    for (const preset of OUTPUT_PRESETS) {
      const md = renderReport(report, 'en', preset);
      expect(md).toContain(SECTION_LABELS.en.emptySteps);
      expect(md).not.toContain('1. ');
    }
  });

  it('normalizes CRLF line endings in content', () => {
    const report = withContent(makeReport(), 'en', {
      expected: 'Line one\r\nLine two\r\n',
      actual: 'Actual one\r\nActual two',
      steps: ['Step one\r\ncontinued\r\n'],
    });
    const jira = renderReport(report, 'en', 'jira');
    expect(jira).not.toContain('\r');
    expect(jira).toContain('1. Step one\n   continued');
    expect(jira).toContain('Line one\nLine two');
    expect(jira).toContain('Actual one\nActual two');
  });

  it('preserves Markdown special characters literally in Markdown/Textile presets', () => {
    const special =
      'Special: *bold* _under_ `code` [link](https://example.test/?a=1&b=2) <script>alert("x")</script> 日本語 😀';
    const report = withContent(makeReport(), 'en', { title: special });

    for (const preset of ['jira', 'backlog', 'redmine'] as const) {
      const md = renderReport(report, 'en', preset);
      expect(md).toContain(special);
      expect(md).toContain('日本語 😀');
    }
  });

  it('escapes Slack control characters (&, <, >) in every user-provided field', () => {
    const report = withContent(makeReport(), 'en', {
      title: 'A & B < C > D',
      steps: ['Open <b> & click >'],
      expected: 'x < y && y > z',
      actual: 'Error <500> & timeout',
      notes: 'See <https://example.test/?a=1&b=2>',
    });
    const slack = renderReport(report, 'en', 'slack');

    expect(slack).toContain('*Summary*\nA &amp; B &lt; C &gt; D');
    expect(slack).toContain('1. Open &lt;b&gt; &amp; click &gt;');
    expect(slack).toContain('x &lt; y &amp;&amp; y &gt; z');
    expect(slack).toContain('Error &lt;500&gt; &amp; timeout');
    expect(slack).toContain('See &lt;https://example.test/?a=1&amp;b=2&gt;');
    // Raw control characters from user content must not survive in Slack mrkdwn.
    expect(slack).not.toContain('A & B < C > D');
    expect(slack).not.toContain('<https://example.test/?a=1&b=2>');
  });

  it('collapses newlines and repeated whitespace in the title but keeps expected/actual paragraphs', () => {
    const report = withContent(makeReport(), 'en', {
      title: '  Multi\nline   title  ',
      expected: 'First paragraph\nSecond line',
    });
    const jira = renderReport(report, 'en', 'jira');
    expect(jira).toContain('## Summary\n\nMulti line title');
    expect(jira).toContain('First paragraph\nSecond line');
  });

  it('keeps user text from being interpreted as a locale switch (no cross-language content)', () => {
    const report = withContent(makeReport(), 'ja', { title: '不具合の概要だけ' });
    const enMarkdown = renderReport(report, 'en', 'jira');
    const jaMarkdown = renderReport(report, 'ja', 'jira');
    expect(jaMarkdown).toContain('不具合の概要だけ');
    expect(enMarkdown).not.toContain('不具合の概要だけ');
    expect(enMarkdown).toContain('Export API returns 500 after clicking Export');
  });
});

describe('minimal drafts with environment values missing', () => {
  it('shows em dashes for empty environment values in Jira, Backlog and Redmine', () => {
    const report = makeReport();
    report.environment = {
      url: '',
      pageTitle: '   ',
      os: '',
      browser: '',
      language: '',
      timezone: '',
      viewport: '',
      timestamp: '',
    };
    for (const preset of ['jira', 'backlog', 'redmine'] as const) {
      const md = renderReport(report, 'en', preset);
      expect(md.split('—').length - 1).toBeGreaterThanOrEqual(8);
    }
    const slack = renderReport(report, 'en', 'slack');
    expect(slack).toContain('• URL: —');
    expect(slack).toContain('• Captured: —');
  });

  it('falls back to placeholders when only one field is missing', () => {
    const report = withContent(makeReport(), 'en', { expected: '', actual: 'Only actual present' });
    const jira = renderReport(report, 'en', 'jira');
    expect(jira).toContain('## Expected Result\n\n(Not provided)');
    expect(jira).toContain('## Actual Result\n\nOnly actual present');
  });
});

describe('resolveMarkdown and renderAllLocales', () => {
  const report = makeReport();

  it('uses generated Markdown when no override is provided and honors explicit overrides (including empty)', () => {
    expect(resolveMarkdown(report, 'en', 'jira')).toBe(renderReport(report, 'en', 'jira'));
    expect(resolveMarkdown(report, 'en', 'jira', 'custom')).toBe('custom');
    expect(resolveMarkdown(report, 'en', 'jira', '')).toBe('');
    expect(resolveMarkdown(report, 'en', 'jira', undefined)).toBe(renderReport(report, 'en', 'jira'));
  });

  it('renders all three languages in zh, en, ja order with invisible locale markers', () => {
    const combined = renderAllLocales(report, 'backlog');
    const zhIndex = combined.indexOf('<!-- locale: zh -->');
    const enIndex = combined.indexOf('<!-- locale: en -->');
    const jaIndex = combined.indexOf('<!-- locale: ja -->');

    expect(zhIndex).toBe(0);
    expect(enIndex).toBeGreaterThan(zhIndex);
    expect(jaIndex).toBeGreaterThan(enIndex);
    expect(combined.split('\n\n---\n\n')).toHaveLength(3);
    expect(combined).toContain(renderReport(report, 'zh', 'backlog').trimEnd());
    expect(combined).toContain(renderReport(report, 'en', 'backlog').trimEnd());
    expect(combined).toContain(renderReport(report, 'ja', 'backlog').trimEnd());
    expect(combined.endsWith('\n')).toBe(true);
  });

  it('applies preview overrides per locale without affecting the others', () => {
    const combined = renderAllLocales(report, 'slack', { overrides: { en: 'MANUAL EN' } });
    expect(combined).toContain('<!-- locale: en -->\n\nMANUAL EN');
    expect(combined).not.toContain(report.contents.en.title);
    expect(combined).toContain(report.contents.zh.title);
    expect(combined).toContain(report.contents.ja.title);
    expect(combined).not.toContain('undefined');
  });
});

describe('JSON export', () => {
  const report = makeReport();

  it('returns valid JSON that round-trips and embeds native Markdown for all locales', () => {
    const json = renderJson(report, 'jira');
    const parsed = JSON.parse(json) as RenderedJsonPayload;

    expect(parsed.schema).toBe('bugtri.report.v1');
    expect(parsed.preset).toBe('jira');
    expect(parsed.exportedAt).toBe(report.updatedAt);
    expect(parsed.severity).toBe('critical');
    expect(parsed.frequency).toBe('sometimes');
    expect(parsed.environment).toEqual(report.environment);
    expect(Object.keys(parsed.documents)).toEqual(['zh', 'en', 'ja']);

    for (const locale of LOCALES) {
      const doc = parsed.documents[locale];
      expect(doc).toBeDefined();
      expect(doc?.locale).toBe(locale);
      expect(doc?.title).toBe(report.contents[locale].title);
      expect(doc?.severity).toBe('critical');
      expect(doc?.severityLabel).toBe(SEVERITY_LABELS[locale].critical);
      expect(doc?.frequency).toBe('sometimes');
      expect(doc?.frequencyLabel).toBe(FREQUENCY_LABELS[locale].sometimes);
      expect(doc?.stepsToReproduce).toEqual(report.contents[locale].steps.map((step) => step.trim()));
      expect(doc?.expectedResult).toBe(report.contents[locale].expected);
      expect(doc?.actualResult).toBe(report.contents[locale].actual);
      expect(doc?.notes).toBe(report.contents[locale].notes);
      expect(doc?.markdown).toBe(renderReport(report, locale, 'jira'));
    }

    // JSON round-trip stability.
    expect(JSON.parse(JSON.stringify(parsed))).toEqual(parsed);
  });

  it.each(OUTPUT_PRESETS)('embeds the preset-specific Markdown for every locale in %s', (preset) => {
    const parsed = JSON.parse(renderJson(report, preset)) as RenderedJsonPayload;
    expect(parsed.preset).toBe(preset);
    for (const locale of LOCALES) {
      expect(parsed.documents[locale]?.markdown).toBe(renderReport(report, locale, preset));
    }
    if (preset === 'redmine') {
      expect(parsed.documents.ja?.markdown).toContain('h2. 不具合概要');
    }
    if (preset === 'slack') {
      expect(parsed.documents.zh?.markdown).toContain('*缺陷标题*');
    }
    if (preset === 'backlog') {
      expect(parsed.documents.en?.markdown).toContain('## Summary\nExport API returns 500');
    }
  });

  it('supports a locale subset and a custom exportedAt timestamp', () => {
    const parsed = JSON.parse(
      renderJson(report, 'redmine', { locales: ['ja'], exportedAt: '2026-12-31T00:00:00.000Z' }),
    ) as RenderedJsonPayload;

    expect(parsed.exportedAt).toBe('2026-12-31T00:00:00.000Z');
    expect(Object.keys(parsed.documents)).toEqual(['ja']);
    expect(parsed.documents.zh).toBeUndefined();
    expect(parsed.documents.ja?.markdown).toContain('h2. 不具合概要');
  });

  it('embeds manual preview overrides in JSON Markdown while keeping structured fields intact', () => {
    const parsed = JSON.parse(
      renderJson(report, 'slack', { overrides: { en: 'MANUAL SLACK EN', ja: '' } }),
    ) as RenderedJsonPayload;

    expect(parsed.documents.en?.markdown).toBe('MANUAL SLACK EN');
    expect(parsed.documents.en?.title).toBe(report.contents.en.title);
    expect(parsed.documents.ja?.markdown).toBe('');
    expect(parsed.documents.zh?.markdown).toBe(renderReport(report, 'zh', 'slack'));
  });

  it('exports empty structured fields for an empty draft without placeholders in JSON data', () => {
    const empty = makeReport();
    const emptyContent: ReportContent = { title: '', steps: [''], expected: '', actual: '', notes: '' };
    empty.contents = { zh: { ...emptyContent }, en: { ...emptyContent }, ja: { ...emptyContent } };

    const parsed = JSON.parse(renderJson(empty, 'backlog')) as RenderedJsonPayload;
    expect(parsed.documents.en?.title).toBe('');
    expect(parsed.documents.en?.stepsToReproduce).toEqual([]);
    expect(parsed.documents.en?.expectedResult).toBe('');
    expect(parsed.documents.en?.actualResult).toBe('');
    expect(parsed.documents.en?.notes).toBe('');
    expect(parsed.documents.en?.markdown).toContain('(Untitled)');
    expect(parsed.documents.en?.markdown).toContain('(No steps provided)');
  });
});
