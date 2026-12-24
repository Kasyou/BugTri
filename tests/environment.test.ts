import { describe, expect, it } from 'vitest';
import {
  buildEnvironment,
  createEmptyEnvironment,
  formatViewport,
  normalizeLanguage,
  normalizeTimestamp,
  normalizeTimezone,
  parseUserAgent,
} from '../src/core/environment';

const FALLBACK_DATE = new Date('2026-01-02T03:04:05.000Z');

describe('parseUserAgent', () => {
  it('parses Chrome on Windows', () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    expect(parseUserAgent(ua)).toEqual({
      os: 'Windows 10/11',
      browser: 'Chrome 131.0.0.0',
      browserName: 'Chrome',
      browserVersion: '131.0.0.0',
    });
  });

  it('parses Edge on Windows without misidentifying it as Chrome', () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
    const parsed = parseUserAgent(ua);
    expect(parsed.os).toBe('Windows 10/11');
    expect(parsed.browserName).toBe('Edge');
    expect(parsed.browserVersion).toBe('131.0.0.0');
    expect(parsed.browser).toBe('Edge 131.0.0.0');
  });

  it('parses Firefox on Linux', () => {
    const ua = 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0';
    expect(parseUserAgent(ua)).toEqual({
      os: 'Linux',
      browser: 'Firefox 132.0',
      browserName: 'Firefox',
      browserVersion: '132.0',
    });
  });

  it('parses Safari on macOS and does not treat "like Mac OS X" as the version source', () => {
    const ua =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15';
    expect(parseUserAgent(ua)).toEqual({
      os: 'macOS 10.15.7',
      browser: 'Safari 17.6',
      browserName: 'Safari',
      browserVersion: '17.6',
    });
  });

  it('parses Chrome on macOS', () => {
    const ua =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.92 Safari/537.36';
    const parsed = parseUserAgent(ua);
    expect(parsed.os).toBe('macOS 10.15.7');
    expect(parsed.browserName).toBe('Chrome');
    expect(parsed.browserVersion).toBe('130.0.6723.92');
  });

  it('parses Edge on macOS (Edg/ token)', () => {
    const ua =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
    const parsed = parseUserAgent(ua);
    expect(parsed.os).toBe('macOS 10.15.7');
    expect(parsed.browserName).toBe('Edge');
    expect(parsed.browserVersion).toBe('131.0.0.0');
  });

  it('parses Chrome on Linux', () => {
    const ua =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';
    const parsed = parseUserAgent(ua);
    expect(parsed.os).toBe('Linux');
    expect(parsed.browserName).toBe('Chrome');
    expect(parsed.browserVersion).toBe('129.0.0.0');
  });

  it('recognises legacy Windows versions', () => {
    expect(parseUserAgent('Mozilla/5.0 (Windows NT 6.1; Win64; x64) Chrome/109.0.0.0')).toMatchObject({
      os: 'Windows 7',
      browserName: 'Chrome',
    });
    expect(parseUserAgent('Mozilla/5.0 (Windows NT 6.3; Win64; x64) Chrome/109.0.0.0').os).toBe(
      'Windows 8.1',
    );
  });

  it('parses iOS Safari before macOS and Android Chrome before Linux', () => {
    const iphone =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    expect(parseUserAgent(iphone)).toMatchObject({ os: 'iOS 17.5', browserName: 'Safari', browserVersion: '17.5' });

    const android =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    expect(parseUserAgent(android)).toMatchObject({ os: 'Android 14', browserName: 'Chrome', browserVersion: '131.0.0.0' });
  });

  it('detects Opera (OPR/) as Opera rather than Chrome', () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0';
    expect(parseUserAgent(ua)).toMatchObject({ browserName: 'Opera', browserVersion: '115.0.0.0' });
  });

  it('handles empty, whitespace, null and undefined user agents', () => {
    const expected = { os: 'Unknown', browser: 'Unknown', browserName: 'Unknown', browserVersion: '' };
    expect(parseUserAgent('')).toEqual(expected);
    expect(parseUserAgent('   ')).toEqual(expected);
    expect(parseUserAgent(null)).toEqual(expected);
    expect(parseUserAgent(undefined)).toEqual(expected);
  });

  it('returns Unknown for unparseable or non-browser strings without throwing', () => {
    expect(parseUserAgent('not a user agent at all')).toEqual({
      os: 'Unknown',
      browser: 'Unknown',
      browserName: 'Unknown',
      browserVersion: '',
    });
    expect(parseUserAgent('Mozilla/5.0 (UnknownOS)')).toMatchObject({ os: 'Unknown', browserName: 'Unknown' });
    expect(parseUserAgent('curl/8.4.0')).toEqual({
      os: 'Unknown',
      browser: 'curl 8.4.0',
      browserName: 'curl',
      browserVersion: '8.4.0',
    });
  });

  it('handles Safari without a Version token', () => {
    expect(parseUserAgent('Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15')).toMatchObject({
      os: 'macOS',
      browserName: 'Safari',
      browserVersion: '',
      browser: 'Safari',
    });
  });
});

