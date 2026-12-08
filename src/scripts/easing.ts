/**
 * Clean-room analytic easing curves calibrated from 60fps UI motion cadence.
 * Pure math module (zero DOM dependencies).
 */
export type CurveName =
  | 'linear'
  | 'curveUp1'
  | 'curveUp2'
  | 'curveUp3'
  | 'curveDown1'
  | 'curveDown2'
  | 'curveDown3'
  | 'easeOut'
  | 'easeInOut'
  | 'sin180';

export const CURVE_NAMES: readonly CurveName[] = [
  'linear',
  'curveUp1',
  'curveUp2',
  'curveUp3',
  'curveDown1',
  'curveDown2',
  'curveDown3',
  'easeOut',
  'easeInOut',
  'sin180',
] as const;

export const BEZIER_MAP: Record<Exclude<CurveName, 'sin180'>, string> = {
  linear: 'linear',
  curveUp1: 'cubic-bezier(0.33, 0.67, 0.67, 1)',
  curveUp2: 'cubic-bezier(0.22, 0.85, 0.36, 1)',
  curveUp3: 'cubic-bezier(0.16, 1, 0.3, 1)',
  curveDown1: 'cubic-bezier(0.33, 0, 0.67, 0.33)',
  curveDown2: 'cubic-bezier(0.64, 0, 0.78, 0.15)',
  curveDown3: 'cubic-bezier(0.7, 0, 0.84, 0)',
  easeOut: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  easeInOut: 'cubic-bezier(0.42, 0, 0.58, 1)',
};

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function framesToMs(frames: number, fps = 60): number {
  return (frames / fps) * 1000;
}

export function evaluateCurve(name: CurveName, tRaw: number): number {
  const t = clamp01(tRaw);
  switch (name) {
    case 'linear':
      return t;
    case 'curveUp1':
      return 1 - (1 - t) * (1 - t);
    case 'curveUp2':
      return 1 - Math.pow(1 - t, 3);
    case 'curveUp3':
      return 1 - Math.pow(1 - t, 4);
    case 'curveDown1':
      return t * t;
    case 'curveDown2':
      return t * t * t;
    case 'curveDown3':
      return t * t * t * t;
    case 'easeOut':
      return 1 - Math.pow(1 - t, 2.5);
    case 'easeInOut':
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case 'sin180':
      return Math.sin(t * Math.PI);
  }
}
