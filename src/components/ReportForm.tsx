import { useCallback, useState } from 'react';
import {
  FREQUENCY_LABELS,
  SEVERITY_LABELS,
} from '../core/renderer';
import {
  FREQUENCIES,
  SEVERITIES,
  type BugReport,
  type EnvironmentInfo,
  type Frequency,
  type Locale,
  type ReportContent,
  type Severity,
} from '../core/types';
import {
  CONTENT_PLACEHOLDERS,
  fmt,
  LANGUAGE_NAMES,
  type UiStrings,
} from '../i18n';
import { readEnvironment } from '../lib/extension';
import type { Notify } from '../lib/notify';
import { Icon } from './Icon';

interface ReportFormProps {
  t: UiStrings;
  uiLocale: Locale;
  activeLocale: Locale;
  report: BugReport;
  onContentChange: (patch: Partial<ReportContent>) => void;
  onMetaChange: (patch: Partial<Pick<BugReport, 'severity' | 'frequency'>>) => void;
  onReplaceEnvironment: (environment: EnvironmentInfo) => void;
  onNotify: Notify;
}

type EnvFieldKey = keyof EnvironmentInfo;
type LabelKey =
  | 'env.url'
  | 'env.pageTitle'
  | 'env.os'
  | 'env.browser'
  | 'env.language'
  | 'env.timezone'
  | 'env.viewport'
  | 'env.timestamp';

const ENV_FIELDS: {
  key: EnvFieldKey;
  labelKey: LabelKey;
  wide?: boolean;
  mono?: boolean;
}[] = [
  { key: 'url', labelKey: 'env.url', wide: true, mono: true },
  { key: 'pageTitle', labelKey: 'env.pageTitle', wide: true },
  { key: 'os', labelKey: 'env.os' },
  { key: 'browser', labelKey: 'env.browser' },
  { key: 'language', labelKey: 'env.language' },
  { key: 'timezone', labelKey: 'env.timezone' },
  { key: 'viewport', labelKey: 'env.viewport' },
  { key: 'timestamp', labelKey: 'env.timestamp', wide: true, mono: true },
];

