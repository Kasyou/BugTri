import { buildEnvironment, formatViewport } from '../core/environment';
import type { EnvironmentInfo } from '../core/types';

/**
 * Thin wrappers around the few Chrome APIs BugTri needs. Every function has a
 * standalone-web path or a friendly failure mode so the same React app runs in
 * a normal browser tab.
 */

export function isExtensionContext(): boolean {
  try {
    return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);
  } catch {
    return false;
  }
}

export function canCaptureTab(): boolean {
  try {
    return isExtensionContext() && typeof chrome?.tabs?.captureVisibleTab === 'function';
  } catch {
    return false;
  }
}

export interface ReadEnvironmentOptions {
  /** When true, a failed active-tab query rejects so the UI can show a hint. */
  strict?: boolean;
  now?: Date;
}

/**
 * Capture the current environment. In the extension, URL / title / viewport come
 * from the active tab (activeTab grant is created when the side panel is opened
 * via the action icon). In standalone web mode they come from the current page.
 */
export async function readEnvironment(options: ReadEnvironmentOptions = {}): Promise<EnvironmentInfo> {
  const extension = isExtensionContext();
  const now = options.now ?? new Date();

  const input: Parameters<typeof buildEnvironment>[0] = {
    url: extension ? '' : window.location.href,
    title: extension ? '' : document.title,
    userAgent: navigator.userAgent,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    now,
  };

  if (extension && chrome?.tabs) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      if (!tab) {
        if (options.strict) throw new Error('NO_ACTIVE_TAB');
      } else {
        // Without the activeTab grant Chrome omits `url`; keep existing values in strict mode.
        if (options.strict && typeof tab.url !== 'string') {
          throw new Error('NO_TAB_ACCESS');
        }
        input.url = tab.url ?? '';
        input.title = tab.title ?? '';
        if (typeof tab.width === 'number' && typeof tab.height === 'number' && tab.width > 0 && tab.height > 0) {
          input.viewport = formatViewport(tab.width, tab.height);
        }
      }
    } catch (error) {
      if (options.strict) throw error;
    }
  }

  return buildEnvironment(input);
}

/** Capture the visible area of the active tab (extension only). */
export async function captureActiveTabScreenshot(): Promise<string> {
  if (!canCaptureTab() || !chrome?.tabs) {
    throw new Error('NOT_EXTENSION');
  }
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const windowId = tabs[0]?.windowId;
  const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    throw new Error('EMPTY_CAPTURE');
  }
  return dataUrl;
}
