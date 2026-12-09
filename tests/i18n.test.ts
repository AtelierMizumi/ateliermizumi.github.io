import { describe, expect, it } from 'vitest';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  MENU_I18N,
  PROJECTS_I18N,
  PORTFOLIO_I18N,
  formatPostCount,
  formatSeriesBanner,
  parseGeoMeta,
  resolveClientLocale,
} from '../src/lib/i18n';

describe('i18n dictionaries and locale resolution', () => {
  it('provides complete, identical key sets with zero empty values across vi, en, and ja', () => {
    expect(SUPPORTED_LOCALES).toEqual(['vi', 'en', 'ja']);
    const baseKeys = Object.keys(TRANSLATIONS.vi).sort();
    expect(baseKeys.length).toBeGreaterThan(20);

    for (const lang of SUPPORTED_LOCALES) {
      const dict = TRANSLATIONS[lang];
      expect(Object.keys(dict).sort()).toEqual(baseKeys);
      for (const [key, val] of Object.entries(dict)) {
        expect(val.trim(), `${lang}.${key}`).not.toBe('');
      }
      for (const menuId of Object.keys(MENU_I18N.vi)) {
        expect(MENU_I18N[lang][menuId]?.command.trim(), `${lang}.menu.${menuId}.command`).not.toBe('');
        expect(MENU_I18N[lang][menuId]?.question.trim(), `${lang}.menu.${menuId}.question`).not.toBe('');
      }
      for (const projName of Object.keys(PROJECTS_I18N.vi)) {
        expect(PROJECTS_I18N[lang][projName]?.blurb.trim(), `${lang}.proj.${projName}`).not.toBe('');
      }
      expect(PORTFOLIO_I18N[lang].facts.length).toBe(PORTFOLIO_I18N.vi.facts.length);
    }
  });

  it('parses atelier-geo meta content accurately', () => {
    expect(parseGeoMeta('ja:JP:geo')).toEqual({ lang: 'ja', country: 'JP', source: 'geo' });
    expect(parseGeoMeta('en:US:geo')).toEqual({ lang: 'en', country: 'US', source: 'geo' });
    expect(parseGeoMeta('vi:VN:cookie')).toEqual({ lang: 'vi', country: 'VN', source: 'cookie' });
    expect(parseGeoMeta('')).toBeNull();
    expect(parseGeoMeta('invalid')).toBeNull();
  });

  it('resolves locale with query > stored > geo meta > default precedence', () => {
    expect(
      resolveClientLocale({
        search: '?lang=en',
        storedLang: 'ja',
        geoMeta: 'vi:VN:geo',
        defaultLang: 'vi',
      }),
    ).toBe('en');

    expect(
      resolveClientLocale({
        search: '',
        storedLang: 'ja',
        geoMeta: 'en:US:geo',
        defaultLang: 'vi',
      }),
    ).toBe('ja');

    expect(
      resolveClientLocale({
        search: '',
        storedLang: null,
        geoMeta: 'ja:JP:geo',
        defaultLang: 'vi',
      }),
    ).toBe('ja');

    expect(
      resolveClientLocale({
        search: '',
        storedLang: null,
        geoMeta: null,
        defaultLang: 'vi',
      }),
    ).toBe('vi');
  });

  it('formats post count and series banner across vi, en, and ja', () => {
    expect(formatPostCount(11, 'vi')).toBe('11 bài');
    expect(formatPostCount(11, 'en')).toBe('11 posts');
    expect(formatPostCount(1, 'en')).toBe('1 post');
    expect(formatPostCount(11, 'ja')).toBe('11件');

    expect(formatSeriesBanner('Atelier6K Hardware Devlog', 1, 'vi')).toContain('Atelier6K Hardware Devlog (1 bài)');
    expect(formatSeriesBanner('Atelier6K Hardware Devlog', 1, 'en')).toContain('Atelier6K Hardware Devlog (1 post)');
    expect(formatSeriesBanner('Atelier6K Hardware Devlog', 1, 'ja')).toContain('Atelier6K Hardware Devlog (1件)');
  });
});
