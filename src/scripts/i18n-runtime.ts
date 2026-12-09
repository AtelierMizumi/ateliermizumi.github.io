import {
  LANG_COOKIE_NAME,
  LANG_STORAGE_KEY,
  MENU_I18N,
  PORTFOLIO_I18N,
  PROJECTS_I18N,
  formatPostCount,
  normalizeLocale,
  resolveClientLocale,
  t,
  type SupportedLocale,
} from '../lib/i18n';

declare global {
  interface Window {
    __atelierLang?: SupportedLocale;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function readStoredLocale(): SupportedLocale | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const fromLs = normalizeLocale(localStorage.getItem(LANG_STORAGE_KEY));
      if (fromLs) return fromLs;
    }
  } catch {
    /* ignore */
  }
  return normalizeLocale(readCookie(LANG_COOKIE_NAME));
}

export function persistLocalePreference(choice: SupportedLocale | 'auto'): void {
  try {
    if (typeof localStorage !== 'undefined') {
      if (choice === 'auto') localStorage.removeItem(LANG_STORAGE_KEY);
      else localStorage.setItem(LANG_STORAGE_KEY, choice);
    }
  } catch {
    /* ignore */
  }
  if (typeof document !== 'undefined') {
    if (choice === 'auto') {
      document.cookie = `${LANG_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    } else {
      document.cookie = `${LANG_COOKIE_NAME}=${choice}; path=/; max-age=31536000; SameSite=Lax`;
    }
  }
}

export function getActiveLocale(): SupportedLocale {
  if (typeof document !== 'undefined') {
    const attr = normalizeLocale(document.documentElement.dataset.lang ?? document.documentElement.lang);
    if (attr) return attr;
  }
  if (typeof window !== 'undefined' && window.__atelierLang) return window.__atelierLang;
  return 'vi';
}

export function applyLocaleToDocument(lang: SupportedLocale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  if (typeof window !== 'undefined') window.__atelierLang = lang;

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(lang, key);
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (key) el.setAttribute('aria-label', t(lang, key));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.setAttribute('placeholder', t(lang, key));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (key) el.setAttribute('title', t(lang, key));
  });

  document.querySelectorAll<HTMLElement>('[data-post-count]').forEach((el) => {
    const n = Number(el.dataset.postCount);
    if (Number.isFinite(n)) el.textContent = formatPostCount(n, lang);
  });

  const menuDict = MENU_I18N[lang];
  document.querySelectorAll<HTMLElement>('[data-menu-id]').forEach((el) => {
    const id = el.dataset.menuId;
    const entry = id ? menuDict[id] : undefined;
    if (entry) {
      el.dataset.command = entry.command;
      el.dataset.question = entry.question;
    }
  });
  const selectedItem = document.querySelector<HTMLElement>('.menu__item[data-selected]');
  if (selectedItem) {
    const cmd = document.querySelector<HTMLElement>('[data-cmd]');
    const q = document.querySelector<HTMLElement>('[data-q]');
    if (cmd) cmd.textContent = selectedItem.dataset.command ?? '';
    if (q) q.textContent = selectedItem.dataset.question ?? '';
  }

  const projDict = PROJECTS_I18N[lang];
  document.querySelectorAll<HTMLElement>('[data-project-blurb]').forEach((el) => {
    const name = el.dataset.projectBlurb;
    const entry = name ? projDict[name] : undefined;
    if (entry) el.textContent = entry.blurb;
  });

  const facts = PORTFOLIO_I18N[lang].facts;
  document.querySelectorAll<HTMLElement>('[data-portfolio-fact]').forEach((el) => {
    const idx = Number(el.dataset.portfolioFact);
    if (Number.isInteger(idx) && facts[idx]) el.textContent = facts[idx];
  });

  document.querySelectorAll<HTMLAnchorElement>('[data-keypad-demo-link]').forEach((a) => {
    a.href = lang === 'ja' ? '/atelier-keypad/?lang=ja#rev2' : '/atelier-keypad/';
  });

  document.querySelectorAll<HTMLButtonElement>('[data-lang-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.langBtn === lang));
  });

  const stored = readStoredLocale();
  document.querySelectorAll<HTMLButtonElement>('[data-cfg-lang]').forEach((btn) => {
    const target = btn.dataset.cfgLang;
    const active = stored ? target === stored : target === 'auto';
    btn.setAttribute('aria-pressed', String(active));
  });

  window.dispatchEvent(new CustomEvent('atelier:lang-change', { detail: { lang } }));
}

function resolveCurrentDocumentLocale(): SupportedLocale {
  const geoMeta =
    typeof document !== 'undefined'
      ? document.querySelector<HTMLMetaElement>('meta[name="atelier-geo"]')?.content ?? null
      : null;
  const fallback =
    typeof document !== 'undefined'
      ? normalizeLocale(document.documentElement.getAttribute('lang')) ?? 'vi'
      : 'vi';
  return resolveClientLocale({
    search: typeof location !== 'undefined' ? location.search : '',
    storedLang: readStoredLocale(),
    geoMeta,
    defaultLang: fallback,
  });
}

let i18nBound = false;

export function initI18n(): void {
  if (typeof document === 'undefined') return;
  const qLang = normalizeLocale(new URLSearchParams(location.search).get('lang'));
  if (qLang) {
    persistLocalePreference(qLang);
  }
  applyLocaleToDocument(resolveCurrentDocumentLocale());

  if (i18nBound) return;
  i18nBound = true;

  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-lang-btn]');
    if (!btn) return;
    const next = normalizeLocale(btn.dataset.langBtn);
    if (!next) return;
    persistLocalePreference(next);
    applyLocaleToDocument(next);
  });

  document.addEventListener('astro:page-load', () => {
    applyLocaleToDocument(resolveCurrentDocumentLocale());
  });
}
