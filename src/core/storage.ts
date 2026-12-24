import { isRecord, parseDraft } from './draft';
import type { BugTriDraft } from './types';

export const STORAGE_KEY = 'bugtri.draft.v1';

export type StorageKind = 'chrome' | 'localStorage' | 'memory';

interface StorageBackend {
  readonly kind: StorageKind;
  get(key: string): Promise<unknown>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface BugTriStorage {
  /** Backend currently in use. May move down the fallback chain after an error. */
  readonly kind: StorageKind;
  save(draft: BugTriDraft): Promise<void>;
  load(): Promise<BugTriDraft | null>;
  clear(): Promise<void>;
}

function chromeBackend(area: ChromeStorageArea): StorageBackend {
  return {
    kind: 'chrome',
    async get(key) {
      const result = await area.get(key);
      return isRecord(result) ? result[key] : undefined;
    },
    async set(key, value) {
      await area.set({ [key]: value });
    },
    async remove(key) {
      await area.remove(key);
    },
  };
}

function localStorageBackend(storage: Storage): StorageBackend {
  return {
    kind: 'localStorage',
    async get(key) {
      return storage.getItem(key) ?? undefined;
    },
    async set(key, value) {
      storage.setItem(key, value);
    },
    async remove(key) {
      storage.removeItem(key);
    },
  };
}

function memoryBackend(): StorageBackend {
  const memory = new Map<string, string>();
  return {
    kind: 'memory',
    async get(key) {
      return memory.get(key);
    },
    async set(key, value) {
      memory.set(key, value);
    },
    async remove(key) {
      memory.delete(key);
    },
  };
}

function hasChromeStorage(): boolean {
  if (typeof chrome === 'undefined' || !chrome) return false;
  const area = chrome.storage?.local;
  return Boolean(
    area &&
      typeof area.get === 'function' &&
      typeof area.set === 'function' &&
      typeof area.remove === 'function',
  );
}

function getLocalStorage(): Storage | null {
  try {
    if (
      typeof localStorage !== 'undefined' &&
      localStorage &&
      typeof localStorage.getItem === 'function' &&
      typeof localStorage.setItem === 'function' &&
      typeof localStorage.removeItem === 'function'
    ) {
      return localStorage;
    }
  } catch {
    // Access to localStorage can throw in sandboxed frames / privacy modes.
  }
  return null;
}

/** Decode stored data defensively: invalid JSON or invalid schema returns null. */
export function decodeStoredDraft(raw: unknown): BugTriDraft | null {
  if (raw === undefined || raw === null) return null;
  try {
    if (typeof raw === 'string') {
      if (raw.trim() === '') return null;
      return parseDraft(JSON.parse(raw) as unknown);
    }
    return parseDraft(raw);
  } catch {
    return null;
  }
}

/**
 * Create an async storage adapter.
 *
 * Priority: `chrome.storage.local` → `localStorage` → in-memory Map.
 * Each operation falls through to the next backend if the current one throws,
 * so a broken extension context or blocked Web Storage never loses the draft
 * silently or crashes the UI.
 */
export function createBugTriStorage(): BugTriStorage {
  const candidates: StorageBackend[] = [];

  if (hasChromeStorage() && chrome?.storage?.local) {
    candidates.push(chromeBackend(chrome.storage.local));
  }
  const local = getLocalStorage();
  if (local) {
    candidates.push(localStorageBackend(local));
  }
  candidates.push(memoryBackend());

  let activeIndex = 0;

  return {
    get kind() {
      return candidates[activeIndex].kind;
    },

    async save(draft: BugTriDraft): Promise<void> {
      const serialized = JSON.stringify(draft);
      let lastError: unknown;
      for (let index = activeIndex; index < candidates.length; index += 1) {
        try {
          await candidates[index].set(STORAGE_KEY, serialized);
          activeIndex = index;
          return;
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Unable to save draft');
    },

    async load(): Promise<BugTriDraft | null> {
      for (let index = activeIndex; index < candidates.length; index += 1) {
        try {
          const raw = await candidates[index].get(STORAGE_KEY);
          activeIndex = index;
          return decodeStoredDraft(raw);
        } catch {
          // Try the next backend.
        }
      }
      return null;
    },

    async clear(): Promise<void> {
      let lastError: unknown;
      for (let index = activeIndex; index < candidates.length; index += 1) {
        try {
          await candidates[index].remove(STORAGE_KEY);
          activeIndex = index;
          return;
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Unable to clear draft');
    },
  };
}
