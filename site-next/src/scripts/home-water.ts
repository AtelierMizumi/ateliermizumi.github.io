import { createWater } from './water';

/** One water per page view: ClientRouter swaps the DOM, so create on astro:page-load and release the GL context on astro:before-swap. */
export function initHomeWater() {
  window.__water?.destroy();
  const canvas = document.querySelector<HTMLCanvasElement>('[data-water]');
  if (!canvas) return;
  const debug = document.querySelector<HTMLElement>('[data-debug]');
  const on = new URLSearchParams(location.search).has('debug');
  if (debug) debug.hidden = !on;
  createWater(canvas, { pauseButton: document.querySelector<HTMLButtonElement>('[data-water-pause]'), debug: on ? debug : null });
}
export function destroyHomeWater() { window.__water?.destroy(); }
