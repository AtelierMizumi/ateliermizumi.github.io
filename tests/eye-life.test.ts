import { describe, it, expect } from 'vitest';
import { createEyeLifeController } from '../src/scripts/hero/eye-life';

describe('EyeLife controller (clean-room blink + saccade state machine)', () => {
  it('holds full blink (~150ms) when countdown crosses 0 and recovers smoothly', () => {
    const ctrl = createEyeLifeController(() => 0.75); // r=7.5 (>5 -> standard interval)
    const init = ctrl.step(0.01, false);
    expect(init.blinkClose).toBe(0);

    // Advance past initial ~2.26s countdown into the -0.15..0 blink window
    let maxBlink = 0;
    for (let i = 0; i < 60; i++) {
      const s = ctrl.step(0.05, false);
      maxBlink = Math.max(maxBlink, s.blinkClose);
    }
    expect(maxBlink).toBeGreaterThan(0.95);
  });

  it('schedules a fast 0.3s double-blink when roll < 0.2 and continuousCount < 1', () => {
    // r = 0.1 * 10 = 1.0 (< 2.0) -> double blink with 0.3s wait, then >= 1 -> 10s wait
    const ctrl = createEyeLifeController(() => 0.1);

    const blinkStartTimes: number[] = [];
    let wasBlinking = false;
    let t = 0;
    for (let i = 0; i < 200; i++) {
      t += 0.02;
      const s = ctrl.step(0.02, false);
      const isBlinking = s.blinkClose > 0.5;
      if (isBlinking && !wasBlinking) blinkStartTimes.push(Number(t.toFixed(2)));
      wasBlinking = isBlinking;
    }
    expect(blinkStartTimes.length).toBeGreaterThanOrEqual(2);
    const gap = blinkStartTimes[1] - blinkStartTimes[0];
    expect(gap).toBeGreaterThanOrEqual(0.35);
    expect(gap).toBeLessThanOrEqual(0.60);
  });

  it('updates micro-saccade within [-0.025, 0.025] on Y/Z and resets when reducedMotion=true', () => {
    let toggle = 0;
    const ctrl = createEyeLifeController(() => ((toggle++ % 2) ? 0.9 : 0.1));
    for (let i = 0; i < 60; i++) ctrl.step(0.05, false);
    const active = ctrl.step(0.05, false);
    expect(active.saccade[0]).toBe(0);
    expect(Math.abs(active.saccade[1])).toBeLessThanOrEqual(0.025 + 1e-6);
    expect(Math.abs(active.saccade[2])).toBeLessThanOrEqual(0.025 + 1e-6);

    const reduced = ctrl.step(0.05, true);
    expect(reduced.blinkClose).toBe(0);
    expect(reduced.saccade).toEqual([0, 0, 0]);
  });
});
