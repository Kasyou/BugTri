import { LOCALES, type Locale } from '../core/types';
import { fmt, LANGUAGE_NAMES, LOCALE_HTML_LANG, type UiStrings } from '../i18n';
import type { SaveState } from '../lib/saveState';
import { Icon } from './Icon';

interface HeaderProps {
  uiLocale: Locale;
  onUiLocaleChange: (locale: Locale) => void;
  saveState: SaveState;
  onReset: () => void;
  t: UiStrings;
  loading?: boolean;
}

function formatSavedTime(iso: string | undefined, locale: Locale): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleTimeString(LOCALE_HTML_LANG[locale], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return date.toISOString().slice(11, 19);
  }
}

export function Header({ uiLocale, onUiLocaleChange, saveState, onReset, t, loading = false }: HeaderProps) {
  const backendKind = saveState.kind ?? 'memory';
  const backendLabel = t[`save.backend.${backendKind}` as const];
  const storageTitle = fmt(t['save.title'], { backend: backendLabel });

  let saveLabel = t['save.idle'];
  if (saveState.status === 'saving') saveLabel = t['save.saving'];
  if (saveState.status === 'saved') {
    const time = formatSavedTime(saveState.savedAt, uiLocale) || '—';
    saveLabel = fmt(t['save.saved'], { time });
  }
  if (saveState.status === 'error') saveLabel = t['save.error'];
  if (saveState.status === 'cleared') saveLabel = t['save.cleared'];

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 128 128" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="bugtri-brand-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#0f172a" />
                <stop offset="1" stopColor="#0f766e" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="120" height="120" rx="30" fill="url(#bugtri-brand-gradient)" />
            <rect x="24" y="14" width="80" height="100" rx="16" fill="#f8fafc" />
            <rect x="40" y="36" width="48" height="10" rx="5" fill="#0d9488" />
            <rect x="40" y="59" width="34" height="10" rx="5" fill="#0284c7" />
            <rect x="40" y="82" width="48" height="10" rx="5" fill="#f59e0b" />
          </svg>
          <div className="brand-copy">
            <div className="brand-title-row">
              <span className="brand-name">BugTri</span>
              <span className="brand-version">v0.1.0</span>
            </div>
            <p className="brand-tagline">{t['app.tagline']}</p>
          </div>
        </div>

        <div className="header-actions">
          <div className="locale-switch" role="group" aria-label={t['header.uiLanguage']}>
            {LOCALES.map((locale) => (
              <button
                key={locale}
                type="button"
                className={`locale-button${uiLocale === locale ? ' is-active' : ''}`}
                aria-pressed={uiLocale === locale}
                onClick={() => onUiLocaleChange(locale)}
              >
                {LANGUAGE_NAMES[locale]}
              </button>
            ))}
          </div>

          <div
            className={`save-pill status-${saveState.status}`}
            title={storageTitle}
            role="status"
            aria-live="polite"
          >
            <span className="save-dot" aria-hidden="true" />
            <span className="save-label">{saveLabel}</span>
          </div>

          <button
            type="button"
            className="btn btn-ghost header-reset"
            onClick={onReset}
            disabled={loading}
            title={t['header.reset']}
            aria-label={t['header.reset']}
          >
            <Icon name="rotate" size={15} />
            <span>{t['header.reset']}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
