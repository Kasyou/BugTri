import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyDraft } from './core/draft';
import { createBugTriStorage, type BugTriStorage } from './core/storage';
import type {
  BugReport,
  BugTriDraft,
  EnvironmentInfo,
  Locale,
  OutputPreset,
  ReportContent,
} from './core/types';
import { Header } from './components/Header';
import { Icon } from './components/Icon';
import { OutputSection, type PhraseInsertField } from './components/OutputSection';
import { ReportForm } from './components/ReportForm';
import { ScreenshotSection } from './components/ScreenshotSection';
import { detectInitialLocale, fmt, LANGUAGE_NAMES, LOCALE_HTML_LANG, UI_STRINGS } from './i18n';
import { readEnvironment } from './lib/extension';
import type { Notify, NotifyTone } from './lib/notify';
import type { SaveState } from './lib/saveState';

interface ToastState {
  id: number;
  message: string;
  tone: NotifyTone;
}

function appendToTitle(existing: string, phrase: string): string {
  const base = existing.trim();
  return base ? `${base} ${phrase}` : phrase;
}

function appendToParagraph(existing: string, phrase: string): string {
  const base = existing.trimEnd();
  return base ? `${base}\n${phrase}` : phrase;
}

function buildContentWithPhrase(
  content: ReportContent,
  field: PhraseInsertField,
  phrase: string,
): ReportContent {
  switch (field) {
    case 'title':
      return { ...content, title: appendToTitle(content.title, phrase) };
    case 'expected':
      return { ...content, expected: appendToParagraph(content.expected, phrase) };
    case 'actual':
      return { ...content, actual: appendToParagraph(content.actual, phrase) };
    case 'notes':
      return { ...content, notes: appendToParagraph(content.notes, phrase) };
    default: {
      const exhaustive: never = field;
      return exhaustive;
    }
  }
}

