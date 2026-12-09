// @ts-ignore plain JS module vendored from atelier-ds
import { createNavigator } from '../vendor/atelier-ds/js/input.js';
import { redClip } from '../data/menu';
import { BEZIER_MAP } from './easing';
import { getSharedAudio } from './procedural-fx';
import { readAtelierConfig, writeAtelierConfig, toggleLayoutMode, isReducedMotion } from './layout-config';
import { t } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';
import { mountKeyHelp, type KeyHelpDevice } from './keyhelp';
import { navigate } from 'astro:transitions/client';

type Nav = { index: number; select(i: number, focus?: boolean): void; destroy(): void };
declare global { interface Window { __menu?: Nav & { cur: number }; } }

// All selection motion is Web Animations (not rAF), so a test can pause every animation and scrub it frame by frame.
const OUT = BEZIER_MAP.curveUp2;
const reduce = () => isReducedMotion();

export function initMenu() {
  window.__menu?.destroy();                       // one instance only (ClientRouter swaps would otherwise stack listeners)
  const root = document.querySelector<HTMLElement>('[data-menu]');
  if (!root) return;
  if (root.dataset.bound) root.querySelectorAll('.menu__item').forEach((a) => a.replaceWith(a.cloneNode(true)));
  root.dataset.bound = '1';
  const items = [...root.querySelectorAll<HTMLAnchorElement>('.menu__item')];
  const lis = items.map((a) => a.parentElement as HTMLElement);
  const cmd = document.querySelector<HTMLElement>('[data-cmd]')!, q = document.querySelector<HTMLElement>('[data-q]')!;
  const prompts = document.querySelector<HTMLElement>('[data-prompts]')!;
  const audio = getSharedAudio();
  const initialCfg = readAtelierConfig();
  audio.setMuted(!initialCfg.sfxEnabled);
  audio.setVolume(initialCfg.sfxVolume);
  const audioBtn = document.querySelector<HTMLButtonElement>('[data-audio-toggle]');
  const layoutBtn = document.querySelector<HTMLButtonElement>('[data-layout-toggle]');
  const mp3DockEl = document.querySelector<HTMLElement>('[data-mp3-dock]');
  let unbindDock: (() => void) | null = null;
  let cur = -1, pulse: Animation | null = null, lastPointer = 'mouse', curAtDown = -1, noteTimer = 0;
  let activeAnims: Animation[] = [];

  const syncAudioBtn = () => {
    if (!audioBtn) return;
    audioBtn.setAttribute('aria-pressed', String(!audio.muted));
    const sp = audioBtn.querySelector('span');
    if (sp) sp.textContent = t(getActiveLocale(), audio.muted ? 'home.btn.sfxOff' : 'home.btn.sfxOn');
  };
  const onAudioClick = () => {
    audio.toggle();
    writeAtelierConfig({ sfxEnabled: !audio.muted });
    syncAudioBtn();
    if (!audio.muted) audio.play('select');
  };
  audioBtn?.addEventListener('click', onAudioClick);
  syncAudioBtn();

  const syncDockMode = (mode: 'classic' | 'mp3-dock') => {
    const show = mode === 'mp3-dock';
    if (layoutBtn) {
      layoutBtn.setAttribute('aria-pressed', String(show));
      const sp = layoutBtn.querySelector('span');
      if (sp) sp.textContent = t(getActiveLocale(), show ? 'home.btn.classic' : 'home.btn.mp3Dock');
    }
    if (mp3DockEl) {
      mp3DockEl.hidden = !show;
      if (show && !unbindDock) {
        import('./mp3-dock')
          .then(({ mountMp3UI }) => {
            if (!mp3DockEl.hidden && root.dataset.bound === '1') {
              unbindDock = mountMp3UI(mp3DockEl);
            }
          })
          .catch((err) => console.error('[mp3-dock] load failed:', err));
      } else if (!show && unbindDock) {
        unbindDock();
        unbindDock = null;
      }
    }
  };
  const onLayoutClick = () => {
    const next = toggleLayoutMode();
    if (!audio.muted) audio.play('layoutSwitch');
    syncDockMode(next);
  };
  layoutBtn?.addEventListener('click', onLayoutClick);
  syncDockMode(initialCfg.layoutMode);

  const emitRippleAtItem = (el: HTMLElement, color = '#62E6FF') => {
    const rect = el.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent('atelier:ripple', {
        detail: { x: rect.left + rect.width * 0.35, y: rect.top + rect.height * 0.5, color },
      }),
    );
  };

  const shift = (k: number, sel: number) => (k < sel ? '0 -.08em' : k > sel ? '0 .16em' : '0 0');
  const wedges = (a: HTMLElement) => ({
    white: a.querySelector<HTMLElement>('.menu__wedge--white')!,
    pink: a.querySelector<HTMLElement>('.menu__wedge--pink')!,
    red: a.querySelector<HTMLElement>('.menu__red')!,
  });

  function setGuide(i: number) {
    const a = items[i];
    cmd.textContent = a.dataset.command ?? '';
    q.textContent = a.dataset.question ?? '';
  }

  function clearActiveAnims() {
    for (const anim of activeAnims) anim.cancel();
    activeAnims = [];
  }

  function apply(i: number, animate = true) {
    if (i === cur) return;
    const prev = cur;
    cur = i;
    clearActiveAnims();
    pulse?.cancel();
    pulse = null;
    items.forEach((a, k) => {
      if (k === i) a.setAttribute('data-selected', '');
      else a.removeAttribute('data-selected');
    });
    setGuide(i);
    if (animate && prev >= 0) {
      audio.play('select');
      emitRippleAtItem(items[i], '#16CFFB');
    }
    if (!animate || reduce()) {
      lis.forEach((li, k) => (li.style.translate = shift(k, i)));
      return;
    }

    const track = (anim: Animation) => {
      const rate = (window as any).__studioTimeScale;
      if (typeof rate === 'number' && Number.isFinite(rate)) {
        anim.playbackRate = rate;
      }
      activeAnims.push(anim);
      return anim;
    };

    if (prev >= 0) track(items[prev].animate({ scale: ['1.3', '1'] }, { duration: 100, easing: OUT }));
    lis.forEach((li, k) => {
      const from = li.style.translate || '0 0', to = shift(k, i);
      li.style.translate = to;
      track(li.animate({ translate: [from, to] }, { duration: 140, easing: OUT }));
    });

    // 3-phase cursor morph (PR-T2):
    // Phase 1 (90ms): text pop peaking early (~25ms = offset 0.28)
    // Phase 2 (133ms): white + pink wedge grow + X overshoot In_Bounce (+6.5% -> +3.2% -> +4.3% -> 0)
    // Phase 3 (infinite 750ms cycle): pink pulse 1.05x settle breath (all finite anims end <= 200ms)
    const a = items[i], w = Number(a.dataset.w), { white, pink, red } = wedges(a);
    track(a.animate(
      [
        { scale: '1', easing: OUT },
        { scale: '1.38', offset: 0.28, easing: 'ease-in-out' },
        { scale: '1.3' },
      ],
      { duration: 90 },
    ));
    const grow = (el: HTMLElement, delay: number, dur: number) =>
      track(el.animate(
        [
          { scale: '.3 .55', translate: '0 0', opacity: 0.9, easing: 'linear' },
          { scale: '1.05 1.04', translate: '.065em 0', opacity: 1, offset: 0.38, easing: OUT },
          { scale: '.99 1.01', translate: '.032em 0', opacity: 1, offset: 0.72, easing: OUT },
          { scale: '1.02 1.01', translate: '.043em 0', opacity: 1, offset: 0.88, easing: OUT },
          { scale: '1 1', translate: '0 0', opacity: 1 },
        ],
        { duration: dur, delay, fill: 'backwards' },
      ));
    grow(white, 0, 120);
    grow(pink, 20, 133);
    track(red.animate(
      [
        { clipPath: redClip(w, 0.3, 0.55), easing: 'linear' },
        { clipPath: redClip(w, 1.05, 1.04), offset: 0.45, easing: OUT },
        { clipPath: redClip(w, 1, 1) },
      ],
      { duration: 120 },
    ));
    pulse = pink.animate(
      [
        { scale: '1 1', offset: 0 },
        { scale: '1.05 1.05', offset: 0.133 },
        { scale: '1 1', offset: 0.267 },
        { scale: '1 1', offset: 1 },
      ],
      { duration: 750, iterations: Infinity, delay: 150 },
    );
    const rate = (window as any).__studioTimeScale;
    if (typeof rate === 'number' && Number.isFinite(rate)) {
      pulse.playbackRate = rate;
    }
  }

  function open(i: number) {
    const a = items[i];
    if (a.hasAttribute('data-soon')) {
      a.animate({ translate: ['0 0', '-.12em 0', '.12em 0', '-.08em 0', '0 0'] }, { duration: 260, easing: 'ease-out' });
      const keep = q.textContent;
      q.textContent = t(getActiveLocale(), 'home.soon');
      clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => { if (cur === i) q.textContent = keep; }, 1600);
      return;
    }
    emitRippleAtItem(a, '#FF7AD0');
    audio.play('confirm');
    audio.play('wipe');
    navigate(a.href);
  }

  const initLoc = getActiveLocale();
  const nav = createNavigator({
    items,
    labels: {
      nav: t(initLoc, 'home.prompts.nav'),
      confirm: t(initLoc, 'home.prompts.confirm'),
      back: t(initLoc, 'home.prompts.back'),
    },
    onSelect: (i: number) => apply(i),
    onConfirm: (i: number) => open(i),
    onBack: () => {
      audio.play('back');
      nav.select(0, false);
    },
  }) as Nav & { mode?: string };

  const unmountKeyHelp = mountKeyHelp(prompts, {
    mode: 'home',
    onSelect: () => nav.select(cur + 1, false),
    onOpen: () => { if (cur >= 0) open(cur); },
    onBack: () => { audio.play('back'); nav.select(0, false); },
  });

  let lastPadMode = 'kb';
  let padCheckRaf = 0;
  const checkDeviceMode = () => {
    const m = nav.mode || 'kb';
    if (m !== lastPadMode) {
      lastPadMode = m;
      const dev = (m === 'xbox' || m === 'ps' || m === 'nintendo' ? m : 'kb') as KeyHelpDevice;
      window.dispatchEvent(new CustomEvent('atelier:input-device', { detail: { device: dev } }));
    }
    padCheckRaf = requestAnimationFrame(checkDeviceMode);
  };
  padCheckRaf = requestAnimationFrame(checkDeviceMode);

  let lastWheelAt = 0;
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < 8) return;
    const tgt = e.target as Element | null;
    if (tgt?.closest('.mp3-dock, .lang-switcher')) return;
    const now = performance.now();
    if (now - lastWheelAt < 90) return;
    lastWheelAt = now;
    e.preventDefault();
    nav.select(cur + (e.deltaY > 0 ? 1 : -1), false);
  };
  addEventListener('wheel', onWheel, { passive: false });

  const onLangChange = () => {
    syncAudioBtn();
    syncDockMode(readAtelierConfig().layoutMode);
    if (cur >= 0) setGuide(cur);
  };
  window.addEventListener('atelier:lang-change', onLangChange);
  window.__menu = Object.assign(nav, { cur }) as any;
  Object.defineProperty(window.__menu, 'cur', { get: () => cur, configurable: true });

  const onPointerDown = (e: PointerEvent) => { lastPointer = e.pointerType; curAtDown = cur; };
  root.addEventListener('pointerdown', onPointerDown);
  items.forEach((a, i) => a.addEventListener('click', (e) => {
    if (a.hasAttribute('data-soon')) { e.preventDefault(); apply(i); open(i); return; }
    if (lastPointer === 'touch' && curAtDown !== i) { e.preventDefault(); apply(i); }
  }));

  const onSpace = (e: KeyboardEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'p') { document.querySelector<HTMLButtonElement>('[data-water-pause]')?.click(); return; }
      if (k === 'r') { document.querySelector<HTMLButtonElement>('[data-replay]')?.click(); return; }
      if (k === 'm') { document.querySelector<HTMLButtonElement>('[data-audio-toggle]')?.click(); return; }
      if (k === 'l') { document.querySelector<HTMLButtonElement>('[data-layout-toggle]')?.click(); return; }
    }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const focused = items.includes(document.activeElement as HTMLAnchorElement);
    if (focused && e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement).click(); }
    else if (!focused && cur >= 0) { e.preventDefault(); open(cur); }
  };
  addEventListener('keydown', onSpace);

  const destroy = nav.destroy.bind(nav);
  const currentDestroy = () => {
    destroy();
    unmountKeyHelp();
    cancelAnimationFrame(padCheckRaf);
    removeEventListener('wheel', onWheel);
    unbindDock?.();
    unbindDock = null;
    window.removeEventListener('atelier:lang-change', onLangChange);
    removeEventListener('keydown', onSpace);
    root.removeEventListener('pointerdown', onPointerDown);
    audioBtn?.removeEventListener('click', onAudioClick);
    layoutBtn?.removeEventListener('click', onLayoutClick);
    clearActiveAnims();
    pulse?.cancel();
    delete root.dataset.bound;
    if (window.__menu?.destroy === currentDestroy) window.__menu = undefined;
  };
  window.__menu!.destroy = currentDestroy;
  apply(0, false);
}
