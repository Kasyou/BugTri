/**
 * Minimal ambient types for the tiny slice of Chrome MV3 APIs BugTri uses.
 * Keeping this local avoids pulling in a large @types/chrome dependency and
 * documents exactly which privileged APIs the app touches.
 */

interface ChromeStorageArea {
  get(keys: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

interface ChromeTab {
  id?: number;
  windowId?: number;
  url?: string;
  title?: string;
  width?: number;
  height?: number;
  active?: boolean;
}

interface ChromeTabsApi {
  query(queryInfo: {
    active?: boolean;
    currentWindow?: boolean;
    lastFocusedWindow?: boolean;
  }): Promise<ChromeTab[]>;
  captureVisibleTab(
    windowId?: number,
    options?: { format?: 'png' | 'jpeg'; quality?: number },
  ): Promise<string>;
}

interface ChromeRuntimeApi {
  id?: string;
  lastError?: { message?: string };
  onInstalled?: { addListener(callback: () => void): void };
  onStartup?: { addListener(callback: () => void): void };
}

interface ChromeSidePanelApi {
  setPanelBehavior(options: { openPanelOnActionClick?: boolean }): Promise<void>;
}

interface ChromeActionApi {
  onClicked?: { addListener(callback: (tab: ChromeTab) => void): void };
}

interface ChromeApi {
  storage?: { local?: ChromeStorageArea };
  tabs?: ChromeTabsApi;
  runtime?: ChromeRuntimeApi;
  sidePanel?: ChromeSidePanelApi;
  action?: ChromeActionApi;
}

declare const chrome: ChromeApi | undefined;
