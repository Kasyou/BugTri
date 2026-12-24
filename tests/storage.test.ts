import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyDraft, parseDraft } from '../src/core/draft';
import {
  createBugTriStorage,
  decodeStoredDraft,
  STORAGE_KEY,
  type StorageKind,
} from '../src/core/storage';
import type { BugTriDraft } from '../src/core/types';

const FIXED_DATE = new Date('2026-12-24T07:15:22.994Z');

function makeDraft(overrides: Partial<BugTriDraft> = {}): BugTriDraft {
  const base = createEmptyDraft('zh', FIXED_DATE).report;
  return {
    schemaVersion: 1,
    savedAt: '2026-12-24T07:16:00.000Z',
    uiLocale: 'ja',
    activeLocale: 'en',
    preset: 'backlog',
    report: {
      ...base,
      id: 'bug-fixed-1',
      createdAt: '2026-12-24T07:00:00.000Z',
      updatedAt: '2026-12-24T07:15:22.994Z',
      severity: 'critical',
      frequency: 'often',
      environment: {
        url: 'https://shop.example.test/orders/20481',
        pageTitle: 'Order #20481',
        os: 'Windows 10/11',
        browser: 'Chrome 131.0.0.0',
        language: 'ja-JP',
        timezone: 'Asia/Tokyo',
        viewport: '1440 × 900',
        timestamp: '2026-12-24T07:15:22.994Z',
      },
      contents: {
        zh: {
          title: '导出接口返回 500',
          steps: ['打开订单列表', '点击「导出」'],
          expected: '开始下载导出文件',
          actual: '页面提示服务器错误',
          notes: '刷新后可临时规避',
        },
        en: {
          title: 'Export API returns 500',
          steps: ['Open the order list', 'Click "Export"'],
          expected: 'The export starts downloading',
          actual: 'The page shows a server error',
          notes: 'Refreshing is a workaround',
        },
        ja: {
          title: 'エクスポート API が 500 を返す',
          steps: ['注文一覧を開く', '「エクスポート」をクリックする'],
          expected: 'エクスポートが開始されます',
          actual: 'サーバーエラーが表示されます',
          notes: '再読み込みで回避できます',
        },
      },
    },
    previewOverrides: { en: 'Manual English preview' },
    ...overrides,
  };
}

interface LocalStorageMock {
  store: Map<string, string>;
  readonly length: number;
  clear: ReturnType<typeof vi.fn>;
  getItem: ReturnType<typeof vi.fn>;
  key: ReturnType<typeof vi.fn>;
  removeItem: ReturnType<typeof vi.fn>;
  setItem: ReturnType<typeof vi.fn>;
}

function createLocalStorageMock(): LocalStorageMock {
  const store = new Map<string, string>();
  const mock: LocalStorageMock = {
    store,
    get length() {
      return store.size;
    },
    clear: vi.fn(() => {
      store.clear();
    }),
    getItem: vi.fn((key: string) => (store.has(key) ? store.get(key) ?? null : null)),
    key: vi.fn((index: number) => Array.from(store.keys())[index] ?? null),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, String(value));
    }),
  };
  return mock;
}

interface ChromeMock {
  store: Map<string, unknown>;
  local: {
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  chrome: { storage: { local: ChromeMock['local'] } };
}

function createChromeMock(initial: Record<string, unknown> = {}): ChromeMock {
  const store = new Map<string, unknown>(Object.entries(initial));
  const local = {
    get: vi.fn(async (key: string | string[] | Record<string, unknown> | null) => {
      if (key === null) return Object.fromEntries(store.entries());
      const keys = typeof key === 'string' ? [key] : Array.isArray(key) ? key : Object.keys(key);
      const result: Record<string, unknown> = {};
      for (const item of keys) {
        if (store.has(item)) result[item] = store.get(item);
      }
      return result;
    }),
    set: vi.fn(async (items: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(items)) store.set(key, value);
    }),
    remove: vi.fn(async (keys: string | string[]) => {
      for (const key of Array.isArray(keys) ? keys : [keys]) store.delete(key);
    }),
  };
  return { store, local, chrome: { storage: { local } } };
}

