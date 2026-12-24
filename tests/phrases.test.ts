import { describe, expect, it } from 'vitest';
import {
  getPhraseCategoryLabel,
  PHRASE_CARDS,
  PHRASE_CATEGORY_META,
} from '../src/core/phrases';
import { PHRASE_CATEGORIES, type PhraseCategory } from '../src/core/types';

describe('QA phrase cards', () => {
  it('contains exactly 36 curated cards (6 categories × 6)', () => {
    expect(PHRASE_CARDS).toHaveLength(36);
    expect(PHRASE_CARDS.length).toBeGreaterThanOrEqual(36);
    expect(PHRASE_CATEGORY_META).toHaveLength(6);
  });

  it('has unique ids and exactly six cards per category', () => {
    const ids = PHRASE_CARDS.map((card) => card.id);
    expect(new Set(ids).size).toBe(PHRASE_CARDS.length);

    for (const category of PHRASE_CATEGORIES) {
      expect(PHRASE_CARDS.filter((card) => card.category === category)).toHaveLength(6);
    }
  });

  it('uses only valid categories', () => {
    const valid = new Set<string>(PHRASE_CATEGORIES);
    for (const card of PHRASE_CARDS) {
      expect(valid.has(card.category)).toBe(true);
    }
    const metaIds = PHRASE_CATEGORY_META.map((meta) => meta.id);
    expect(new Set(metaIds)).toEqual(valid);
  });

  it('every card has non-empty zh, en, ja and pitfall text', () => {
    for (const card of PHRASE_CARDS) {
      for (const field of ['zh', 'en', 'ja', 'pitfall'] as const) {
        expect(typeof card[field]).toBe('string');
        expect(card[field].trim().length, `${card.id}.${field} should not be empty`).toBeGreaterThan(0);
      }
      expect(card.zh.trim().length, `${card.id}.zh should be a real sentence`).toBeGreaterThan(8);
      expect(card.en.trim().length, `${card.id}.en should be a real sentence`).toBeGreaterThan(12);
      expect(card.ja.trim().length, `${card.id}.ja should be a real sentence`).toBeGreaterThan(5);
      expect(card.zh).not.toBe(card.en);
      expect(card.en).not.toBe(card.ja);
      expect(card.zh).not.toBe(card.ja);
    }
  });

  it('has unique phrases within each language', () => {
    expect(new Set(PHRASE_CARDS.map((card) => card.zh)).size).toBe(36);
    expect(new Set(PHRASE_CARDS.map((card) => card.en)).size).toBe(36);
    expect(new Set(PHRASE_CARDS.map((card) => card.ja)).size).toBe(36);
    expect(new Set(PHRASE_CARDS.map((card) => card.pitfall)).size).toBe(36);
  });

  it('writes Chinese, English and Japanese in their expected scripts / tone', () => {
    for (const card of PHRASE_CARDS) {
      expect(/[\u4e00-\u9fff]/.test(card.zh), `${card.id} zh should contain Han characters`).toBe(true);
      expect(/[A-Za-z]/.test(card.en), `${card.id} en should contain Latin text`).toBe(true);
      expect(/[A-Za-z]/.test(card.en), `${card.id} en should look like English`).toBe(true);
      expect(/[\u3040-\u30ff\u4e00-\u9fff]/.test(card.ja), `${card.id} ja should contain kana/kanji`).toBe(true);
    }
  });

  it('uses polite です・ます endings in Japanese cards', () => {
    const polite = PHRASE_CARDS.filter((card) => /(です|ます|ません|でした|ました)。?$/.test(card.ja));
    expect(polite).toHaveLength(PHRASE_CARDS.length);
  });

  it('category metadata has complete labels and hints in all three languages', () => {
    for (const meta of PHRASE_CATEGORY_META) {
      for (const field of ['zh', 'en', 'ja', 'hintZh', 'hintEn', 'hintJa'] as const) {
        expect(meta[field].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('getPhraseCategoryLabel resolves localized labels and falls back safely', () => {
    const category: PhraseCategory = 'form';
    expect(getPhraseCategoryLabel(category, 'zh')).toBe('表单 / 输入法与全半角');
    expect(getPhraseCategoryLabel(category, 'en')).toBe('Forms / IME & Width');
    expect(getPhraseCategoryLabel(category, 'ja')).toBe('フォーム / IME・全半角');
    expect(getPhraseCategoryLabel('missing' as PhraseCategory, 'en')).toBe('missing');
  });

  it('covers the six requested QA themes', () => {
    const byCategory = (category: PhraseCategory) =>
      PHRASE_CARDS.filter((card) => card.category === category);

    expect(byCategory('ui').some((card) => /按钮|弹窗|页面/.test(card.zh))).toBe(true);
    expect(byCategory('form').some((card) => /全角数字/.test(card.zh) && /半角片假名/.test(card.zh) === false)).toBe(true);
    expect(byCategory('form').some((card) => /半角片假名/.test(card.zh))).toBe(true);
    expect(byCategory('network').some((card) => /500/.test(card.zh) && /CORS/.test(card.zh) === false)).toBe(true);
    expect(byCategory('network').some((card) => /CORS/.test(card.zh))).toBe(true);
    expect(byCategory('auth').some((card) => /退出登录/.test(card.zh))).toBe(true);
    expect(byCategory('data').some((card) => /UTC\+9/.test(card.zh))).toBe(true);
    expect(byCategory('repro').some((card) => /再現|10 次|必现/.test(card.zh))).toBe(true);
  });
});