describe('normalizers', () => {
  it('formats and rounds viewports', () => {
    expect(formatViewport(1440, 900)).toBe('1440 × 900');
    expect(formatViewport(1440.4, 899.6)).toBe('1440 × 900');
    expect(formatViewport('1280', '720')).toBe('1280 × 720');
  });

  it('clamps invalid viewport values to 0', () => {
    expect(formatViewport(-10, 900)).toBe('0 × 900');
    expect(formatViewport(Number.NaN, 900)).toBe('0 × 900');
    expect(formatViewport(undefined, null)).toBe('0 × 0');
    expect(formatViewport(Number.POSITIVE_INFINITY, 100)).toBe('0 × 100');
  });

  it('normalizes language tags to BCP-47-like casing', () => {
    expect(normalizeLanguage('zh_cn')).toBe('zh-CN');
    expect(normalizeLanguage('JA-jp')).toBe('ja-JP');
    expect(normalizeLanguage('zh-hans-cn')).toBe('zh-Hans-CN');
    expect(normalizeLanguage('  EN  ')).toBe('en');
    expect(normalizeLanguage('pt_br')).toBe('pt-BR');
  });

  it('returns Unknown for empty or missing languages', () => {
    expect(normalizeLanguage('')).toBe('Unknown');
    expect(normalizeLanguage('   ')).toBe('Unknown');
    expect(normalizeLanguage(null)).toBe('Unknown');
    expect(normalizeLanguage(undefined)).toBe('Unknown');
  });

  it('trims time zones and falls back to a non-empty zone', () => {
    expect(normalizeTimezone('  Asia/Tokyo  ')).toBe('Asia/Tokyo');
    expect(normalizeTimezone('America/New_York')).toBe('America/New_York');
    const fallback = normalizeTimezone('');
    expect(typeof fallback).toBe('string');
    expect(fallback.length).toBeGreaterThan(0);
    expect(normalizeTimezone(null).length).toBeGreaterThan(0);
  });

  it('normalizes valid timestamps to ISO-8601', () => {
    expect(normalizeTimestamp(new Date('2026-12-24T07:15:22.994Z'))).toBe('2026-12-24T07:15:22.994Z');
    expect(normalizeTimestamp('2026-12-24T10:00:00+09:00')).toBe('2026-12-24T01:00:00.000Z');
    expect(normalizeTimestamp(Date.UTC(2026, 0, 1))).toBe('2026-01-01T00:00:00.000Z');
    expect(normalizeTimestamp('2026-12-24')).toBe('2026-12-24T00:00:00.000Z');
  });

  it('uses the fallback for invalid or missing timestamps', () => {
    expect(normalizeTimestamp('not-a-date', FALLBACK_DATE)).toBe('2026-01-02T03:04:05.000Z');
    expect(normalizeTimestamp('', FALLBACK_DATE)).toBe('2026-01-02T03:04:05.000Z');
    expect(normalizeTimestamp(null, FALLBACK_DATE)).toBe('2026-01-02T03:04:05.000Z');
    expect(normalizeTimestamp(undefined, FALLBACK_DATE)).toBe('2026-01-02T03:04:05.000Z');
    expect(normalizeTimestamp('2026-13-45', FALLBACK_DATE)).toBe('2026-01-02T03:04:05.000Z');
  });
});

describe('buildEnvironment', () => {
  it('builds a complete normalized snapshot', () => {
    const now = new Date('2026-12-24T07:15:22.994Z');
    const env = buildEnvironment({
      url: '  https://app.example.test/orders/42  ',
      title: '  Order   details\n—  BugTri Sandbox  ',
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      language: 'ja_jp',
      timezone: ' Asia/Tokyo ',
      viewport: { width: 1440.2, height: 899.8 },
      now,
    });

    expect(env).toEqual({
      url: 'https://app.example.test/orders/42',
      pageTitle: 'Order details — BugTri Sandbox',
      os: 'Windows 10/11',
      browser: 'Chrome 131.0.0.0',
      language: 'ja-JP',
      timezone: 'Asia/Tokyo',
      viewport: '1440 × 900',
      timestamp: '2026-12-24T07:15:22.994Z',
    });
  });

  it('accepts a preformatted viewport string and keeps non-empty values', () => {
    const env = buildEnvironment({ viewport: ' 1280 × 720 ', now: FALLBACK_DATE });
    expect(env.viewport).toBe('1280 × 720');
    expect(env.timestamp).toBe('2026-01-02T03:04:05.000Z');
  });

  it('returns safe defaults for empty input', () => {
    const env = buildEnvironment({ now: FALLBACK_DATE });
    expect(env).toMatchObject({
      url: '',
      pageTitle: '',
      os: 'Unknown',
      browser: 'Unknown',
      language: 'Unknown',
      viewport: '0 × 0',
      timestamp: '2026-01-02T03:04:05.000Z',
    });
    expect(env.timezone.length).toBeGreaterThan(0);
  });

  it('produces a valid ISO timestamp when now is omitted', () => {
    const env = buildEnvironment({});
    expect(Number.isNaN(new Date(env.timestamp).getTime())).toBe(false);
    expect(env.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('createEmptyEnvironment returns blank editable fields', () => {
    expect(createEmptyEnvironment()).toEqual({
      url: '',
      pageTitle: '',
      os: '',
      browser: '',
      language: '',
      timezone: '',
      viewport: '',
      timestamp: '',
    });
  });
});