export function App() {
  const storageRef = useRef<BugTriStorage | null>(null);
  if (!storageRef.current) storageRef.current = createBugTriStorage();
  const storage = storageRef.current;

  const [draft, setDraft] = useState<BugTriDraft>(() => createEmptyDraft(detectInitialLocale()));
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle', kind: storage.kind });
  const [toast, setToast] = useState<ToastState | null>(null);

  const skipNextSaveRef = useRef(false);
  const saveEpochRef = useRef(0);
  const persistChainRef = useRef<Promise<void>>(Promise.resolve());
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  const t = UI_STRINGS[draft.uiLocale];
  const report = draft.report;

  const notify = useCallback<Notify>((message, tone = 'info') => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = LOCALE_HTML_LANG[draft.uiLocale];
    document.title = `BugTri — ${UI_STRINGS[draft.uiLocale]['app.tagline']}`;
  }, [draft.uiLocale]);

  // Load a saved draft, or auto-capture environment values for a fresh draft.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let stored: BugTriDraft | null = null;
      try {
        stored = await storage.load();
      } catch {
        stored = null;
      }
      if (cancelled) return;

      if (stored) {
        // Nothing changed yet: keep the stored timestamp and skip the first auto-save.
        skipNextSaveRef.current = true;
        setDraft(stored);
        setSaveState({ status: 'saved', savedAt: stored.savedAt, kind: storage.kind });
        setLoaded(true);
        return;
      }

      let environment: EnvironmentInfo | null = null;
      try {
        environment = await readEnvironment();
      } catch {
        environment = null;
      }
      if (cancelled) return;

      if (environment) {
        setDraft((previous) => ({
          ...previous,
          report: { ...previous.report, environment },
        }));
      }
      setLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [storage]);

  // Debounced local auto-save. Saves are serialized so an older write can never
  // finish after a newer one (and reset's clear is queued after pending writes).
  useEffect(() => {
    if (!loaded) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    setSaveState({ status: 'saving', kind: storage.kind });
    const epoch = ++saveEpochRef.current;
    const timer = window.setTimeout(() => {
      const toSave: BugTriDraft = { ...draft, savedAt: new Date().toISOString() };
      const operation = persistChainRef.current.then(() => storage.save(toSave));
      persistChainRef.current = operation.catch(() => {});
      operation
        .then(() => {
          if (saveEpochRef.current === epoch) {
            setSaveState({ status: 'saved', savedAt: toSave.savedAt, kind: storage.kind });
          }
        })
        .catch(() => {
          if (saveEpochRef.current === epoch) {
            setSaveState({ status: 'error', kind: storage.kind });
          }
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [draft, loaded, storage]);

  const handleUiLocaleChange = useCallback((locale: Locale) => {
    setDraft((previous) => ({ ...previous, uiLocale: locale, activeLocale: locale }));
  }, []);

  const handleActiveLocaleChange = useCallback((locale: Locale) => {
    setDraft((previous) => (previous.activeLocale === locale ? previous : { ...previous, activeLocale: locale }));
  }, []);

  const handlePresetChange = useCallback((preset: OutputPreset) => {
    setDraft((previous) =>
      previous.preset === preset ? previous : { ...previous, preset, previewOverrides: {} },
    );
  }, []);

  const handleContentChange = useCallback((patch: Partial<ReportContent>) => {
    const now = new Date().toISOString();
    setDraft((previous) => {
      const locale = previous.activeLocale;
      const overrides = { ...previous.previewOverrides };
      delete overrides[locale];
      return {
        ...previous,
        previewOverrides: overrides,
        report: {
          ...previous.report,
          updatedAt: now,
          contents: {
            ...previous.report.contents,
            [locale]: { ...previous.report.contents[locale], ...patch },
          },
        },
      };
    });
  }, []);

  const handleMetaChange = useCallback(
    (patch: Partial<Pick<BugReport, 'severity' | 'frequency'>>) => {
      const now = new Date().toISOString();
      setDraft((previous) => ({
        ...previous,
        report: { ...previous.report, ...patch, updatedAt: now },
      }));
    },
    [],
  );

  const handleReplaceEnvironment = useCallback((environment: EnvironmentInfo) => {
    const now = new Date().toISOString();
    setDraft((previous) => ({
      ...previous,
      report: { ...previous.report, environment, updatedAt: now },
    }));
  }, []);

  const handleOverrideChange = useCallback((locale: Locale, value: string) => {
    setDraft((previous) => ({
      ...previous,
      previewOverrides: { ...previous.previewOverrides, [locale]: value },
    }));
  }, []);

  const handleResetOverride = useCallback((locale: Locale) => {
    setDraft((previous) => {
      if (previous.previewOverrides[locale] === undefined) return previous;
      const overrides = { ...previous.previewOverrides };
      delete overrides[locale];
      return { ...previous, previewOverrides: overrides };
    });
  }, []);

  const handleInsertPhrase = useCallback((field: PhraseInsertField, text: string) => {
    const phrase = text.trim();
    if (!phrase) return;
    const now = new Date().toISOString();
    setDraft((previous) => {
      const locale = previous.activeLocale;
      const overrides = { ...previous.previewOverrides };
      delete overrides[locale];
      return {
        ...previous,
        previewOverrides: overrides,
        report: {
          ...previous.report,
          updatedAt: now,
          contents: {
            ...previous.report.contents,
            [locale]: buildContentWithPhrase(previous.report.contents[locale], field, phrase),
          },
        },
      };
    });
  }, []);

  const handleReset = useCallback(() => {
    if (!window.confirm(t['header.resetConfirm'])) return;

    // Keep the interface language, clear all draft data and preview overrides.
    skipNextSaveRef.current = true;
    const epoch = ++saveEpochRef.current;
    setDraft(createEmptyDraft(draft.uiLocale, new Date()));
    setSaveState({ status: 'cleared', kind: storage.kind });

    const clearing = persistChainRef.current.then(() => storage.clear());
    persistChainRef.current = clearing.catch(() => {});
    clearing.catch(() => {
      if (saveEpochRef.current === epoch) {
        setSaveState({ status: 'error', kind: storage.kind });
      }
    });

    notify(t['header.resetDone'], 'info');
  }, [draft.uiLocale, notify, storage, t]);

  if (!loaded) {
    return (
      <div className="app-shell">
        <div className="loading-screen" role="status" aria-live="polite">
          <span className="spinner spinner-large" aria-hidden="true" />
          <p>{t['app.loading']}</p>
        </div>
      </div>
    );
  }

  const activeLanguage = LANGUAGE_NAMES[draft.activeLocale];

  return (
    <div className="app-shell">
      <Header
        uiLocale={draft.uiLocale}
        onUiLocaleChange={handleUiLocaleChange}
        saveState={saveState}
        onReset={handleReset}
        t={t}
      />

      <main className="workspace">
        <ScreenshotSection t={t} onNotify={notify} />

        <div className="work-grid">
          <div className="work-column">
            <ReportForm
              t={t}
              uiLocale={draft.uiLocale}
              activeLocale={draft.activeLocale}
              report={report}
              onContentChange={handleContentChange}
              onMetaChange={handleMetaChange}
              onReplaceEnvironment={handleReplaceEnvironment}
              onNotify={notify}
            />
          </div>
          <div className="work-column">
            <OutputSection
              t={t}
              uiLocale={draft.uiLocale}
              activeLocale={draft.activeLocale}
              report={report}
              preset={draft.preset}
              previewOverrides={draft.previewOverrides}
              onSelectLocale={handleActiveLocaleChange}
              onPresetChange={handlePresetChange}
              onOverrideChange={handleOverrideChange}
              onResetOverride={handleResetOverride}
              onInsertPhrase={handleInsertPhrase}
              onNotify={notify}
            />
          </div>
        </div>

        <footer className="app-footer">
          <span className="footer-item">
            <Icon name="shield" size={14} />
            <span>{t['footer.local']}</span>
          </span>
          <span className="footer-item footer-muted">
            <span>{t['footer.permissions']}</span>
            <span className="footer-sep" aria-hidden="true">·</span>
            <span>{fmt(t['contentLocale.badge'], { language: activeLanguage })}</span>
          </span>
        </footer>
      </main>

      {toast && (
        <div
          key={toast.id}
          className={`toast toast-${toast.tone}`}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
        >
          <span className="toast-icon" aria-hidden="true">
            <Icon name={toast.tone === 'success' ? 'check' : toast.tone === 'error' ? 'alert' : 'shield'} size={15} />
          </span>
          <span className="toast-message">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
