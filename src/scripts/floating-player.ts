import { t } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';
import { parsePlayerLink, type PlayerSource } from '../lib/player-links';

const KEY = 'atelier.player.v1';
const CORNERS = ['bl', 'br', 'tr', 'tl'] as const;
type Corner = (typeof CORNERS)[number];

interface Saved {
  corner: Corner;
  source: PlayerSource;
  embedUrl: string | null;
}

const ALLOWED_EMBED = /^https:\/\/(open\.spotify\.com\/embed\/|www\.youtube-nocookie\.com\/embed\/)/;

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
    return {
      corner: CORNERS.includes(s.corner as Corner) ? (s.corner as Corner) : 'bl',
      source: s.source === 'youtube' ? 'youtube' : 'spotify',
      embedUrl: typeof s.embedUrl === 'string' && ALLOWED_EMBED.test(s.embedUrl) ? s.embedUrl : null,
    };
  } catch {
    return { corner: 'bl', source: 'spotify', embedUrl: null };
  }
}

export function mountFloatingPlayer(): void {
  const root = document.querySelector<HTMLElement>('[data-player]');
  if (!root || root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  const stage = root.querySelector<HTMLElement>('[data-player-stage]')!;
  const input = root.querySelector<HTMLInputElement>('[data-player-input]')!;
  const msg = root.querySelector<HTMLElement>('[data-player-msg]')!;
  const state = load();
  let frame: HTMLIFrameElement | null = null;

  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const setCorner = (c: Corner) => {
    state.corner = c;
    root.dataset.corner = c;
    save();
  };
  const setOpen = (open: boolean) => {
    root.dataset.open = open ? '1' : '0';
    root.querySelectorAll('[data-player-toggle]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
  };
  const setSource = (source: PlayerSource) => {
    state.source = source;
    root.dataset.source = source;
    root.querySelectorAll('[data-player-source]').forEach((b) => b.setAttribute('aria-selected', String((b as HTMLElement).dataset.playerSource === source)));
  };
  const play = (embedUrl: string, source: PlayerSource) => {
    if (!ALLOWED_EMBED.test(embedUrl)) return;
    state.embedUrl = embedUrl;
    setSource(source);
    save();
    if (frame && frame.src === embedUrl) return;
    frame = document.createElement('iframe');
    frame.className = 'player__frame';
    frame.dataset.kind = source;
    frame.title = source === 'spotify' ? 'Spotify' : 'YouTube';
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = embedUrl;
    stage.replaceChildren(frame);
  };

  // Typing, wheel and clicks inside the player must never drive the site's own menu shortcuts.
  root.addEventListener('keydown', (e) => e.stopPropagation());
  root.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });

  root.querySelectorAll('[data-player-toggle]').forEach((b) => b.addEventListener('click', () => setOpen(root.dataset.open !== '1')));
  root.querySelector('[data-player-move]')?.addEventListener('click', () => setCorner(CORNERS[(CORNERS.indexOf(state.corner) + 1) % CORNERS.length]));
  root.querySelectorAll<HTMLElement>('[data-player-source]').forEach((b) => b.addEventListener('click', () => setSource(b.dataset.playerSource as PlayerSource)));
  root.querySelectorAll<HTMLElement>('[data-player-album]').forEach((b) =>
    b.addEventListener('click', () => {
      msg.textContent = '';
      play(`https://open.spotify.com/embed/album/${b.dataset.playerAlbum}?theme=0`, 'spotify');
    }),
  );
  const submit = () => {
    const link = parsePlayerLink(input.value);
    if (!link) {
      msg.textContent = t(getActiveLocale(), 'player.invalid');
      return;
    }
    msg.textContent = '';
    play(link.embedUrl, link.source);
    input.value = '';
  };
  root.querySelector('[data-player-go]')?.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });

  // Drag by the title bar, snap to the nearest corner on release.
  const bar = root.querySelector<HTMLElement>('[data-player-drag]')!;
  bar.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = root.getBoundingClientRect();
    const dx = e.clientX - rect.left;
    const dy = e.clientY - rect.top;
    bar.setPointerCapture(e.pointerId);
    root.dataset.dragging = '1';
    const move = (ev: PointerEvent) => {
      root.style.left = `${ev.clientX - dx}px`;
      root.style.top = `${ev.clientY - dy}px`;
      root.style.right = root.style.bottom = 'auto';
    };
    const up = (ev: PointerEvent) => {
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', up);
      bar.releasePointerCapture(ev.pointerId);
      const r = root.getBoundingClientRect();
      const right = r.left + r.width / 2 > innerWidth / 2;
      const bottom = r.top + r.height / 2 > innerHeight / 2;
      root.removeAttribute('style');
      delete root.dataset.dragging;
      setCorner(bottom ? (right ? 'br' : 'bl') : right ? 'tr' : 'tl');
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', up);
  });

  document.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-open-player]')) setOpen(true);
  });

  setCorner(state.corner);
  setSource(state.source);
  setOpen(false);
  if (state.embedUrl) play(state.embedUrl, state.source);

  // /music/ is the player's home: open it there, leave it as the user set it elsewhere.
  document.addEventListener('astro:page-load', () => {
    if (location.pathname.replace(/\/$/, '') === '/music') setOpen(true);
  });
  if (location.pathname.replace(/\/$/, '') === '/music') setOpen(true);
}
