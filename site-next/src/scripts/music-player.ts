/**
 * Clean-room interactive Music Player & Web Audio Analyser engine.
 * Supports: (1) built-in Midnight Ambient procedural synth demo,
 *           (2) tracks listed in src/data/tracks.ts,
 *           (3) local .mp3/.ogg/.wav/.flac user files (100% client-side ObjectURLs).
 * Zero autoplay: playback only starts on explicit user action.
 */

import { tracks as catalogTracks } from '../data/tracks';

export interface PlayerTrack {
  id: string;
  title: string;
  artist: string;
  license: string;
  kind: 'procedural' | 'catalog' | 'local';
  src?: string;
}

export interface AudioEnergySample {
  level: number;
  bass: number;
  mid: number;
  playing: boolean;
}

export interface MusicPlayerState {
  playing: boolean;
  currentIndex: number;
  currentTrack: PlayerTrack | null;
  tracks: PlayerTrack[];
  volume: number;
  currentTimeSec: number;
  durationSec: number;
}

export interface MusicPlayerController {
  getState(): MusicPlayerState;
  subscribe(fn: (st: MusicPlayerState) => void): () => void;
  play(): Promise<void>;
  pause(): void;
  toggle(): Promise<boolean>;
  next(): Promise<void>;
  prev(): Promise<void>;
  selectTrack(index: number): Promise<void>;
  setVolume(v: number): void;
  addLocalFiles(files: FileList | File[], createUrl?: (f: File) => string): number;
  sampleAudioEnergy(timeSec?: number): AudioEnergySample;
  dispose(): void;
}

const DEMO_TRACK: PlayerTrack = {
  id: 'demo-midnight-aqua',
  title: 'Midnight Aqua (Synth Demo)',
  artist: 'Atelier Mizumi · WebAudio',
  license: 'Original Procedural CC0',
  kind: 'procedural',
};

const CHORD_PROGRESSION = [
  [261.63, 311.13, 392.00, 493.88], // Cm9 flavor
  [233.08, 293.66, 349.23, 440.00], // BbMaj7
  [207.65, 261.63, 311.13, 392.00], // AbMaj7
  [196.00, 246.94, 293.66, 349.23], // G7sus4
];

function stripExt(name: string): string {
  return name.replace(/\.(mp3|ogg|wav|m4a|flac|aac)$/i, '');
}