function stubLocalStorageOnly(mock: LocalStorageMock): void {
  vi.stubGlobal('chrome', undefined);
  vi.stubGlobal('localStorage', mock);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('createBugTriStorage — standalone localStorage mode', () => {
  it('selects localStorage when chrome.storage is unavailable', () => {
    const mock = createLocalStorageMock();
    stubLocalStorageOnly(mock);
    const storage = createBugTriStorage();
    expect(storage.kind).toBe('localStorage');
  });

  it('saves, loads and clears a draft as JSON under the stable key', async () => {
    const mock = createLocalStorageMock();
    stubLocalStorageOnly(mock);
    const storage = createBugTriStorage();
    const draft = makeDraft();

    await storage.save(draft);
    expect(mock.setItem).toHaveBeenCalledTimes(1);
    expect(mock.setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(draft));
    expect(STORAGE_KEY).toBe('bugtri.draft.v1');

    const raw = mock.store.get(STORAGE_KEY);
    expect(raw).toBeTypeOf('string');
    expect(JSON.parse(raw as string)).toEqual(draft);

    const loaded = await storage.load();
    expect(loaded).toEqual(draft);
    expect(loaded).not.toBe(draft);

    await storage.clear();
    expect(mock.removeItem).toHaveBeenCalledWith(STORAGE_KEY);
    expect(mock.store.has(STORAGE_KEY)).toBe(false);
    await expect(storage.load()).resolves.toBeNull();
  });

  it('returns null without throwing when nothing has been saved yet', async () => {
    const mock = createLocalStorageMock();
    stubLocalStorageOnly(mock);
    const storage = createBugTriStorage();
    await expect(storage.load()).resolves.toBeNull();
    expect(mock.getItem).toHaveBeenCalledWith(STORAGE_KEY);
  });

  it('returns null for corrupted JSON and keeps working after the next save', async () => {
    const mock = createLocalStorageMock();
    stubLocalStorageOnly(mock);
    const storage = createBugTriStorage();

    for (const corrupted of ['{not valid json', '', '   ', '{"schemaVersion":1,', '[1,2,3]', 'null']) {
      mock.store.set(STORAGE_KEY, corrupted);
      await expect(storage.load()).resolves.toBeNull();
    }

    const draft = makeDraft();
    await storage.save(draft);
    expect(await storage.load()).toEqual(draft);
  });

  it('rejects valid JSON with an invalid draft schema', async () => {
    const mock = createLocalStorageMock();
    stubLocalStorageOnly(mock);
    const storage = createBugTriStorage();
    const draft = makeDraft();

    const brokenCases: unknown[] = [
      { ...draft, schemaVersion: 2 },
      { ...draft, uiLocale: 'fr' },
      { ...draft, preset: 'trello' },
      { ...draft, previewOverrides: { en: 42 } },
      { ...draft, report: { ...draft.report, severity: 'urgent' } },
      { ...draft, report: { ...draft.report, frequency: 'daily' } },
      { ...draft, report: { ...draft.report, id: '' } },
      {
        ...draft,
        report: {
          ...draft.report,
          environment: { ...draft.report.environment, viewport: 1440 },
        },
      },
      {
        ...draft,
        report: {
          ...draft.report,
          contents: { zh: draft.report.contents.zh, en: draft.report.contents.en },
        },
      },
      {
        ...draft,
        report: {
          ...draft.report,
          contents: {
            ...draft.report.contents,
            en: { ...draft.report.contents.en, steps: ['ok', 42] },
          },
        },
      },
    ];

    for (const broken of brokenCases) {
      mock.store.set(STORAGE_KEY, JSON.stringify(broken));
      await expect(storage.load()).resolves.toBeNull();
    }
  });
});

describe('createBugTriStorage — chrome.storage.local mode', () => {
  it('prefers chrome.storage.local over localStorage when both exist', async () => {
    const chromeMock = createChromeMock();
    const localMock = createLocalStorageMock();
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    expect(storage.kind).toBe('chrome');

    const draft = makeDraft();
    await storage.save(draft);

    expect(chromeMock.local.set).toHaveBeenCalledTimes(1);
    expect(chromeMock.local.set).toHaveBeenCalledWith({ [STORAGE_KEY]: JSON.stringify(draft) });
    expect(localMock.setItem).not.toHaveBeenCalled();
    expect(chromeMock.store.get(STORAGE_KEY)).toBe(JSON.stringify(draft));
    expect(localMock.store.size).toBe(0);

    expect(await storage.load()).toEqual(draft);
    expect(chromeMock.local.get).toHaveBeenCalledWith(STORAGE_KEY);

    await storage.clear();
    expect(chromeMock.local.remove).toHaveBeenCalledWith(STORAGE_KEY);
    expect(chromeMock.store.has(STORAGE_KEY)).toBe(false);
    expect(localMock.removeItem).not.toHaveBeenCalled();
    await expect(storage.load()).resolves.toBeNull();
  });

  it('returns null for an empty chrome storage area', async () => {
    const chromeMock = createChromeMock();
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', createLocalStorageMock());

    const storage = createBugTriStorage();
    await expect(storage.load()).resolves.toBeNull();
    expect(chromeMock.local.get).toHaveBeenCalledWith(STORAGE_KEY);
  });

  it('recovers from corrupted chrome storage without throwing', async () => {
    const chromeMock = createChromeMock({ [STORAGE_KEY]: '{broken json' });
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', createLocalStorageMock());

    const storage = createBugTriStorage();
    await expect(storage.load()).resolves.toBeNull();

    const draft = makeDraft();
    await storage.save(draft);
    expect(await storage.load()).toEqual(draft);
  });

  it('accepts a structured object already stored in chrome.storage.local', async () => {
    const draft = makeDraft();
    const chromeMock = createChromeMock({ [STORAGE_KEY]: draft });
    vi.stubGlobal('chrome', chromeMock.chrome);

    const storage = createBugTriStorage();
    expect(storage.kind).toBe('chrome');
    expect(await storage.load()).toEqual(draft);
  });

  it('falls through to localStorage when chrome.storage.local.get rejects', async () => {
    const draft = makeDraft();
    const chromeMock = createChromeMock();
    chromeMock.local.get.mockRejectedValueOnce(new Error('Extension context invalidated.'));
    const localMock = createLocalStorageMock();
    localMock.store.set(STORAGE_KEY, JSON.stringify(draft));
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    expect(storage.kind).toBe('chrome');
    expect(await storage.load()).toEqual(draft);
    expect(storage.kind).toBe('localStorage');

    // Subsequent writes stick to the working backend.
    const updated = makeDraft({ savedAt: '2026-12-24T08:00:00.000Z' });
    await storage.save(updated);
    expect(localMock.setItem).toHaveBeenCalledTimes(1);
    expect(chromeMock.local.set).not.toHaveBeenCalled();
    expect(JSON.parse(localMock.store.get(STORAGE_KEY) as string)).toEqual(updated);
  });

  it('falls through to localStorage when chrome.storage.local.set rejects', async () => {
    const chromeMock = createChromeMock();
    chromeMock.local.set.mockRejectedValueOnce(new Error('QUOTA_BYTES quota exceeded'));
    const localMock = createLocalStorageMock();
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    const draft = makeDraft();
    await expect(storage.save(draft)).resolves.toBeUndefined();
    expect(storage.kind).toBe('localStorage');
    expect(JSON.parse(localMock.store.get(STORAGE_KEY) as string)).toEqual(draft);
    expect(await storage.load()).toEqual(draft);
  });

  it('clears via localStorage when chrome.storage.local.remove rejects', async () => {
    const draft = makeDraft();
    const chromeMock = createChromeMock({ [STORAGE_KEY]: JSON.stringify(draft) });
    chromeMock.local.remove.mockRejectedValueOnce(new Error('remove failed'));
    const localMock = createLocalStorageMock();
    localMock.store.set(STORAGE_KEY, JSON.stringify(draft));
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    await expect(storage.clear()).resolves.toBeUndefined();
    expect(storage.kind).toBe('localStorage');
    expect(localMock.removeItem).toHaveBeenCalledWith(STORAGE_KEY);
    expect(localMock.store.has(STORAGE_KEY)).toBe(false);
  });

  it('returns null rather than throwing when chrome fails and localStorage is corrupted', async () => {
    const chromeMock = createChromeMock();
    chromeMock.local.get.mockRejectedValueOnce(new Error('chrome unavailable'));
    const localMock = createLocalStorageMock();
    localMock.store.set(STORAGE_KEY, '{corrupt');
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    await expect(storage.load()).resolves.toBeNull();
    expect(storage.kind).toBe('localStorage');
  });
});

describe('createBugTriStorage — memory fallback', () => {
  it('uses an in-memory backend when neither chrome nor localStorage exists', async () => {
    vi.stubGlobal('chrome', undefined);
    vi.stubGlobal('localStorage', undefined);

    const storage = createBugTriStorage();
    expect(storage.kind).toBe('memory');

    const draft = makeDraft();
    await storage.save(draft);
    expect(storage.kind).toBe('memory');
    expect(await storage.load()).toEqual(draft);

    await storage.clear();
    expect(await storage.load()).toBeNull();
  });

  it('keeps memory fallback data isolated per storage instance', async () => {
    vi.stubGlobal('chrome', undefined);
    vi.stubGlobal('localStorage', undefined);

    const first = createBugTriStorage();
    await first.save(makeDraft());

    const second = createBugTriStorage();
    expect(second.kind).toBe('memory');
    expect(await second.load()).toBeNull();
  });

  it('falls back to memory when both chrome storage and localStorage writes fail', async () => {
    const chromeMock = createChromeMock();
    chromeMock.local.set.mockRejectedValue(new Error('chrome quota'));
    const localMock = createLocalStorageMock();
    localMock.setItem.mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.stubGlobal('chrome', chromeMock.chrome);
    vi.stubGlobal('localStorage', localMock);

    const storage = createBugTriStorage();
    const draft = makeDraft();
    await expect(storage.save(draft)).resolves.toBeUndefined();
    expect(storage.kind).toBe('memory');
    expect(await storage.load()).toEqual(draft);
  });
});

describe('decodeStoredDraft and parseDraft', () => {
  it('decodes JSON strings and already-parsed objects', () => {
    const draft = makeDraft();
    expect(decodeStoredDraft(JSON.stringify(draft))).toEqual(draft);
    expect(decodeStoredDraft(draft)).toEqual(draft);
  });

  it('returns null for missing, empty or corrupted values without throwing', () => {
    for (const value of [undefined, null, '', '   ', '{bad', '123', '[]', 'true', 42, []]) {
      expect(decodeStoredDraft(value)).toBeNull();
    }
  });

  it('accepts drafts without previewOverrides and normalizes an empty steps array to one empty step', () => {
    const draft = makeDraft();
    const withoutOverrides: Record<string, unknown> = { ...draft };
    delete withoutOverrides.previewOverrides;

    const parsed = parseDraft(withoutOverrides);
    expect(parsed).not.toBeNull();
    expect(parsed?.previewOverrides).toEqual({});

    const withEmptySteps = makeDraft();
    withEmptySteps.report.contents.en.steps = [];
    const parsedSteps = parseDraft(withEmptySteps);
    expect(parsedSteps?.report.contents.en.steps).toEqual(['']);
  });

  it('ignores unknown extra keys but preserves every known field', () => {
    const draft = makeDraft();
    const parsed = parseDraft({ ...draft, futureField: 'ignored' });
    expect(parsed).toEqual(draft);
    expect(parsed).not.toHaveProperty('futureField');
  });

  it('reports all expected storage kinds through the type', () => {
    const kinds: StorageKind[] = ['chrome', 'localStorage', 'memory'];
    expect(new Set(kinds).size).toBe(3);
  });
});
