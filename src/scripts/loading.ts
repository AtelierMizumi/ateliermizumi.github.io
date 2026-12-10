// E3 / Dark Hour preloader: sweeps to current real time, waits for Makoto hero readiness if still booting,
// then wipes open via conic-gradient right as CampTopStart kicks off. Any key, click or tap skips it.
import { isReducedMotion } from './layout-config';

export const TIMING = { home: 3500, other: 1000 };

/** Pure: angles (deg, clockwise from 12) of the hands for a given time. */
export function handAngles(d: Date) {
  const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6, second: s * 6 };
}

/** Pure: phase boundaries (ms) of a loading run of the given length: sweep to time, hold, then the opening wipe. */
export function phases(total: number) {
  const sweep = total * 0.5, hold = total * 0.7;
  return { sweep, hold, wipe: total };
}

declare global {
  interface Window {
    __skipLoading?: boolean;
    __loading?: { playing: boolean; total: number; skip(): void; replay(): void };
  }
}

function build(d: Date) {
  const el = document.createElement('div');
  el.className = 'loading';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Đang tải');
  const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="50" y1="${i % 5 ? 8.6 : 7.4}" x2="50" y2="${i % 5 ? 10.2 : 12.4}" transform="rotate(${i * 6} 50 50)" class="${i % 5 ? 't' : 'T'}"/>`).join('');
  const numerals = [[12, 50, 22], [3, 78, 50], [6, 50, 78], [9, 22, 50]].map(([n, x, y]) => `<text x="${x}" y="${y}" class="num">${n}</text>`).join('');
  const months = ['THG 1', 'THG 2', 'THG 3', 'THG 4', 'THG 5', 'THG 6', 'THG 7', 'THG 8', 'THG 9', 'THG 10', 'THG 11', 'THG 12'];
  el.innerHTML = `<div class="loading__veil"></div><svg viewBox="0 0 100 100" class="loading__clock" aria-hidden="true">
    <circle cx="50" cy="50" r="48" class="rim"/><circle cx="50" cy="50" r="45" class="face"/><circle cx="50" cy="50" r="42" class="ring"/>${ticks}${numerals}
    <g class="hand hand--h"><polygon points="50,55 47.6,50 48.6,31 50,26 51.4,31 52.4,50"/></g>
    <g class="hand hand--m"><polygon points="50,57 48,50 48.8,19 50,13 51.2,19 52,50"/></g>
    <g class="hand--s"><line x1="50" y1="60" x2="50" y2="11"/><circle cx="50" cy="50" r="3.2" class="cap"/><circle cx="50" cy="50" r="1.1" class="pin"/></g></svg>
    <div class="loading__date"><b>${d.getDate()}</b><span>${months[d.getMonth()]}</span></div><span class="loading__skip">Bấm phím bất kỳ để bỏ qua</span>`;
  return el;
}

export function playLoading(total: number, waitForMakoto = false) {
  window.__loading?.skip();
  if (isReducedMotion()) return;

  const d = new Date(), a = handAngles(d), ph = phases(total);
  const el = build(d);
  document.body.append(el);
  const q = (s: string) => el.querySelector<SVGElement | HTMLElement>(s)!;

  const swing = (node: Element, to: number, extra: number) =>
    node.animate(
      [{ rotate: '0deg' }, { rotate: `${to + extra}deg`, offset: 0.8, easing: 'ease-out' }, { rotate: `${to}deg` }],
      { duration: ph.sweep, fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)' },
    );

  const anims: Animation[] = [swing(q('.hand--h'), a.hour, 8), swing(q('.hand--m'), a.minute, 14), swing(q('.hand--s'), a.second, 20)];
  const secEl = q('.hand--s'), veil = q('.loading__veil');
  veil.style.setProperty('--from', `${a.second}deg`);

  let ended = false;
  let wipeStarted = false;
  let waitTimer = 0;
  const startedAt = performance.now();
  const state = { playing: true, total, skip() { end(); }, replay() { playLoading(TIMING.home, false); } };

  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(waitTimer);
    window.removeEventListener('atelier:makoto-ready', onReady);
    removeEventListener('keydown', onSkip, true);
    removeEventListener('pointerdown', onSkip, true);
    state.playing = false;
    anims.forEach((x) => x.cancel());
    el.remove();
  };

  const startWipe = () => {
    if (ended || wipeStarted) return;
    wipeStarted = true;
    clearTimeout(waitTimer);
    window.removeEventListener('atelier:makoto-ready', onReady);
    window.dispatchEvent(new CustomEvent('atelier:stage-replay'));
    const run = ph.wipe - ph.hold;
    const start = a.second;
    anims.push(secEl.animate([{ rotate: `${start}deg` }, { rotate: `${start + 360}deg` }], { duration: run, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' }));
    anims.push(veil.animate([{ '--a': '0deg' }, { '--a': '360deg' }] as any, { duration: run, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' }));
    const clockFade = q('.loading__clock').animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: run, fill: 'forwards' });
    anims.push(clockFade);
    clockFade.finished.then(end, () => {});
  };

  const minHold = total >= TIMING.home ? 1950 : ph.hold;
  const onReady = () => {
    const elapsed = performance.now() - startedAt;
    const remainMin = Math.max(0, minHold - elapsed);
    clearTimeout(waitTimer);
    waitTimer = window.setTimeout(startWipe, remainMin);
  };

  const onSkip = () => end();
  addEventListener('keydown', onSkip, true);
  addEventListener('pointerdown', onSkip, true);

  if (waitForMakoto && document.documentElement.dataset.makotoActive !== '1') {
    const readyWait = total >= TIMING.home ? Math.round(ph.hold) : Math.round(ph.hold);
    window.addEventListener('atelier:makoto-ready', onReady, { once: true });
    waitTimer = window.setTimeout(startWipe, readyWait);
  } else {
    waitTimer = window.setTimeout(startWipe, ph.hold);
  }

  window.__loading = state;
}

/** First full load only: ClientRouter keeps this module alive between pages, so client navigations never replay it. */
export function initLoading() {
  if (window.__skipLoading || (window as any).__loadingStarted) return;
  (window as any).__loadingStarted = true;
  playLoading(location.pathname === '/' ? TIMING.home : TIMING.other, true);
}

export function replayLoading() {
  playLoading(TIMING.home, false);
}
