/**
 * ?studio=1 Layer Inspector & 60fps Slow-Mo Scrubber controller.
 * Loaded ONLY inside the dynamic studio chunk (0 KB for normal visitors).
 */

import { LAYER_KEYS, defaultLayerMask, type LayerKey, type LayerMask } from '../../slab-shadow';
export { LAYER_KEYS, defaultLayerMask, type LayerKey, type LayerMask };

export function applyDomLayerMask(mask: LayerMask): void {
  const doc = document;
  const water = doc.querySelector<HTMLElement>('.water');
  if (water) water.style.visibility = mask.water ? 'visible' : 'hidden';

  const slabLeft = doc.querySelector<HTMLElement>('.home__slab--left');
  if (slabLeft) slabLeft.style.visibility = mask.slab ? 'visible' : 'hidden';

  doc.querySelectorAll<HTMLElement>('.scene__shape').forEach((el) => {
    el.style.visibility = mask.slab ? 'visible' : 'hidden';
  });

  doc.querySelectorAll<HTMLElement>('.menu__wedge, .menu__red').forEach((el) => {
    el.style.visibility = mask.cursor ? 'visible' : 'hidden';
  });
}

export function syncWaapiPlaybackRate(scale: number): void {
  if (typeof window !== 'undefined') {
    (window as any).__studioTimeScale = scale;
  }
  if (typeof document === 'undefined' || !document.getAnimations) return;
  for (const anim of document.getAnimations()) {
    try {
      anim.playbackRate = scale;
    } catch {
      /* ignore finished/readonly animations */
    }
  }
}

export function mountLayerInspector(
  doc: Document,
  dock: HTMLElement,
  listen: (node: EventTarget, event: string, handler: EventListenerOrEventListenerObject) => void,
): { refresh(): void } {
  const details = doc.createElement('details');
  const summary = doc.createElement('summary');
  summary.textContent = 'LAYER INSPECTOR & 60FPS SLOW-MO';
  details.append(summary);

  const body = doc.createElement('div');
  body.className = 'studio-section';
  details.append(body);
  dock.append(details);

  const heroApi = () => (window as any).__hero;
  const maskState: LayerMask = heroApi()?.getLayerMask?.() ?? defaultLayerMask();

  const updateLayer = (key: LayerKey, checked: boolean) => {
    maskState[key] = checked;
    heroApi()?.setLayerMask?.({ ...maskState });
    applyDomLayerMask(maskState);
    if (key === 'caustics' && (window as any).__water) {
      (window as any).__water.setPaused(!checked);
    }
  };

  for (const key of LAYER_KEYS) {
    const label = doc.createElement('label');
    label.className = 'studio-field';
    const span = doc.createElement('span');
    span.textContent = key;
    const cb = doc.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(maskState[key]);
    cb.dataset.layerToggle = key;
    listen(cb, 'change', () => updateLayer(key, cb.checked));
    label.append(span, cb);
    body.append(label);
  }

  // Slow-Mo slider (0.1x .. 1.0x)
  const slowLabel = doc.createElement('label');
  slowLabel.className = 'studio-field';
  const slowSpan = doc.createElement('span');
  slowSpan.textContent = 'Slow-Mo (0.1x-1x)';
  const slowInput = doc.createElement('input');
  slowInput.type = 'range';
  slowInput.min = '0.1';
  slowInput.max = '1.0';
  slowInput.step = '0.05';
  slowInput.value = String(heroApi()?.getTimeScale?.() ?? 1);
  slowInput.dataset.studioSlowmo = '';
  const slowOut = doc.createElement('output');
  slowOut.textContent = `${Number(slowInput.value).toFixed(2)}x`;
  slowLabel.append(slowSpan, slowInput, slowOut);
  body.append(slowLabel);

  listen(slowInput, 'input', () => {
    const val = Number(slowInput.value);
    slowOut.textContent = `${val.toFixed(2)}x`;
    heroApi()?.setTimeScale?.(val);
    syncWaapiPlaybackRate(val);
  });

  // Pause + Step +1f (16.67ms)
  const btnRow = doc.createElement('div');
  const pauseBtn = doc.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.textContent = 'Pause 0x';
  pauseBtn.dataset.studioPause = '';
  const stepBtn = doc.createElement('button');
  stepBtn.type = 'button';
  stepBtn.textContent = 'Step +1f (16.67ms)';
  stepBtn.dataset.studioStep = '';
  const resumeBtn = doc.createElement('button');
  resumeBtn.type = 'button';
  resumeBtn.textContent = '1.0x';

  listen(pauseBtn, 'click', () => {
    heroApi()?.setTimeScale?.(0);
    syncWaapiPlaybackRate(0);
    slowOut.textContent = '0.00x';
  });
  listen(stepBtn, 'click', () => {
    heroApi()?.setTimeScale?.(0);
    heroApi()?.stepFrame?.(1 / 60);
    syncWaapiPlaybackRate(0);
    slowOut.textContent = 'STEP +16.7ms';
  });
  listen(resumeBtn, 'click', () => {
    slowInput.value = '1.0';
    slowOut.textContent = '1.00x';
    heroApi()?.setTimeScale?.(1);
    syncWaapiPlaybackRate(1);
  });
  btnRow.append(pauseBtn, stepBtn, resumeBtn);
  body.append(btnRow);

  return {
    refresh() {
      const m = heroApi()?.getLayerMask?.();
      if (!m) return;
      for (const k of LAYER_KEYS) {
        const el = body.querySelector<HTMLInputElement>(`[data-layer-toggle="${k}"]`);
        if (el) el.checked = Boolean(m[k]);
      }
    },
  };
}
