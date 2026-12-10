/**
 * Clean-room procedural confetti polygon generator & multi-layer Web Audio SFX.
 * Zero external image/audio files.
 */

export interface ConfettiPolygonSpec {
  xFrac: number;
  yFrac: number;
  vxFrac: number;
  vyFrac: number;
  rot: number;
  vRot: number;
  sizePx: number;
  color: string;
  alpha: number;
  blend: 'lighter';
  vertices: [number, number][];
}

const PALETTE = ['#16CFFB', '#7DF6FF', '#FF7AD0', '#F7FBFF'] as const;

function makeRng(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateConfettiPolygons(seed = 777, count = 28): ConfettiPolygonSpec[] {
  const rng = makeRng(seed);
  const out: ConfettiPolygonSpec[] = [];
  for (let i = 0; i < count; i++) {
    const sides = i % 3 === 0 ? 3 : 4;
    const s = 4 + (i % 5) * 2.2;
    const vertices: [number, number][] = sides === 3
      ? [[0, -s], [s * 0.85, s * 0.7], [-s * 0.65, s * 0.5]]
      : [[-s * 0.7, -s * 0.45], [s * 0.9, -s * 0.25], [s * 0.55, s * 0.6], [-s * 0.85, s * 0.35]];
    out.push({
      xFrac: rng(),
      yFrac: rng(),
      vxFrac: (rng() - 0.35) * 0.00032,
      vyFrac: -(0.00028 + rng() * 0.00062),
      rot: rng() * Math.PI * 2,
      vRot: (rng() - 0.5) * 0.025,
      sizePx: s,
      color: PALETTE[i % PALETTE.length],
      alpha: 0.46 + (i % 3) * 0.06,
      blend: 'lighter',
      vertices,
    });
  }
  return out;
}

export type AudioCue = 'select' | 'cursor' | 'confirm' | 'back' | 'wipe' | 'mp3Click' | 'layoutSwitch';

export interface ProceduralAudioController {
  readonly muted: boolean;
  readonly volume: number;
  setMuted(m: boolean): boolean;
  setVolume(v: number): number;
  toggle(): boolean;
  play(cue: AudioCue): void;
  dispose(): void;
}

function playTone(
  ac: AudioContext,
  now: number,
  type: OscillatorType,
  f0: number,
  f1: number,
  durS: number,
  peak: number,
  delayS = 0,
  lowpassHz = 0,
) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  const t0 = now + delayS;
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + durS * 0.65);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.min(0.012, durS * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durS);

  if (lowpassHz > 0 && typeof ac.createBiquadFilter === 'function') {
    const flt = ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(lowpassHz, t0);
    osc.connect(flt);
    flt.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + durS + 0.01);
}

function playWaterNoiseSweep(ac: AudioContext, now: number, durS: number, peak: number) {
  if (typeof ac.createBuffer !== 'function' || typeof ac.createBiquadFilter !== 'function') return;
  const len = Math.max(128, Math.floor(ac.sampleRate * durS));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const ch = buf.getChannelData(0);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    prev = prev * 0.65 + (Math.random() * 2 - 1) * 0.35;
    ch[i] = prev;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bpf = ac.createBiquadFilter();
  bpf.type = 'bandpass';
  bpf.Q.setValueAtTime(2.4, now);
  bpf.frequency.setValueAtTime(380, now);
  bpf.frequency.exponentialRampToValueAtTime(1420, now + durS * 0.7);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), now + durS * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durS);

  src.connect(bpf);
  bpf.connect(gain);
  gain.connect(ac.destination);
  src.start(now);
  src.stop(now + durS + 0.01);
}

export function createProceduralAudio(): ProceduralAudioController {
  let muted = true;
  let volume = 0.7;
  let ctx: AudioContext | null = null;

  const ensureCtx = (): AudioContext | null => {
    if (muted || typeof window === 'undefined') return null;
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  return {
    get muted() { return muted; },
    get volume() { return volume; },
    setMuted(m: boolean) {
      muted = Boolean(m);
      return muted;
    },
    setVolume(v: number) {
      volume = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : volume;
      return volume;
    },
    toggle() {
      muted = !muted;
      if (!muted) ensureCtx();
      return muted;
    },
    play(cue: AudioCue) {
      if (muted || volume <= 0) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const v = volume;

      if (cue === 'select') {
        playTone(ac, now, 'triangle', 587.33, 880.0, 0.14, 0.045 * v);
        playTone(ac, now, 'sine', 1760.0, 2349.32, 0.11, 0.018 * v, 0.008);
      } else if (cue === 'cursor') {
        // Short, dry tick for moving the cursor between submenu rows (the game's Sys_Cursor is a brief blip).
        playTone(ac, now, 'triangle', 1174.66, 1318.51, 0.06, 0.04 * v);
        playTone(ac, now, 'sine', 2349.32, 2637.02, 0.04, 0.012 * v, 0.004);
      } else if (cue === 'confirm') {
        playTone(ac, now, 'sine', 659.25, 987.77, 0.24, 0.055 * v);
        playTone(ac, now, 'triangle', 1318.51, 1975.53, 0.22, 0.024 * v, 0.028);
      } else if (cue === 'back') {
        playTone(ac, now, 'triangle', 493.88, 293.66, 0.13, 0.045 * v);
        playTone(ac, now, 'sine', 246.94, 164.81, 0.14, 0.025 * v, 0, 900);
      } else if (cue === 'wipe') {
        playWaterNoiseSweep(ac, now, 0.30, 0.04 * v);
        playTone(ac, now, 'sine', 329.63, 659.25, 0.28, 0.028 * v, 0.02);
      } else if (cue === 'mp3Click') {
        playTone(ac, now, 'square', 920.0, 440.0, 0.055, 0.028 * v, 0, 1800);
        playTone(ac, now, 'sine', 1480.0, 1480.0, 0.07, 0.018 * v);
      } else {
        playTone(ac, now, 'triangle', 523.25, 783.99, 0.19, 0.04 * v);
        playTone(ac, now, 'sine', 1046.5, 1567.98, 0.20, 0.022 * v, 0.02);
      }
    },
    dispose() {
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

let sharedAudio: ProceduralAudioController | null = null;
export function getSharedAudio(): ProceduralAudioController {
  if (!sharedAudio) sharedAudio = createProceduralAudio();
  return sharedAudio;
}
