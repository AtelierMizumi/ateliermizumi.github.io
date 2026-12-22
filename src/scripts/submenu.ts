import { moveCursor, windowStart } from '../lib/submenu-cursor';
import { getSharedAudio, type AudioCue } from './procedural-fx';
import { readAtelierConfig } from './layout-config';

const VISIBLE_ROWS = 7;
const WHEEL_GAP_MS = 90;

function playCue(cue: AudioCue): void {
  const cfg = readAtelierConfig();
  const sfx = getSharedAudio();
  sfx.setMuted(!cfg.sfxEnabled);
  sfx.setVolume(cfg.sfxVolume);
  if (cfg.sfxEnabled) sfx.play(cue);
}

/** Cursor navigation for a [data-submenu]: keys, wheel, hover and click move the cursor; Enter/click opens the primary link. */
export function bindSubMenu(): () => void {
  if (typeof document === 'undefined') return () => {};
  const root = document.querySelector<HTMLElement>('[data-submenu]');
  if (!root) return () => {};
  const list = root.querySelector<HTMLElement>('[data-sub-list]')!;
  const allRows = [...root.querySelectorAll<HTMLButtonElement>('[data-sub-row]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-sub-panel]')];
  const countEl = root.querySelector<HTMLElement>('[data-sub-count]');
  if (allRows.length === 0) return () => {};
  // Rows a filter has hidden (their <li> is [hidden]) drop out of the cursor's reach.
  let rows = allRows;

  let cur = -1;
  let start = 0;
  let lastWheel = 0;

  const select = (idx: number, opts: { sound?: boolean; focus?: boolean } = {}) => {
    if (rows.length === 0) return;
    const next = Math.max(0, Math.min(rows.length - 1, idx));
    if (next === cur) return;
    cur = next;
    rows.forEach((r, i) => {
      if (i === cur) {
        r.setAttribute('data-list-selected', '');
        r.setAttribute('aria-current', 'true');
      } else {
        r.removeAttribute('data-list-selected');
        r.removeAttribute('aria-current');
      }
    });
    const id = rows[cur].dataset.subRow;
    panels.forEach((p) => {
      p.hidden = p.dataset.subPanel !== id;
    });
    root.dataset.subCurrent = id ?? '';
    root.dataset.subIndex = String(cur);
    root.dispatchEvent(new CustomEvent('atelier:submenu-select', { bubbles: true, detail: { index: cur } }));
    if (countEl) countEl.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(rows.length).padStart(2, '0')}`;
    start = windowStart(cur, start, VISIBLE_ROWS, rows.length);
    rows[cur].scrollIntoView({ block: 'nearest' });
    if (opts.focus) rows[cur].focus({ preventScroll: true });
    if (opts.sound) playCue('cursor');
  };

  const refresh = () => {
    rows = allRows.filter((r) => !r.closest('li')?.hidden);
    cur = -1;
    start = 0;
    allRows.forEach((r) => {
      r.removeAttribute('data-list-selected');
      r.removeAttribute('aria-current');
    });
    panels.forEach((p) => {
      p.hidden = true;
    });
    root.dataset.subCurrent = '';
    if (countEl) countEl.textContent = '';
    if (rows.length > 0) select(0);
  };

  const step = (delta: number) => select(moveCursor(cur, delta, rows.length), { sound: true, focus: true });

  const open = () => {
    const link = panels.find((p) => !p.hidden)?.querySelector<HTMLAnchorElement>('a[href]');
    if (!link) return;
    playCue('confirm');
    link.click();
  };

  const onKey = (e: KeyboardEvent) => {
    const tgt = e.target as HTMLElement | null;
    if (tgt?.closest('input, textarea, select, [contenteditable]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const inDetail = !!tgt?.closest('[data-sub-detail]');
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      select(0, { sound: true, focus: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      select(rows.length - 1, { sound: true, focus: true });
    } else if (e.key === 'Enter' && !inDetail && (!tgt?.closest('a, button, summary') || tgt.closest('[data-sub-row]'))) {
      e.preventDefault();
      open();
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel < WHEEL_GAP_MS) return;
    lastWheel = now;
    step(e.deltaY > 0 ? 1 : -1);
  };

  const cleanups: Array<() => void> = [];
  allRows.forEach((row) => {
    const onEnter = (e: PointerEvent) => {
      const i = rows.indexOf(row);
      if (i >= 0 && e.pointerType === 'mouse') select(i, { sound: true });
    };
    const onClick = () => {
      const i = rows.indexOf(row);
      if (i < 0) return;
      if (cur !== i) select(i, { sound: true, focus: true });
      open();
    };
    row.addEventListener('pointerenter', onEnter);
    row.addEventListener('click', onClick);
    cleanups.push(() => {
      row.removeEventListener('pointerenter', onEnter);
      row.removeEventListener('click', onClick);
    });
  });
  addEventListener('keydown', onKey);
  list.addEventListener('wheel', onWheel, { passive: false });
  root.addEventListener('atelier:submenu-refresh', refresh);
  select(0);

  return () => {
    root.removeEventListener('atelier:submenu-refresh', refresh);
    removeEventListener('keydown', onKey);
    list.removeEventListener('wheel', onWheel);
    cleanups.forEach((c) => c());
  };
}
