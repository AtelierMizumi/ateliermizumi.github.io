import { createWater } from './water';

/** Persisted water across Home <-> Journal: rebind UI controls when the persisted canvas survives swap, otherwise create/release. */
export function initHomeWater() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-water]');
  if (!canvas) {
    window.__water?.destroy();
    return;
  }
  const debug = document.querySelector<HTMLElement>('[data-debug]');
  const on = new URLSearchParams(location.search).has('debug');
  if (debug) debug.hidden = !on;
  const pauseButton = document.querySelector<HTMLButtonElement>('[data-water-pause]');
  if ((canvas as any).__hasWater && window.__water) {
    window.__water.rebindControls?.({ pauseButton, debug: on ? debug : null });
    return;
  }
  window.__water?.destroy();
  (canvas as any).__hasWater = true;
  createWater(canvas, { pauseButton, debug: on ? debug : null });
}
export function destroyHomeWater() { window.__water?.destroy(); }
