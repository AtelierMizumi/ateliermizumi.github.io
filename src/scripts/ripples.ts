/**
 * Clean-room radial UI water ripple system (dual-threshold smooth ring).
 */

export interface RippleSpawnOptions {
  maxRadiusPx?: number;
  durationSec?: number;
  widthFrac?: number;
  blurFrac?: number;
  alpha?: number;
  color?: string;
}

export interface RippleSnapshot {
  xFrac: number;
  yFrac: number;
  progress: number;
  radiusPx: number;
  ringWidthPx: number;
  blurPx: number;
  alpha: number;
  color: string;
}

interface RippleEntry {
  xFrac: number;
  yFrac: number;
  age: number;
  durationSec: number;
  maxRadiusPx: number;
  widthFrac: number;
  blurFrac: number;
  baseAlpha: number;
  color: string;
}

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export function computeRippleRingAlpha(
  distNorm: number,
  size: number,
  width = 0.04,
  blur = 0.015,
  maxAlpha = 0.35,
): number {
  const outer = 1 - smoothstep(size - blur, size + blur, distNorm);
  const inner = smoothstep(size - width - blur, size - width + blur, distNorm);
  return Math.max(0, Math.min(1, outer * inner)) * maxAlpha;
}

export function createRippleSystem(maxRipples = 6) {
  const pool: RippleEntry[] = [];

  return {
    activeCount: () => pool.length,
    clear: () => { pool.length = 0; },
    spawn(xFrac: number, yFrac: number, opts: RippleSpawnOptions = {}) {
      if (pool.length >= maxRipples) pool.shift();
      pool.push({
        xFrac: Math.max(0, Math.min(1, xFrac)),
        yFrac: Math.max(0, Math.min(1, yFrac)),
        age: 0,
        durationSec: opts.durationSec ?? 0.72,
        maxRadiusPx: opts.maxRadiusPx ?? 180,
        widthFrac: opts.widthFrac ?? 0.04,
        blurFrac: opts.blurFrac ?? 0.015,
        baseAlpha: opts.alpha ?? 0.35,
        color: opts.color ?? '#7DF6FF',
      });
    },
    step(dt: number, reducedMotion: boolean): RippleSnapshot[] {
      if (reducedMotion) {
        pool.length = 0;
        return [];
      }
      const out: RippleSnapshot[] = [];
      for (let i = pool.length - 1; i >= 0; i--) {
        const r = pool[i];
        r.age += Math.max(0, dt);
        const progress = r.age / r.durationSec;
        if (progress >= 1) {
          pool.splice(i, 1);
          continue;
        }
        const eased = 1 - (1 - progress) * (1 - progress);
        const fade = Math.max(0, 1 - progress * progress);
        out.push({
          xFrac: r.xFrac,
          yFrac: r.yFrac,
          progress: eased,
          radiusPx: Math.max(4, eased * r.maxRadiusPx),
          ringWidthPx: Math.max(2, r.widthFrac * r.maxRadiusPx * (1.2 - 0.5 * eased)),
          blurPx: Math.max(1, r.blurFrac * r.maxRadiusPx),
          alpha: r.baseAlpha * fade,
          color: r.color,
        });
      }
      return out;
    },
  };
}
