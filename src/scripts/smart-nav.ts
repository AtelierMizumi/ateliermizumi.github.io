import { getSharedAudio } from './procedural-fx';
import { readAtelierConfig } from './layout-config';

export interface ContextMenuCheckInput {
  shiftKey: boolean;
  selectionText: string;
  tagName: string;
  inAllowedSelector: boolean;
}

const NATIVE_CONTEXT_SELECTOR =
  'pre, code, input, textarea, select, [contenteditable=""], [contenteditable="true"], img, a[href^="http"], a[target="_blank"]';

const NATIVE_TAGS = new Set(['PRE', 'CODE', 'INPUT', 'TEXTAREA', 'SELECT', 'IMG']);

/**
 * Pure guard for Smart Right-Click Back:
 * Allows native browser menu when Shift is held, text is selected,
 * or pointer is over code blocks, form inputs, images, or external links.
 */
export function shouldAllowNativeContextMenu(input: ContextMenuCheckInput): boolean {
  if (input.shiftKey) return true;
  if (input.selectionText.trim().length > 0) return true;
  if (input.inAllowedSelector) return true;
  if (NATIVE_TAGS.has(input.tagName.toUpperCase())) return true;
  return false;
}

function playBackSfx(): void {
  const cfg = readAtelierConfig();
  const sfx = getSharedAudio();
  sfx.setMuted(!cfg.sfxEnabled);
  sfx.setVolume(cfg.sfxVolume);
  if (cfg.sfxEnabled) sfx.play('back');
}

function playSelectSfx(): void {
  const cfg = readAtelierConfig();
  const sfx = getSharedAudio();
  sfx.setMuted(!cfg.sfxEnabled);
  sfx.setVolume(cfg.sfxVolume);
  if (cfg.sfxEnabled) sfx.play('select');
}

export function triggerSmartBack(): void {
  if (typeof document === 'undefined') return;

  // 1. Open Lightbox takes top priority
  const lightbox = document.querySelector<HTMLElement>('[data-post-lightbox][data-open="1"]');
  if (lightbox) {
    playBackSfx();
    lightbox.querySelector<HTMLButtonElement>('[data-lightbox-close]')?.click();
    return;
  }

  // 2. Scene subpage -> trigger [data-back]
  const backBtn = document.querySelector<HTMLButtonElement>('[data-back]');
  if (backBtn) {
    backBtn.click();
    return;
  }

  // 3. Home page -> close MP3 dock if open, otherwise reset cursor to slot 0
  const dock = document.querySelector<HTMLElement>('[data-mp3-dock]:not([hidden])');
  if (dock) {
    playBackSfx();
    document.querySelector<HTMLButtonElement>('[data-layout-toggle]')?.click();
    return;
  }

  if (typeof window !== 'undefined' && (window as any).__menu) {
    playBackSfx();
    (window as any).__menu.select(0, false);
  }
}

let smartNavBound = false;

export function initSmartNav(): void {
  if (typeof document === 'undefined' || smartNavBound) return;
  smartNavBound = true;

  document.addEventListener('contextmenu', (e: MouseEvent) => {
    const target = e.target instanceof Element ? e.target : null;
    const selectionText = typeof window !== 'undefined' ? (window.getSelection?.()?.toString?.() ?? '') : '';
    const allowed = shouldAllowNativeContextMenu({
      shiftKey: e.shiftKey,
      selectionText,
      tagName: target?.tagName ?? '',
      inAllowedSelector: Boolean(target?.closest(NATIVE_CONTEXT_SELECTOR)),
    });
    if (allowed) return;
    e.preventDefault();
    triggerSmartBack();
  });
}

/** Keyboard Up/Down/W/S navigation inside list subpages (yields to natural scroll in Reading Mode). */
export function bindSceneListNav(): () => void {
  if (typeof document === 'undefined') return () => {};
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  if (!scene || scene.classList.contains('scene--post')) return () => {};

  const getItems = (): HTMLElement[] => {
    const selectors = [
      '.scene--journal .posts li:not([hidden]) a',
      '.scene--projects .projects a.projects__link, .scene--projects .projects > li > a',
      '.scene--contact .contacts a',
      '.scene--archive .scene__body a',
    ];
    for (const sel of selectors) {
      const found = [...scene.querySelectorAll<HTMLElement>(sel)].filter(
        (el) => el.offsetParent !== null && !el.closest('[hidden]'),
      );
      if (found.length > 0) return found;
    }
    return [];
  };

  let cur = -1;
  const setCur = (idx: number, focusItem = true) => {
    const items = getItems();
    if (items.length === 0) return;
    const next = (idx + items.length) % items.length;
    items.forEach((el, i) => {
      if (i === next) el.setAttribute('data-list-selected', '');
      else el.removeAttribute('data-list-selected');
    });
    if (cur !== next) playSelectSfx();
    cur = next;
    if (focusItem) items[next].focus({ preventScroll: false });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tgt = e.target as HTMLElement | null;
    if (tgt?.closest('input, textarea, select, [contenteditable]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const items = getItems();
    if (items.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      const activeIdx = items.indexOf(document.activeElement as HTMLElement);
      setCur(activeIdx >= 0 ? activeIdx + 1 : cur + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      const activeIdx = items.indexOf(document.activeElement as HTMLElement);
      setCur((activeIdx >= 0 ? activeIdx : cur <= 0 ? 0 : cur) - 1);
    }
  };

  addEventListener('keydown', onKeyDown);
  return () => {
    removeEventListener('keydown', onKeyDown);
  };
}
