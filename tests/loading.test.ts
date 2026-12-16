import { describe, it, expect } from 'vitest';
import { handAngles, phases, TIMING, msUntilNextTick, tickAngle, wipeDelay, MAKOTO_WAIT_CAP } from '../src/scripts/loading';
describe('loading clock math', () => {
  it('hands show the real time', () => {
    const a = handAngles(new Date(2026, 10, 20, 3, 30, 15, 0));
    expect(a.second).toBeCloseTo(90, 5); expect(a.minute).toBeCloseTo(30.25 * 6, 5); expect(a.hour).toBeCloseTo((3 + 30.25 / 60) * 30, 5);
    expect(handAngles(new Date(2026, 10, 20, 15, 0, 0)).hour).toBeCloseTo(90, 5);   // 15:00 is 3 o'clock
  });
  it('sweeps fast (<= 500ms) then ticks during hold before the opening wipe', () => {
    expect(TIMING.home).toBe(6000); expect(TIMING.other).toBe(3000);
    const p = phases(6000);
    expect(p.sweep).toBeLessThanOrEqual(500);
    expect(p.sweep).toBeLessThan(p.hold);
    expect(p.hold).toBeLessThan(p.wipe);
    expect(p.wipe).toBe(6000);
  });
  it('the second hand steps on each wall-clock second boundary', () => {
    expect(msUntilNextTick(1000)).toBe(1000);
    expect(msUntilNextTick(1250)).toBe(750);
    expect(msUntilNextTick(1999)).toBe(1);
  });
  it('the second hand only ever grows, so it never spins backwards across 360', () => {
    expect(tickAngle(224.4, 1)).toBeCloseTo(230.4, 5);
    expect(tickAngle(354, 1)).toBe(360);
    expect(tickAngle(360, 1)).toBe(366);
  });
  it('the opening wipe waits for the minimum hold, and for Makoto only up to the cap', () => {
    expect(MAKOTO_WAIT_CAP).toBe(12000);
    expect(wipeDelay(1000, 4200, true, MAKOTO_WAIT_CAP)).toBe(3200);   // Makoto ready early: finish the hold first
    expect(wipeDelay(5000, 4200, true, MAKOTO_WAIT_CAP)).toBe(0);      // Makoto ready late: go at once
    expect(wipeDelay(5000, 4200, false, MAKOTO_WAIT_CAP)).toBe(7000);  // not ready: keep the clock running
    expect(wipeDelay(13000, 4200, false, MAKOTO_WAIT_CAP)).toBe(0);    // cap reached: never hang on a dead stage
  });
});
