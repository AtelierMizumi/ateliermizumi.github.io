/**
 * Clean-room live pose interpolation & physiological breathing / music groove controller.
 * Keeps character silhouettes alive (torso breathing, shoulder poise, idle head sway,
 * beat-driven head/hand groove) with zero per-frame cumulative rotation drift.
 */

export type Vec3Tuple = [number, number, number];
export type BonePoseMap = Record<string, Vec3Tuple>;

export interface PoseEvalOptions {
  reduce: boolean;
  musicActive: boolean;
  musicPlaying: boolean;
  bass: number;
  energy: number;
}

export interface PoseMotionController {
  setTarget(bones: Record<string, number[]>, rootEuler: number[], snap?: boolean): void;
  evaluate(tSec: number, dtSec: number, opts: PoseEvalOptions): { bones: BonePoseMap; root: Vec3Tuple };
}

const BLEND_DURATION_SEC = 0.42;
const ZERO_VEC: Vec3Tuple = [0, 0, 0];

function toVec3(v?: number[]): Vec3Tuple {
  return [Number(v?.[0] ?? 0) || 0, Number(v?.[1] ?? 0) || 0, Number(v?.[2] ?? 0) || 0];
}

function cloneMap(src: Record<string, number[]> | undefined): BonePoseMap {
  const out: BonePoseMap = {};
  if (!src) return out;
  for (const [k, v] of Object.entries(src)) {
    out[k] = toVec3(v);
  }
  return out;
}

function easeOutCubic(u: number): number {
  const t = Math.min(1, Math.max(0, u));
  return 1 - Math.pow(1 - t, 3);
}

export function createPoseMotionController(): PoseMotionController {
  let fromBones: BonePoseMap = {};
  let toBones: BonePoseMap = {};
  let fromRoot: Vec3Tuple = [0, 0, 0];
  let toRoot: Vec3Tuple = [0, 0, 0];
  let blendElapsed = BLEND_DURATION_SEC;
  let initialized = false;

  const sampleCurrentBase = (alpha: number): { bones: BonePoseMap; root: Vec3Tuple } => {
    const bones: BonePoseMap = {};
    const keys = new Set([...Object.keys(fromBones), ...Object.keys(toBones)]);
    for (const k of keys) {
      const a = fromBones[k] ?? ZERO_VEC;
      const b = toBones[k] ?? ZERO_VEC;
      bones[k] = [
        a[0] + (b[0] - a[0]) * alpha,
        a[1] + (b[1] - a[1]) * alpha,
        a[2] + (b[2] - a[2]) * alpha,
      ];
    }
    const root: Vec3Tuple = [
      fromRoot[0] + (toRoot[0] - fromRoot[0]) * alpha,
      fromRoot[1] + (toRoot[1] - fromRoot[1]) * alpha,
      fromRoot[2] + (toRoot[2] - fromRoot[2]) * alpha,
    ];
    return { bones, root };
  };

  return {
    setTarget(bones, rootEuler, snap = false) {
      const nextBones = cloneMap(bones);
      const nextRoot = toVec3(rootEuler);
      if (!initialized || snap) {
        fromBones = cloneMap(nextBones);
        toBones = nextBones;
        fromRoot = [...nextRoot];
        toRoot = nextRoot;
        blendElapsed = BLEND_DURATION_SEC;
        initialized = true;
        return;
      }
      const curAlpha = easeOutCubic(blendElapsed / BLEND_DURATION_SEC);
      const cur = sampleCurrentBase(curAlpha);
      fromBones = cur.bones;
      fromRoot = cur.root;
      toBones = nextBones;
      toRoot = nextRoot;
      blendElapsed = 0;
    },

    evaluate(tSec, dtSec, opts) {
      if (dtSec > 0 && blendElapsed < BLEND_DURATION_SEC) {
        blendElapsed = Math.min(BLEND_DURATION_SEC, blendElapsed + dtSec);
      }
      const alpha = easeOutCubic(blendElapsed / BLEND_DURATION_SEC);
      const { bones, root } = sampleCurrentBase(alpha);

      if (opts.reduce) {
        return { bones, root };
      }

      const addOffset = (name: string, dx: number, dy: number, dz: number) => {
        const base = bones[name] ?? ZERO_VEC;
        bones[name] = [base[0] + dx, base[1] + dy, base[2] + dz];
      };

      // Subtle physiological breathing & floating poise (~0.32 Hz torso cycle + gentle arm counterweight)
      const breath = Math.sin(tSec * 2.05);
      const sway = Math.cos(tSec * 1.15);
      addOffset('spine', breath * 0.018, sway * 0.012, sway * 0.008);
      addOffset('chest', breath * 0.022, -sway * 0.010, breath * 0.008);
      addOffset('head', -breath * 0.016 + Math.sin(tSec * 0.72) * 0.014, sway * 0.018, sway * 0.012);
      addOffset('leftUpperArm', breath * 0.014, 0, -breath * 0.022);
      addOffset('rightUpperArm', breath * 0.014, 0, breath * 0.022);

      // Rhythmic head/hand groove driven by music player bass + energy
      if (opts.musicActive && opts.musicPlaying) {
        const bAmp = Math.max(0, Math.min(1, opts.bass));
        const eAmp = Math.max(0, Math.min(1, opts.energy));
        const beatWave = Math.sin(tSec * 6.8);
        const halfWave = Math.cos(tSec * 3.4);
        addOffset('head', beatWave * (0.020 + bAmp * 0.042), halfWave * (0.014 + eAmp * 0.025), halfWave * (0.012 + bAmp * 0.020));
        addOffset('rightUpperArm', beatWave * (0.016 + bAmp * 0.030), 0, beatWave * 0.012);
        addOffset('rightLowerArm', beatWave * (0.018 + bAmp * 0.032), 0, 0);
      }

      return { bones, root };
    },
  };
}
