import { describe, it, expect } from 'vitest';
import { handAngles, phases, TIMING } from '../src/scripts/loading';
describe('loading clock math', () => {
  it('hands show the real time', () => {
    const a = handAngles(new Date(2026, 10, 20, 3, 30, 15, 0));
    expect(a.second).toBeCloseTo(90, 5); expect(a.minute).toBeCloseTo(30.25 * 6, 5); expect(a.hour).toBeCloseTo((3 + 30.25 / 60) * 30, 5);
    expect(handAngles(new Date(2026, 10, 20, 15, 0, 0)).hour).toBeCloseTo(90, 5);   // 15:00 is 3 o'clock
  });
  it('3.5 s on home, 1 s elsewhere; the wipe is the last third', () => {
    expect(TIMING.home).toBe(3500); expect(TIMING.other).toBe(1000);
    const p = phases(3500); expect(p.sweep).toBeLessThan(p.hold); expect(p.hold).toBeLessThan(p.wipe); expect(p.wipe).toBe(3500);
  });
});
