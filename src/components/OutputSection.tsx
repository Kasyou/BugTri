import { useCallback, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { getPhraseCategoryLabel, PHRASE_CARDS, PHRASE_CATEGORY_META } from '../core/phrases';
import {
  renderAllLocales,
  renderJson,
  renderReport,
} from '../core/renderer';
import {
  LOCALES,
  OUTPUT_PRESETS,
  type BugReport,
  type Locale,
  type OutputPreset,
  type PhraseCategory,
} from '../core/types';
import {
  fmt,
  LANGUAGE_NAMES,
  LOCALE_HTML_LANG,
  PRESET_NAMES,
  type UiStrings,
} from '../i18n';
import { copyTextToClipboard, downloadText } from '../lib/clipboard';
import type { Notify } from '../lib/notify';
import { Icon } from './Icon';

export type PhraseInsertField = 'title' | 'expected' | 'actual' | 'notes';

interface OutputSectionProps {
  t: UiStrings;
  uiLocale: Locale;
  activeLocale: Locale;
  report: BugReport;
  preset: OutputPreset;
  previewOverrides: Partial<Record<Locale, string>>;
  onSelectLocale: (locale: Locale) => void;
  onPresetChange: (preset: OutputPreset) => void;
  onOverrideChange: (locale: Locale, value: string) => void;
  onResetOverride: (locale: Locale) => void;
  onInsertPhrase: (field: PhraseInsertField, text: string) => void;
  onNotify: Notify;
}

const LANG_SHORT: Record<Locale, string> = { zh: 'ZH', en: 'EN', ja: 'JA' };

const PHRASE_INSERT_BUTTONS: { field: PhraseInsertField; labelKey: 'phrases.insertTitle' | 'phrases.insertExpected' | 'phrases.insertActual' | 'phrases.insertNotes' }[] = [
  { field: 'title', labelKey: 'phrases.insertTitle' },
  { field: 'expected', labelKey: 'phrases.insertExpected' },
  { field: 'actual', labelKey: 'phrases.insertActual' },
  { field: 'notes', labelKey: 'phrases.insertNotes' },
];

function safeFileStamp(updatedAt: string): string {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return 'draft';
  return date.toISOString().slice(0, 10);
}

export function OutputSection({
  t,
  uiLocale,
  activeLocale,
  report,
  preset,
  previewOverrides,
  onSelectLocale,
  onPresetChange,
  onOverrideChange,
  onResetOverride,
  onInsertPhrase,
  onNotify,
}: OutputSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<PhraseCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  const activeLanguage = LANGUAGE_NAMES[activeLocale];
  const generatedMarkdown = useMemo(
    () => renderReport(report, activeLocale, preset),
    [activeLocale, preset, report],
  );
  const override = previewOverrides[activeLocale];
  const isOverridden = override !== undefined;
  const displayedMarkdown = isOverridden ? override : generatedMarkdown;

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PHRASE_CARDS.filter((card) => {
      if (categoryFilter !== 'all' && card.category !== categoryFilter) return false;
      if (!query) return true;
      return [card.zh, card.en, card.ja, card.pitfall, card.id].some((text) =>
        text.toLowerCase().includes(query),
      );
    });
  }, [categoryFilter, search]);

  const handleCopyCurrent = useCallback(async () => {
    const copied = await copyTextToClipboard(displayedMarkdown);
    onNotify(copied ? t['output.copied'] : t['output.copyFailed'], copied ? 'success' : 'error');
  }, [displayedMarkdown, onNotify, t]);

  const handleCopyAll = useCallback(async () => {
    const combined = renderAllLocales(report, preset, { overrides: previewOverrides });
    const copied = await copyTextToClipboard(combined);
    onNotify(copied ? t['output.copiedAll'] : t['output.copyFailed'], copied ? 'success' : 'error');
  }, [onNotify, preset, previewOverrides, report, t]);

  const handleDownloadMarkdown = useCallback(() => {
    try {
      const combined = renderAllLocales(report, preset, { overrides: previewOverrides });
      const filename = `bugtri-report-${preset}-${safeFileStamp(report.updatedAt)}.md`;
      downloadText(combined, filename, 'text/markdown;charset=utf-8');
      onNotify(t['output.downloadedMd'], 'success');
    } catch {
      onNotify(t['output.downloadFailed'], 'error');
    }
  }, [onNotify, preset, previewOverrides, report, t]);

  const handleDownloadJson = useCallback(() => {
    try {
      const json = renderJson(report, preset, { overrides: previewOverrides });
      const filename = `bugtri-report-${preset}-${safeFileStamp(report.updatedAt)}.json`;
      downloadText(json, filename, 'application/json;charset=utf-8');
      onNotify(t['output.downloadedJson'], 'success');
    } catch {
      onNotify(t['output.downloadFailed'], 'error');
    }
  }, [onNotify, preset, previewOverrides, report, t]);

  const handleInsert = useCallback(
    (field: PhraseInsertField, text: string) => {
      onInsertPhrase(field, text);
      const button = PHRASE_INSERT_BUTTONS.find((item) => item.field === field);
      const fieldLabel = button ? t[button.labelKey] : field;
      onNotify(fmt(t['phrases.insertedTo'], { language: activeLanguage, field: fieldLabel }), 'success');
    },
    [activeLanguage, onInsertPhrase, onNotify, t],
  );

  const handleTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      let offset = 0;
      if (event.key === 'ArrowRight') offset = 1;
      else if (event.key === 'ArrowLeft') offset = -1;
      else if (event.key === 'Home') offset = -index;
      else if (event.key === 'End') offset = LOCALES.length - 1 - index;
      else return;

      event.preventDefault();
      const nextLocale = LOCALES[(index + offset + LOCALES.length) % LOCALES.length];
      onSelectLocale(nextLocale);
      window.requestAnimationFrame(() => {
        document.getElementById(`output-tab-${nextLocale}`)?.focus();
      });
    },
    [onSelectLocale],
  );

  const isFiltered = categoryFilter !== 'all' || search.trim() !== '';

  return (
    <section className="card section-card output-section" aria-labelledby="output-heading">
      <div className="section-heading">
        <span className="section-num" aria-hidden="true">03</span>
        <div>
          <h2 id="output-heading">{t['section.output.title']}</h2>
          <p>{t['section.output.desc']}</p>
        </div>
      </div>

      {/* ------------------------------ Live output ----------------------------- */}
      <div className="output-panel">
        <div className="subhead-row">
          <h3>{t['output.previewTitle']}</h3>
          <span className="editable-chip">
            <Icon name="type" size={12} />
            {t['output.editing']}
          </span>
        </div>

        <div className="preset-block">
          <span id="preset-label" className="mini-label">
            {t['output.presetLabel']}
          </span>
          <div className="segmented preset-segmented" role="group" aria-labelledby="preset-label">
            {OUTPUT_PRESETS.map((item) => (
              <button
                key={item}
                type="button"
                className={`segment-button${preset === item ? ' is-active' : ''}`}
                aria-pressed={preset === item}
                title={t[`output.preset.${item}`]}
                onClick={() => onPresetChange(item)}
              >
                {PRESET_NAMES[item]}
              </button>
            ))}
          </div>
          <p className="preset-description">{t[`output.preset.${preset}`]}</p>
        </div>

        <div className="output-tabs" role="tablist" aria-label={t['output.tabsLabel']}>
          {LOCALES.map((locale, index) => (
            <button
              key={locale}
              id={`output-tab-${locale}`}
              type="button"
              role="tab"
              className={`output-tab${activeLocale === locale ? ' is-active' : ''}`}
              aria-selected={activeLocale === locale}
              aria-controls="output-preview-panel"
              tabIndex={activeLocale === locale ? 0 : -1}
              lang={LOCALE_HTML_LANG[locale]}
              onClick={() => onSelectLocale(locale)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span>{LANGUAGE_NAMES[locale]}</span>
              {previewOverrides[locale] !== undefined && (
                <span
                  className="override-dot"
                  title={t['output.manualBadge']}
                  aria-label={t['output.manualBadge']}
                />
              )}
            </button>
          ))}
        </div>

        <div
          id="output-preview-panel"
          className="output-panel-body"
          role="tabpanel"
          aria-labelledby={`output-tab-${activeLocale}`}
        >
          <div className="preview-status-row">
            <span className="preview-for">
              {activeLanguage}
              {isOverridden && (
                <span className="override-badge">
                  <Icon name="type" size={12} />
                  {t['output.manualBadge']}
                </span>
              )}
            </span>
            {isOverridden && (
              <button
                type="button"
                className="btn btn-ghost btn-tiny"
                onClick={() => {
                  onResetOverride(activeLocale);
                  onNotify(t['output.autoReset'], 'info');
                }}
              >
                <Icon name="rotate" size={13} />
                <span>{t['output.resetAuto']}</span>
              </button>
            )}
          </div>

          <textarea
            className="output-preview"
            value={displayedMarkdown}
            onChange={(event) => onOverrideChange(activeLocale, event.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={`${t['output.previewTitle']} · ${activeLanguage}`}
            aria-describedby="output-edit-hint"
          />

          <div className="preview-foot">
            <p id="output-edit-hint" className="edit-hint">
              {t['output.editHint']}
            </p>
            <span className="char-count">{fmt(t['output.charCount'], { count: displayedMarkdown.length })}</span>
          </div>
        </div>

        <div className="output-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={handleCopyCurrent}>
            <Icon name="copy" size={14} />
            <span>{t['output.copyMarkdown']}</span>
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={handleCopyAll}>
            <Icon name="copy" size={14} />
            <span>{t['output.copyAll']}</span>
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={handleDownloadMarkdown}>
            <Icon name="download" size={14} />
            <span>{t['output.downloadMd']}</span>
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={handleDownloadJson}>
            <Icon name="file" size={14} />
            <span>{t['output.downloadJson']}</span>
          </button>
        </div>
      </div>

      {/* ---------------------------- Phrase library --------------------------- */}
      <div className="phrases-panel">
        <div className="phrases-head">
          <div>
            <h3>{t['phrases.title']}</h3>
            <p>{t['phrases.desc']}</p>
          </div>
          <span className="count-chip total-chip" aria-label={fmt(t['phrases.count'], { count: PHRASE_CARDS.length })}>
            {fmt(t['phrases.count'], { count: PHRASE_CARDS.length })}
          </span>
        </div>

        <div className="phrases-controls">
          <div className="search-box">
            <Icon name="search" size={15} />
            <input
              type="search"
              className="search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t['phrases.searchPlaceholder']}
              aria-label={t['phrases.search']}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="category-chips" role="group" aria-label={t['phrases.title']}>
            <button
              type="button"
              className={`chip${categoryFilter === 'all' ? ' is-active' : ''}`}
              aria-pressed={categoryFilter === 'all'}
              onClick={() => setCategoryFilter('all')}
            >
              {t['phrases.all']}
            </button>
            {PHRASE_CATEGORY_META.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`chip${categoryFilter === category.id ? ' is-active' : ''}`}
                aria-pressed={categoryFilter === category.id}
                title={uiLocale === 'zh' ? category.hintZh : uiLocale === 'ja' ? category.hintJa : category.hintEn}
                onClick={() => setCategoryFilter(category.id)}
              >
                {category[uiLocale]}
              </button>
            ))}
          </div>
        </div>

        <div className="insert-target-row">
          <span className="insert-target-label">{fmt(t['phrases.insertInto'], { language: activeLanguage })}</span>
          <span className="filtered-count" aria-live="polite">
            {filteredCards.length} / {PHRASE_CARDS.length}
          </span>
        </div>

        {filteredCards.length > 0 ? (
          <div className="phrase-list" tabIndex={0} aria-label={t['phrases.title']}>
            {filteredCards.map((card) => (
              <article key={card.id} className="phrase-card">
                <header className="phrase-card-head">
                  <span className="phrase-category">{getPhraseCategoryLabel(card.category, uiLocale)}</span>
                  <span className="phrase-id">{card.id}</span>
                </header>

                <div className="phrase-lines">
                  {LOCALES.map((locale) => (
                    <div
                      key={locale}
                      className={`phrase-line${locale === activeLocale ? ' is-active' : ''}`}
                      lang={LOCALE_HTML_LANG[locale]}
                    >
                      <span className="phrase-lang" aria-hidden="true">
                        {LANG_SHORT[locale]}
                      </span>
                      <p>{card[locale]}</p>
                    </div>
                  ))}
                </div>

                <div className="phrase-pitfall" role="note">
                  <span className="pitfall-badge">
                    <Icon name="alert" size={12} />
                    {t['phrases.pitfall']}
                  </span>
                  <p>{card.pitfall}</p>
                </div>

                <div className="phrase-actions">
                  {PHRASE_INSERT_BUTTONS.map((button) => (
                    <button
                      key={button.field}
                      type="button"
                      className="btn btn-ghost btn-tiny insert-button"
                      onClick={() => handleInsert(button.field, card[activeLocale])}
                      title={`${activeLanguage} · ${t[button.labelKey]}`}
                    >
                      <Icon name="plus" size={12} />
                      <span>{t[button.labelKey]}</span>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="phrases-empty">
            <Icon name="search" size={22} />
            <p className="phrases-empty-title">{t['phrases.noResults']}</p>
            <p className="phrases-empty-hint">{t['phrases.noResultsHint']}</p>
            {isFiltered && (
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                }}
              >
                {t['phrases.clearFilters']}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
