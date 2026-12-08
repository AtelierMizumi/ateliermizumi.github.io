import { describe, it, expect } from 'vitest';
import {
  computeRippleRingAlpha,
  createRippleSystem,
} from '../src/scripts/ripples';

describe('Radial ripple system (smooth dual-edge ring)', () => {
  it('peaks cleanly around normalized radius in [size-width, size] and decays to 0 outside blur', () => {
    // size=0.6, width=0.04, blur=0.015, maxAlpha=0.35
    const insidePeak = computeRippleRingAlpha(0.58, 0.60, 0.04, 0.015, 0.35);
    const outsideZero = computeRippleRingAlpha(0.65, 0.60, 0.04, 0.015, 0.35);
    const centerZero = computeRippleRingAlpha(0.10, 0.60, 0.04, 0.015, 0.35);
    expect(insidePeak).toBeGreaterThan(0.25);
    expect(insidePeak).toBeLessThanOrEqual(0.35);
    expect(outsideZero).toBe(0);
    expect(centerZero).toBe(0);
  });

  it('spawns, expands ripples over time, removes expired rings, and suppresses under reducedMotion', () => {
    const sys = createRippleSystem(4);
    sys.spawn(0.5, 0.5, { maxRadiusPx: 200, color: '#62E6FF' });
    expect(sys.activeCount()).toBe(1);

    const snap = sys.step(0.15, false);
    expect(snap.length).toBe(1);
    expect(snap[0].progress).toBeGreaterThan(0.1);
    expect(snap[0].alpha).toBeGreaterThan(0);

    sys.step(1.2, false);
    expect(sys.activeCount()).toBe(0);

    sys.spawn(0.5, 0.5);
    expect(sys.step(0.05, true)).toEqual([]);
    expect(sys.activeCount()).toBe(0);
  });
});
