// E3: the clock loading screen. Every full page load: minute and second hands sweep to the real time, the date shows,
// then the second hand sweeps round and opens the screen onto the page (conic mask). 3.5 s on "/", 1 s elsewhere. Any key, click or tap skips it.
export const TIMING = { home: 3500, other: 1000 };

/** Pure: angles (deg, clockwise from 12) of the hands for a given time. */
export function handAngles(d: Date) {
  const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6, second: s * 6 };
}
/** Pure: phase boundaries (ms) of a loading run of the given length: sweep to time, hold, then the opening wipe. */
export function phases(total: number) { const sweep = total * .5, hold = total * .7; return { sweep, hold, wipe: total }; }

declare global { interface Window { __skipLoading?: boolean; __loading?: { playing: boolean; total: number; skip(): void; replay(): void } } }

const NS = 'http://www.w3.org/2000/svg';
function build(d: Date) {
  const el = document.createElement('div'); el.className = 'loading'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Đang tải');
  const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="50" y1="${i % 5 ? 4.2 : 2.6}" x2="50" y2="6" transform="rotate(${i * 6} 50 50)" class="${i % 5 ? 't' : 'T'}"/>`).join('');
  const months = ['THG 1', 'THG 2', 'THG 3', 'THG 4', 'THG 5', 'THG 6', 'THG 7', 'THG 8', 'THG 9', 'THG 10', 'THG 11', 'THG 12'];
  el.innerHTML = `<div class="loading__veil"></div><svg viewBox="0 0 100 100" class="loading__clock" aria-hidden="true">
    <circle cx="50" cy="50" r="46" class="face"/>${ticks}
    <line class="hand hand--h" x1="50" y1="50" x2="50" y2="28"/><line class="hand hand--m" x1="50" y1="50" x2="50" y2="16"/>
    <g class="hand--s"><line x1="50" y1="56" x2="50" y2="9"/><circle cx="50" cy="50" r="2.4"/></g></svg>
    <div class="loading__date"><b>${d.getDate()}</b> ${months[d.getMonth()]}</div><span class="loading__skip">Bấm phím bất kỳ để bỏ qua</span>`;
  return el;
}

export function playLoading(total: number) {
  window.__loading?.skip();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = new Date(), a = handAngles(d), ph = phases(total);
  const el = build(d); document.body.append(el);
  const q = (s: string) => el.querySelector<SVGElement | HTMLElement>(s)!;
  // hands start at 12 and swing past the time and settle (ease-out), finishing with the sweep phase
  const swing = (node: Element, to: number, extra: number) => node.animate([{ rotate: '0deg' }, { rotate: `${to + extra}deg`, offset: .8, easing: 'ease-out' }, { rotate: `${to}deg` }], { duration: ph.sweep, fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)' });
  const anims: Animation[] = [swing(q('.hand--h'), a.hour, 8), swing(q('.hand--m'), a.minute, 14), swing(q('.hand--s'), a.second, 20)];
  // the second hand keeps running and carries the wipe: it goes one full turn from where it stopped; the mask edge follows it
  const secEl = q('.hand--s'), veil = q('.loading__veil');
  const run = ph.wipe - ph.hold, start = a.second;
  anims.push(secEl.animate([{ rotate: `${start}deg` }, { rotate: `${start + 360}deg` }], { duration: run, delay: ph.hold, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' }));
  anims.push(veil.animate([{ '--a': '0deg' }, { '--a': '360deg' }] as any, { duration: run, delay: ph.hold, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' }));
  anims.push(q('.loading__clock').animate([{ opacity: 1 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: run, delay: ph.hold, fill: 'forwards' }));
  // the page's own conic start must match the hand: rotate the mask start by the hand's start angle
  veil.style.setProperty('--from', `${start}deg`);
  const state = { playing: true, total, skip() { end(); }, replay() { playLoading(total); } };
  const end = () => { if (!state.playing) return; state.playing = false; anims.forEach((x) => x.cancel()); el.remove(); removeEventListener('keydown', end, true); removeEventListener('pointerdown', end, true); };
  addEventListener('keydown', end, true); addEventListener('pointerdown', end, true);
  anims[anims.length - 1].finished.then(end, () => {});
  window.__loading = state;
}

/** First full load only: ClientRouter keeps this module alive between pages, so client navigations never replay it. */
export function initLoading() {
  if (window.__skipLoading || (window as any).__loadingStarted) return;
  (window as any).__loadingStarted = true;
  playLoading(location.pathname === '/' ? TIMING.home : TIMING.other);
}
export function replayLoading() { playLoading(TIMING.home); }
