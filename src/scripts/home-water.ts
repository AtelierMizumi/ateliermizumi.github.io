import { createWater } from './water';

/** One water per page view: ClientRouter swaps the DOM, so create on astro:page-load and release the GL context on astro:before-swap. */
export function initHomeWater() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-water]');
  if (canvas && (canvas as any).__hasWater) return;                         // several page-load listeners may call this: one water per canvas (a lost context cannot be reused)
  window.__water?.destroy();
  if (!canvas) return;
  (canvas as any).__hasWater = true;
  const debug = document.querySelector<HTMLElement>('[data-debug]');
  const on = new URLSearchParams(location.search).has('debug');
  if (debug) debug.hidden = !on;
  createWater(canvas, { pauseButton: document.querySelector<HTMLButtonElement>('[data-water-pause]'), debug: on ? debug : null });
}
export function destroyHomeWater() { window.__water?.destroy(); }