export function createMusicPlayer(): MusicPlayerController {
  const list: PlayerTrack[] = [
    DEMO_TRACK,
    ...catalogTracks.map((t, i) => ({
      id: `catalog-${i}`,
      title: t.title,
      artist: t.artist,
      license: t.license,
      kind: 'catalog' as const,
      src: t.src,
    })),
  ];

  let currentIndex = 0;
  let playing = false;
  let volume = 0.65;
  let elapsedSimSec = 0;
  let playStartMs = 0;

  let ac: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let freqBins: Uint8Array<ArrayBuffer> | null = null;
  let synthTimer: ReturnType<typeof setInterval> | null = null;
  let stepIdx = 0;

  let htmlAudio: HTMLAudioElement | null = null;
  let mediaSrcConnected = false;
  const objectUrls: string[] = [];
  const listeners = new Set<(st: MusicPlayerState) => void>();

  const currentTrack = () => list[currentIndex] ?? null;

  const getTiming = () => {
    const tr = currentTrack();
    if (tr && tr.kind !== 'procedural' && htmlAudio) {
      const dur = Number.isFinite(htmlAudio.duration) ? htmlAudio.duration : 0;
      return { currentTimeSec: htmlAudio.currentTime || 0, durationSec: dur };
    }
    const sim = playing ? elapsedSimSec + (Date.now() - playStartMs) / 1000 : elapsedSimSec;
    return { currentTimeSec: sim % 64, durationSec: 64 };
  };

  const getState = (): MusicPlayerState => {
    const tm = getTiming();
    return {
      playing,
      currentIndex,
      currentTrack: currentTrack(),
      tracks: [...list],
      volume,
      currentTimeSec: tm.currentTimeSec,
      durationSec: tm.durationSec,
    };
  };

  const emit = () => {
    const st = getState();
    for (const fn of listeners) fn(st);
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('atelier:music-state', { detail: st }));
    }
  };

  const ensureAudioGraph = () => {
    if (typeof window === 'undefined') return;
    try {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      if (!ac) {
        ac = new AC();
        masterGain = ac!.createGain();
        masterGain.gain.value = volume;
        analyser = ac!.createAnalyser();
        analyser.fftSize = 128;
        freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        masterGain.connect(analyser);
        analyser.connect(ac!.destination);
      }
      if (ac && ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
    } catch {
      ac = null;
      masterGain = null;
      analyser = null;
    }
  };

  const stopProceduralLoop = () => {
    if (synthTimer !== null) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
  };

  const triggerChordStep = () => {
    if (!ac || !masterGain || !playing) return;
    const chord = CHORD_PROGRESSION[stepIdx % CHORD_PROGRESSION.length];
    stepIdx += 1;
    const now = ac.currentTime;
    for (let i = 0; i < chord.length; i++) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(chord[i], now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.032 / chord.length, now + 0.08 + i * 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 1.6);
    }
  };

  const stopHtmlAudio = () => {
    if (htmlAudio) {
      htmlAudio.pause();
    }
  };

  const play = async () => {
    const tr = currentTrack();
    if (!tr) return;
    stopProceduralLoop();
    stopHtmlAudio();
    playing = true;
    playStartMs = Date.now();
    ensureAudioGraph();

    if (tr.kind === 'procedural') {
      if (ac && masterGain) {
        triggerChordStep();
        synthTimer = setInterval(triggerChordStep, 1400);
      }
    } else if (tr.src && typeof Audio !== 'undefined') {
      if (!htmlAudio) {
        htmlAudio = new Audio();
        htmlAudio.crossOrigin = 'anonymous';
        htmlAudio.addEventListener('ended', () => { void next(); });
      }
      if (htmlAudio.src !== tr.src) htmlAudio.src = tr.src;
      htmlAudio.volume = volume;
      if (ac && masterGain && !mediaSrcConnected && typeof ac.createMediaElementSource === 'function') {
        try {
          const mediaNode = ac.createMediaElementSource(htmlAudio);
          mediaNode.connect(masterGain);
          mediaSrcConnected = true;
        } catch {
          /* CORS or already connected fallback */
        }
      }
      await htmlAudio.play().catch(() => {});
    }
    emit();
  };

  const pause = () => {
    if (playing) {
      elapsedSimSec += (Date.now() - playStartMs) / 1000;
    }
    playing = false;
    stopProceduralLoop();
    stopHtmlAudio();
    emit();
  };

  const next = async () => {
    currentIndex = (currentIndex + 1) % list.length;
    elapsedSimSec = 0;
    if (playing) await play();
    else emit();
  };

  const prev = async () => {
    currentIndex = (currentIndex - 1 + list.length) % list.length;
    elapsedSimSec = 0;
    if (playing) await play();
    else emit();
  };

  const selectTrack = async (index: number) => {
    if (index < 0 || index >= list.length) return;
    currentIndex = index;
    elapsedSimSec = 0;
    await play();
  };

  const addLocalFiles = (files: FileList | File[], createUrl?: (f: File) => string): number => {
    const arr = Array.from(files ?? []);
    const makeUrl = createUrl ?? ((f: File) => URL.createObjectURL(f));
    let added = 0;
    for (const f of arr) {
      if (!f || !f.name) continue;
      const url = makeUrl(f);
      objectUrls.push(url);
      list.push({
        id: `local-${Date.now()}-${list.length}`,
        title: stripExt(f.name),
        artist: 'Local Audio File',
        license: 'Local User Track',
        kind: 'local',
        src: url,
      });
      added += 1;
    }
    if (added > 0) emit();
    return added;
  };

  const sampleAudioEnergy = (timeSec?: number): AudioEnergySample => {
    if (!playing) return { level: 0, bass: 0, mid: 0, playing: false };
    if (analyser && freqBins) {
      analyser.getByteFrequencyData(freqBins);
      let bSum = 0;
      let mSum = 0;
      for (let i = 0; i < 6 && i < freqBins.length; i++) bSum += freqBins[i];
      for (let i = 6; i < 24 && i < freqBins.length; i++) mSum += freqBins[i];
      const bass = bSum / (6 * 255);
      const mid = mSum / (18 * 255);
      const level = Math.min(1, bass * 0.6 + mid * 0.4);
      if (level > 0.01) return { level, bass, mid, playing: true };
    }
    // Deterministic beat pulse for procedural synth or headless tests without audio hardware
    const t = timeSec ?? ((Date.now() - playStartMs) / 1000);
    const beat = 0.5 + 0.5 * Math.sin(t * Math.PI * 2.2);
    const bass = 0.25 + 0.55 * Math.pow(beat, 2);
    const mid = 0.2 + 0.4 * (0.5 + 0.5 * Math.cos(t * Math.PI * 1.1));
    return {
      level: Math.min(1, (bass + mid) * 0.5 * volume + 0.15),
      bass: Math.min(1, bass),
      mid: Math.min(1, mid),
      playing: true,
    };
  };

  return {
    getState,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    play,
    pause,
    async toggle() {
      if (playing) { pause(); return false; }
      await play();
      return true;
    },
    next,
    prev,
    selectTrack,
    setVolume(v: number) {
      volume = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : volume;
      if (masterGain) masterGain.gain.value = volume;
      if (htmlAudio) htmlAudio.volume = volume;
      emit();
    },
    addLocalFiles,
    sampleAudioEnergy,
    dispose() {
      pause();
      for (const u of objectUrls) {
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          try { URL.revokeObjectURL(u); } catch { /* ignore */ }
        }
      }
      if (ac) {
        ac.close().catch(() => {});
        ac = null;
      }
      listeners.clear();
    },
  };
}

let sharedPlayer: MusicPlayerController | null = null;
export function getSharedMusicPlayer(): MusicPlayerController {
  if (!sharedPlayer) sharedPlayer = createMusicPlayer();
  return sharedPlayer;
}
