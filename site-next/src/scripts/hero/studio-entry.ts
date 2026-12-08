import './studio/studio.css';
import { mountStudio } from './studio/studio-ui.js';
import * as codec from './studio/preset-codec.js';

export function mountStudioOverlay(hostEl: HTMLElement, stage: unknown) {
  (window as any).__ATELIER_STUDIO_MOUNTED__ = true;
  return mountStudio(hostEl, stage, codec);
}
