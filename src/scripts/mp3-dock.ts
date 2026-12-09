/**
 * Client-side controller for both Home MP3 Dock (`[data-mp3-dock]`) and `/music/` Studio (`[data-music-studio]`).
 * Dynamically imported only when `mp3-dock` mode is active or on `/music/` so initial visitor entry stays tiny.
 * Zero autoplay: playback only begins on explicit user action.
 */

import { getSharedMusicPlayer, type MusicPlayerState } from './music-player';
import { getSharedAudio } from './procedural-fx';
import { readAtelierConfig, writeAtelierConfig, isReducedMotion } from './layout-config';
import { t } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';

export interface MountMp3Options {
  activeInScene?: boolean;
}

export function mountMp3UI(root: HTMLElement, opts: MountMp3Options = {}): () => void {
  const existingCleanup = (root as any).__mp3Cleanup as (() => void) | undefined;
  existingCleanup?.();
  const player = getSharedMusicPlayer();
  const sfx = getSharedAudio();
  const initialCfg = readAtelierConfig();
  player.setVolume(initialCfg.musicVolume);

  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-mp3-toggle]');
  const prevBtn = root.querySelector<HTMLButtonElement>('[data-mp3-prev]');
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-mp3-next]');
  const volInput = root.querySelector<HTMLInputElement>('[data-mp3-volume]');
  const fileInput = root.querySelector<HTMLInputElement>('[data-mp3-file]');
  const pickBtn = root.querySelector<HTMLButtonElement>('[data-mp3-pick]');
  const dropZone = root.querySelector<HTMLElement>('[data-mp3-drop]');
  const titleEl = root.querySelector<HTMLElement>('[data-mp3-title]');
  const artistEl = root.querySelector<HTMLElement>('[data-mp3-artist]');
  const metaEl = root.querySelector<HTMLElement>('[data-mp3-meta]');
  const tracksEl = root.querySelector<HTMLElement>('[data-mp3-tracks]');
  const energyEl = root.querySelector<HTMLElement>('[data-mp3-energy]');
  const propToggleBtn = root.querySelector<HTMLButtonElement>('[data-mp3-prop-toggle]');
  const barsCanvas = root.querySelector<HTMLCanvasElement>('[data-mp3-bars]');

  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = isReducedMotion(initialCfg, mql.matches);
  let propEnabled = initialCfg.mp3PropVisible;
  let raf = 0;
  let lastTrackSignature = '';

  const playClickFx = () => {
    const cfg = readAtelierConfig();
    if (cfg.sfxEnabled && !sfx.muted) {
      sfx.play('mp3Click');
    }
  };

  const emitMusicEvent = (playing: boolean) => {
    const sample = player.sampleAudioEnergy();
    if (energyEl) {
      energyEl.textContent = playing ? sample.level.toFixed(2) : '0.00';
      energyEl.dataset.bass = playing ? sample.bass.toFixed(2) : '0.00';
    }
    window.dispatchEvent(
      new CustomEvent('atelier:music-state', {
        detail: {
          active: playing || !!opts.activeInScene,
          playing,
          energy: playing ? sample.level : 0,
          bass: playing ? sample.bass : 0,
          propVisible: propEnabled,
        },
      }),
    );
    return sample;
  };

  const drawBars = (playing: boolean, level: number, bass: number, mid: number) => {
    if (!barsCanvas) return;
    const ctx = barsCanvas.getContext('2d');
    if (!ctx) return;
    const w = barsCanvas.width;
    const h = barsCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const count = 40;
    const gap = 3;
    const barW = Math.max(2, Math.floor((w - gap * (count - 1)) / count));
    const nowSec = performance.now() / 1000;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#1237d6');
    grad.addColorStop(0.6, '#62E6FF');
    grad.addColorStop(1, '#FF7AD0');

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      let mag = 0.06;
      if (playing) {
        const band = frac < 0.35 ? bass : mid;
        const ripple = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(nowSec * 6.5 + i * 0.65);
        mag = Math.min(1, Math.max(0.1, level * 0.55 + band * 0.45 * ripple));
      }
      const bh = Math.max(3, Math.round(mag * (h - 4)));
      const x = i * (barW + gap);
      ctx.fillStyle = playing ? grad : 'rgba(143, 244, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 2, h - bh);
      ctx.lineTo(x + barW + 2, h - bh);
      ctx.lineTo(x + barW, h);
      ctx.lineTo(x, h);
      ctx.closePath();
      ctx.fill();
    }
  };

  const renderState = (st: MusicPlayerState) => {
    const lang = getActiveLocale();
    const track = st.currentTrack;
    if (titleEl) titleEl.textContent = track ? track.title : t(lang, 'mp3.noTrack');
    if (artistEl) artistEl.textContent = track ? track.artist : 'Atelier Audio';
    if (metaEl) metaEl.textContent = track ? track.license : '';
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(st.playing));
      const labelText = t(lang, st.playing ? 'mp3.pause' : 'mp3.play');
      const label = toggleBtn.querySelector('span');
      if (label) label.textContent = labelText;
      else toggleBtn.textContent = st.playing ? `❚❚ ${labelText}` : `▶ ${labelText}`;
    }
    if (volInput && document.activeElement !== volInput) {
      volInput.value = String(Math.round(st.volume * 100));
    }
    if (propToggleBtn) {
      propToggleBtn.setAttribute('aria-pressed', String(propEnabled));
      propToggleBtn.textContent = t(lang, propEnabled ? 'mp3.propOn' : 'mp3.propOff');
    }

    if (tracksEl) {
      const sig = `${st.currentIndex}:${st.playing}:${st.tracks.map((t) => t.id).join(',')}`;
      if (sig !== lastTrackSignature) {
        lastTrackSignature = sig;
        tracksEl.innerHTML = '';
        st.tracks.forEach((t, idx) => {
          const li = document.createElement('li');
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mp3-track-btn';
          btn.setAttribute('aria-current', idx === st.currentIndex ? 'true' : 'false');
          const name = document.createElement('strong');
          name.textContent = t.title;
          const sub = document.createElement('small');
          sub.textContent = `${t.artist} · ${t.kind === 'local' ? 'Local MP3' : t.license}`;
          btn.append(name, sub);
          btn.addEventListener('click', () => {
            playClickFx();
            void player.selectTrack(idx);
          });
          li.appendChild(btn);
          tracksEl.appendChild(li);
        });
      }
    }

    const s = emitMusicEvent(st.playing);
    drawBars(st.playing, s.level, s.bass, s.mid);

    if (st.playing && !raf && !reduce) {
      raf = requestAnimationFrame(tick);
    } else if ((!st.playing || reduce) && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  let lastEmitMs = 0;
  const tick = (now: number) => {
    const st = player.getState();
    if (!st.playing || reduce) {
      raf = 0;
      return;
    }
    if (now - lastEmitMs >= 50) {
      lastEmitMs = now;
      const s = emitMusicEvent(true);
      drawBars(true, s.level, s.bass, s.mid);
    }
    raf = requestAnimationFrame(tick);
  };

  const onToggle = () => {
    playClickFx();
    void player.toggle();
  };
  const onPrev = () => {
    playClickFx();
    void player.prev();
  };
  const onNext = () => {
    playClickFx();
    void player.next();
  };
  const onVol = () => {
    if (!volInput) return;
    const v = Math.min(1, Math.max(0, Number(volInput.value) / 100));
    player.setVolume(v);
    writeAtelierConfig({ musicVolume: v });
  };
  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    playClickFx();
    const added = player.addLocalFiles(files);
    if (added > 0) {
      const idx = player.getState().tracks.length - added;
      void player.selectTrack(Math.max(0, idx));
    }
  };
  const onFileChange = () => onFiles(fileInput?.files ?? null);
  const onPickClick = () => {
    playClickFx();
    fileInput?.click();
  };
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    dropZone?.setAttribute('data-dragover', '1');
  };
  const onDragLeave = () => {
    dropZone?.removeAttribute('data-dragover');
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    dropZone?.removeAttribute('data-dragover');
    onFiles(e.dataTransfer?.files ?? null);
  };
  const onPropToggle = () => {
    playClickFx();
    propEnabled = !propEnabled;
    writeAtelierConfig({ mp3PropVisible: propEnabled });
    renderState(player.getState());
  };
  const onConfigChange = (e: Event) => {
    const cfg = (e as CustomEvent).detail ?? readAtelierConfig();
    propEnabled = cfg.mp3PropVisible;
    reduce = isReducedMotion(cfg, mql.matches);
    player.setVolume(cfg.musicVolume);
    renderState(player.getState());
  };
  const onReduceChange = () => {
    reduce = isReducedMotion(undefined, mql.matches);
    renderState(player.getState());
  };

  toggleBtn?.addEventListener('click', onToggle);
  prevBtn?.addEventListener('click', onPrev);
  nextBtn?.addEventListener('click', onNext);
  volInput?.addEventListener('input', onVol);
  fileInput?.addEventListener('change', onFileChange);
  pickBtn?.addEventListener('click', onPickClick);
  dropZone?.addEventListener('dragover', onDragOver);
  dropZone?.addEventListener('dragleave', onDragLeave);
  dropZone?.addEventListener('drop', onDrop);
  propToggleBtn?.addEventListener('click', onPropToggle);
  const onLangChange = () => renderState(player.getState());
  addEventListener('atelier:config-change', onConfigChange);
  addEventListener('atelier:lang-change', onLangChange);
  mql.addEventListener?.('change', onReduceChange);

  const unsub = player.subscribe(renderState);
  renderState(player.getState());
  root.dataset.mp3Bound = '1';

  const teardown = () => {
    cancelAnimationFrame(raf);
    unsub();
    toggleBtn?.removeEventListener('click', onToggle);
    prevBtn?.removeEventListener('click', onPrev);
    nextBtn?.removeEventListener('click', onNext);
    volInput?.removeEventListener('input', onVol);
    fileInput?.removeEventListener('change', onFileChange);
    pickBtn?.removeEventListener('click', onPickClick);
    dropZone?.removeEventListener('dragover', onDragOver);
    dropZone?.removeEventListener('dragleave', onDragLeave);
    dropZone?.removeEventListener('drop', onDrop);
    propToggleBtn?.removeEventListener('click', onPropToggle);
    removeEventListener('atelier:config-change', onConfigChange);
    removeEventListener('atelier:lang-change', onLangChange);
    mql.removeEventListener?.('change', onReduceChange);
    delete root.dataset.mp3Bound;
    if ((root as any).__mp3Cleanup === teardown) delete (root as any).__mp3Cleanup;
    window.dispatchEvent(
      new CustomEvent('atelier:music-state', {
        detail: {
          active: false,
          playing: player.getState().playing,
          energy: 0,
          bass: 0,
          propVisible: false,
        },
      }),
    );
  };
  (root as any).__mp3Cleanup = teardown;
  return teardown;
}
