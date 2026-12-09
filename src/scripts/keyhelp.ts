import { t, type SupportedLocale } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';

export type KeyHelpDevice = 'kb' | 'xbox' | 'ps' | 'nintendo';
export type KeyHelpMode = 'home' | 'list' | 'read' | 'sub';
export type KeyHelpAction = 'select' | 'open' | 'back';

export interface KeyHelpEntry {
  action: KeyHelpAction;
  glyph: string;
  glyphHtml: string;
  label: string;
  ariaLabel: string;
}

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svgBox = (inner: string) => `<svg viewBox="0 0 24 24" class="p3r-keyhelp__svg" aria-hidden="true">${inner}</svg>`;
const svgLetter = (ch: string, color: string) =>
  svgBox(`<text x="12" y="13.5" text-anchor="middle" dominant-baseline="central" fill="${color}" font-weight="900" font-size="16">${ch}</text>`);

const KB_GLYPHS: Record<KeyHelpAction, string> = {
  select: '↑↓',
  open: 'LMB / ↵',
  back: 'RMB / Esc',
};

const PAD_SVGS: Record<Exclude<KeyHelpDevice, 'kb'>, Record<KeyHelpAction, string>> = {
  xbox: {
    select: svgBox('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/>'),
    open: svgLetter('A', '#2e9e3a'),
    back: svgLetter('B', '#e5484d'),
  },
  ps: {
    select: svgBox('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/>'),
    open: svgBox('<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="#2f6cf6" stroke-width="3.4" stroke-linecap="round"/>'),
    back: svgBox('<circle cx="12" cy="12" r="6.5" fill="none" stroke="#e5484d" stroke-width="3.2"/>'),
  },
  nintendo: {
    select: svgBox('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor"/>'),
    open: svgLetter('A', '#05060F'),
    back: svgLetter('B', '#05060F'),
  },
};

export function getKeyHelpEntries(
  mode: KeyHelpMode,
  lang: SupportedLocale,
  device: KeyHelpDevice = 'kb',
): KeyHelpEntry[] {
  const resolveEntry = (action: KeyHelpAction): KeyHelpEntry => {
    const label = t(lang, `keyhelp.${action}`);
    if (device === 'kb') {
      const glyph = action === 'select' && mode === 'home' ? '↑↓ · Wheel' : KB_GLYPHS[action];
      return { action, glyph, glyphHtml: esc(glyph), label, ariaLabel: label };
    }
    return {
      action,
      glyph: action === 'open' ? 'A' : action === 'back' ? 'B' : 'D-Pad',
      glyphHtml: PAD_SVGS[device][action],
      label,
      ariaLabel: label,
    };
  };

  if (mode === 'home' || mode === 'list') {
    return [resolveEntry('select'), resolveEntry('open'), resolveEntry('back')];
  }
  return [resolveEntry('back')];
}

export interface KeyHelpMountOptions {
  mode: KeyHelpMode;
  includeSceneBackClass?: boolean;
  onSelect?: () => void;
  onOpen?: () => void;
  onBack?: () => void;
}

export function mountKeyHelp(container: HTMLElement | null, opts: KeyHelpMountOptions): () => void {
  if (!container) return () => {};

  let device: KeyHelpDevice = 'kb';

  const render = () => {
    const lang = getActiveLocale();
    const entries = getKeyHelpEntries(opts.mode, lang, device);
    container.classList.add('p3r-keyhelp');
    container.setAttribute('role', 'toolbar');
    container.innerHTML = entries
      .map((item) => {
        const extraCls = item.action === 'back' && opts.includeSceneBackClass ? ' scene__back' : '';
        const extraAttr = item.action === 'back' && opts.includeSceneBackClass ? ' data-back' : '';
        return (
          `<button type="button" class="p3r-keyhelp__btn p3r-keyhelp__btn--${item.action}${extraCls}" data-kh-action="${item.action}"${extraAttr} aria-label="${esc(item.ariaLabel)}">` +
          `<span class="p3r-keyhelp__glyph" aria-hidden="true">${item.glyphHtml}</span>` +
          `<b class="p3r-keyhelp__label">${esc(item.label)}</b>` +
          `</button>`
        );
      })
      .join('');
  };

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-kh-action]');
    if (!btn) return;
    const action = btn.dataset.khAction as KeyHelpAction | undefined;
    if (action === 'select') opts.onSelect?.();
    else if (action === 'open') opts.onOpen?.();
    else if (action === 'back') opts.onBack?.();
  };

  const onDeviceEvent = (e: Event) => {
    const next = (e as CustomEvent<{ device?: KeyHelpDevice }>).detail?.device;
    if (next && next !== device) {
      device = next;
      render();
    }
  };

  container.addEventListener('click', onClick);
  window.addEventListener('atelier:lang-change', render);
  window.addEventListener('atelier:input-device', onDeviceEvent);
  render();

  return () => {
    container.removeEventListener('click', onClick);
    window.removeEventListener('atelier:lang-change', render);
    window.removeEventListener('atelier:input-device', onDeviceEvent);
  };
}
