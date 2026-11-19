// @ts-ignore plain JS module vendored from atelier-ds
import { createNavigator } from '../vendor/atelier-ds/js/input.js';
import { redClip } from '../data/menu';
import { navigate } from 'astro:transitions/client';

type Nav = { index: number; select(i: number, focus?: boolean): void; destroy(): void };
declare global { interface Window { __menu?: Nav & { cur: number }; } }

// All selection motion is Web Animations (not rAF), so a test can pause every animation and scrub it frame by frame.
const OUT = 'cubic-bezier(.05,.7,.1,1)', SPRING = 'cubic-bezier(.2,.9,.25,1.2)';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Only controllers with the browser's "standard" mapping count. Gaming mice and other HID devices expose joystick interfaces (mapping '')
 *  whose buttons would otherwise "confirm" and open menu items on their own. (Upstream fix belongs in atelier-ds createNavigator.) */
function onlyStandardPads() {
  const nav = navigator as any;
  if (!nav.getGamepads || nav.__padsFiltered) return;
  const real = nav.getGamepads.bind(navigator);
  nav.getGamepads = () => [...real()].map((g: Gamepad | null) => (g && g.mapping === 'standard' ? g : null));
  nav.__padsFiltered = true;
}

export function initMenu() {
  onlyStandardPads();
  window.__menu?.destroy();                       // one instance only (ClientRouter swaps would otherwise stack listeners)
  const root = document.querySelector<HTMLElement>('[data-menu]');
  if (!root) return;
  // createNavigator's destroy() does not remove the hover/focus listeners it puts on each item: re-initialising on the same DOM
  // would animate twice, so start from clean copies of the links.
  if (root.dataset.bound) root.querySelectorAll('.menu__item').forEach((a) => a.replaceWith(a.cloneNode(true)));
  root.dataset.bound = '1';
  const items = [...root.querySelectorAll<HTMLAnchorElement>('.menu__item')];
  const lis = items.map((a) => a.parentElement as HTMLElement);
  const cmd = document.querySelector<HTMLElement>('[data-cmd]')!, q = document.querySelector<HTMLElement>('[data-q]')!;
  const prompts = document.querySelector<HTMLElement>('[data-prompts]')!;
  let cur = -1, pulse: Animation | null = null, lastPointer = 'mouse', curAtDown = -1, noteTimer = 0;

  const shift = (k: number, sel: number) => (k < sel ? '0 -.08em' : k > sel ? '0 .16em' : '0 0');
  const wedges = (a: HTMLElement) => ({
    white: a.querySelector<HTMLElement>('.menu__wedge--white')!, pink: a.querySelector<HTMLElement>('.menu__wedge--pink')!,
    red: a.querySelector<HTMLElement>('.menu__red')!,
  });

  function setGuide(i: number) {
    const a = items[i];
    cmd.textContent = a.dataset.command ?? ''; q.textContent = a.dataset.question ?? '';
  }

  function apply(i: number, animate = true) {
    if (i === cur) return;
    const prev = cur; cur = i;
    pulse?.cancel(); pulse = null;
    items.forEach((a, k) => { if (k === i) a.setAttribute('data-selected', ''); else a.removeAttribute('data-selected'); });
    setGuide(i);
    if (!animate || reduce()) { lis.forEach((li, k) => (li.style.translate = shift(k, i))); return; }

    // the previous word shrinks back; its cursor is gone on the same frame (the cursor does not travel)
    if (prev >= 0) items[prev].animate({ scale: ['1.3', '1'] }, { duration: 100, easing: OUT });
    // neighbours are pushed away as the selected word grows
    lis.forEach((li, k) => {
      const from = li.style.translate || '0 0', to = shift(k, i);
      li.style.translate = to;
      li.animate({ translate: [from, to] }, { duration: 140, easing: OUT });
    });
    // the selected word springs up; the wedge GROWS in place from its tip (short, then a little long, then settled)
    const a = items[i], w = Number(a.dataset.w), { white, pink, red } = wedges(a);
    // easing is set PER KEYFRAME: an `easing` option would restart the curve in every segment and finish the growth in one frame
    a.animate([{ scale: '1', easing: 'ease-out' }, { scale: '1.38', offset: .55, easing: 'ease-in-out' }, { scale: '1.3' }], { duration: 130 });
    const grow = (el: HTMLElement, delay: number, dur: number) => el.animate(
      [{ scale: '.3 .55', opacity: .9, easing: 'linear' }, { scale: '1.07 1.04', opacity: 1, offset: .6, easing: 'ease-out' }, { scale: '1 1', opacity: 1 }], { duration: dur, delay, fill: 'backwards' });
    grow(white, 0, 120); grow(pink, 20, 130);
    red.animate([{ clipPath: redClip(w, .3, .55), easing: 'linear' }, { clipPath: redClip(w, 1.07, 1.04), offset: .6, easing: 'ease-out' }, { clipPath: redClip(w, 1, 1) }], { duration: 120 });
    // the pink wedge pulses (scale 1.05 for 100 ms every 750 ms) once the growth has settled
    pulse = pink.animate([{ scale: '1 1', offset: 0 }, { scale: '1.05 1.05', offset: .133 }, { scale: '1 1', offset: .267 }, { scale: '1 1', offset: 1 }],
      { duration: 750, iterations: Infinity, delay: 150 });
  }

  function open(i: number) {
    const a = items[i];
    if (a.hasAttribute('data-soon')) {
      a.animate({ translate: ['0 0', '-.12em 0', '.12em 0', '-.08em 0', '0 0'] }, { duration: 260, easing: 'ease-out' });
      const keep = q.textContent; q.textContent = 'Mục này sắp có'; clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => { if (cur === i) q.textContent = keep; }, 1600);
      return;
    }
    navigate(a.href);                                   // goes through the view transition (blot) like a click does
  }

  const nav = createNavigator({
    items, prompts, labels: { nav: 'Chọn', confirm: 'Mở', back: 'Về' },
    onSelect: (i: number) => apply(i), onConfirm: (i: number) => open(i), onBack: () => apply(0),
  }) as Nav;
  window.__menu = Object.assign(nav, { cur }) as any;
  Object.defineProperty(window.__menu, 'cur', { get: () => cur, configurable: true });

  const onPointerDown = (e: PointerEvent) => { lastPointer = e.pointerType; curAtDown = cur; };   // before the emulated mouseenter of a tap changes `cur`
  root.addEventListener('pointerdown', onPointerDown);
  items.forEach((a, i) => a.addEventListener('click', (e) => {
    if (a.hasAttribute('data-soon')) { e.preventDefault(); apply(i); open(i); return; }
    if (lastPointer === 'touch' && curAtDown !== i) { e.preventDefault(); apply(i); }   // first tap selects, second tap opens
  }));
  // Enter or Space opens the selected item even when no link has focus yet (the selection is the focus indicator)
  const onSpace = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const focused = items.includes(document.activeElement as HTMLAnchorElement);
    if (focused && e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement).click(); }
    else if (!focused && cur >= 0) { e.preventDefault(); open(cur); }
  };
  addEventListener('keydown', onSpace);

  const destroy = nav.destroy.bind(nav);
  window.__menu!.destroy = () => { destroy(); removeEventListener('keydown', onSpace); root.removeEventListener('pointerdown', onPointerDown); pulse?.cancel(); };
  apply(0, false);                                   // initial state without animation (the opening is slice E3)
}