export function ReportForm({
  t,
  uiLocale,
  activeLocale,
  report,
  onContentChange,
  onMetaChange,
  onReplaceEnvironment,
  onNotify,
}: ReportFormProps) {
  const [refreshing, setRefreshing] = useState(false);
  const content = report.contents[activeLocale];
  const placeholders = CONTENT_PLACEHOLDERS[activeLocale];
  const languageName = LANGUAGE_NAMES[activeLocale];

  const updateStep = useCallback(
    (index: number, value: string) => {
      const steps = [...report.contents[activeLocale].steps];
      steps[index] = value;
      onContentChange({ steps });
    },
    [activeLocale, onContentChange, report.contents],
  );

  const addStep = useCallback(() => {
    onContentChange({ steps: [...report.contents[activeLocale].steps, ''] });
  }, [activeLocale, onContentChange, report.contents]);

  const removeStep = useCallback(
    (index: number) => {
      const current = report.contents[activeLocale].steps;
      if (current.length <= 1) return;
      onContentChange({ steps: current.filter((_, stepIndex) => stepIndex !== index) });
    },
    [activeLocale, onContentChange, report.contents],
  );

  const moveStep = useCallback(
    (index: number, direction: -1 | 1) => {
      const current = report.contents[activeLocale].steps;
      const target = index + direction;
      if (target < 0 || target >= current.length) return;
      const steps = [...current];
      [steps[index], steps[target]] = [steps[target], steps[index]];
      onContentChange({ steps });
    },
    [activeLocale, onContentChange, report.contents],
  );

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const environment = await readEnvironment({ strict: true });
      onReplaceEnvironment(environment);
      onNotify(t['form.envRefreshed'], 'success');
    } catch {
      onNotify(t['form.envRefreshFailed'], 'error');
    } finally {
      setRefreshing(false);
    }
  }, [onNotify, onReplaceEnvironment, refreshing, t]);

  return (
    <section className="card section-card" aria-labelledby="form-heading">
      <div className="section-heading">
        <span className="section-num" aria-hidden="true">02</span>
        <div>
          <h2 id="form-heading">{t['section.form.title']}</h2>
          <p>{t['section.form.desc']}</p>
        </div>
      </div>

      <div className="editing-bar">
        <span className="lang-badge" lang={activeLocale === 'zh' ? 'zh-CN' : activeLocale}>
          {languageName}
        </span>
        <span>{fmt(t['form.editingIn'], { language: languageName })}</span>
      </div>

      <div className="form-body">
        <div className="field">
          <label htmlFor="bug-title">{t['form.titleLabel']}</label>
          <input
            id="bug-title"
            className="input"
            type="text"
            value={content.title}
            placeholder={placeholders.title}
            onChange={(event) => onContentChange({ title: event.target.value })}
            autoComplete="off"
          />
        </div>

        <div className="field-grid two meta-grid">
          <div className="field">
            <label htmlFor="bug-severity">{t['form.severity']}</label>
            <select
              id="bug-severity"
              className="select"
              value={report.severity}
              onChange={(event) => onMetaChange({ severity: event.target.value as Severity })}
            >
              {SEVERITIES.map((severity) => (
                <option key={severity} value={severity}>
                  {SEVERITY_LABELS[uiLocale][severity]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="bug-frequency">{t['form.frequency']}</label>
            <select
              id="bug-frequency"
              className="select"
              value={report.frequency}
              onChange={(event) => onMetaChange({ frequency: event.target.value as Frequency })}
            >
              {FREQUENCIES.map((frequency) => (
                <option key={frequency} value={frequency}>
                  {FREQUENCY_LABELS[uiLocale][frequency]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <div className="field-label-row">
            <span id="steps-label" className="field-label">
              {t['form.steps']}
            </span>
            <span className="count-chip" aria-hidden="true">
              {content.steps.length}
            </span>
          </div>
          <ol className="steps-list" aria-labelledby="steps-label">
            {content.steps.map((step, index) => (
              <li key={index} className="step-row">
                <span className="step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <textarea
                  className="textarea step-input"
                  rows={2}
                  value={step}
                  placeholder={placeholders.step}
                  aria-label={fmt(t['form.stepLabel'], { n: index + 1 })}
                  onChange={(event) => updateStep(index, event.target.value)}
                />
                <div className="step-actions">
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => moveStep(index, -1)}
                    disabled={index === 0}
                    title={t['form.moveUp']}
                    aria-label={t['form.moveUp']}
                  >
                    <Icon name="up" size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => moveStep(index, 1)}
                    disabled={index === content.steps.length - 1}
                    title={t['form.moveDown']}
                    aria-label={t['form.moveDown']}
                  >
                    <Icon name="down" size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-button danger-hover"
                    onClick={() => removeStep(index)}
                    disabled={content.steps.length <= 1}
                    title={t['form.removeStep']}
                    aria-label={t['form.removeStep']}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-ghost btn-small add-step" onClick={addStep}>
            <Icon name="plus" size={14} />
            <span>{t['form.addStep']}</span>
          </button>
        </div>

        <div className="field-grid two result-grid">
          <div className="field">
            <label htmlFor="bug-expected">{t['form.expected']}</label>
            <textarea
              id="bug-expected"
              className="textarea"
              rows={3}
              value={content.expected}
              placeholder={placeholders.expected}
              onChange={(event) => onContentChange({ expected: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="bug-actual">{t['form.actual']}</label>
            <textarea
              id="bug-actual"
              className="textarea"
              rows={3}
              value={content.actual}
              placeholder={placeholders.actual}
              onChange={(event) => onContentChange({ actual: event.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="bug-notes">{t['form.notes']}</label>
            <span className="optional-tag">{t['form.optional']}</span>
          </div>
          <textarea
            id="bug-notes"
            className="textarea"
            rows={2}
            value={content.notes}
            placeholder={placeholders.notes}
            onChange={(event) => onContentChange({ notes: event.target.value })}
          />
        </div>

        <div className="env-panel">
          <div className="env-head">
            <h3>
              <Icon name="camera" size={15} />
              <span>{t['form.envTitle']}</span>
            </h3>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Icon name="refresh" size={14} />
              )}
              <span>{t['form.refreshEnv']}</span>
            </button>
          </div>
          <p className="env-hint">{t['form.envHint']}</p>
          <div className="field-grid two env-grid">
            {ENV_FIELDS.map((field) => (
              <div key={field.key} className={`field${field.wide ? ' span-2' : ''}`}>
                <label htmlFor={`env-${field.key}`}>{t[field.labelKey]}</label>
                <input
                  id={`env-${field.key}`}
                  className={`input input-compact${field.mono ? ' mono' : ''}`}
                  type="text"
                  value={report.environment[field.key]}
                  onChange={(event) =>
                    onReplaceEnvironment({ ...report.environment, [field.key]: event.target.value })
                  }
                  autoComplete="off"
                  spellCheck={field.key === 'timestamp' || field.key === 'url' ? false : undefined}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
