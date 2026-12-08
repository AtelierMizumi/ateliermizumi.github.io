import { describe, expect, it } from 'vitest';
import { MENU } from '../src/data/menu';
import {
  BEZIER_MAP,
  CURVE_NAMES,
  evaluateCurve,
  framesToMs,
  type CurveName,
} from '../src/scripts/easing';

describe('PR-T1: Clean-Room Easing Registry (60fps -> ms)', () => {
  it('evaluates boundaries f(0) === 0 and f(1) === 1 cleanly for all monotonic curves', () => {
    const monoCurves: CurveName[] = [
      'linear',
      'curveUp1',
      'curveUp2',
      'curveUp3',
      'curveDown1',
      'curveDown2',
      'curveDown3',
      'easeOut',
      'easeInOut',
    ];
    for (const name of monoCurves) {
      expect(evaluateCurve(name, 0)).toBe(0);
      expect(evaluateCurve(name, 1)).toBe(1);
      let prev = -1;
      for (let step = 0; step <= 20; step++) {
        const val = evaluateCurve(name, step / 20);
        expect(val).toBeGreaterThanOrEqual(prev - 1e-9);
        prev = val;
      }
    }
  });

  it('satisfies sin180 boundary & peak (f(0)=0, f(0.5)=1, f(1)~0)', () => {
    expect(evaluateCurve('sin180', 0)).toBeCloseTo(0, 6);
    expect(evaluateCurve('sin180', 0.5)).toBeCloseTo(1, 6);
    expect(evaluateCurve('sin180', 1)).toBeCloseTo(0, 6);
    expect(CURVE_NAMES).toContain('curveUp2');
  });

  it('orders curveUp sharpness accurately: curveUp3(0.25) > curveUp2(0.25) > curveUp1(0.25) > linear(0.25)', () => {
    expect(evaluateCurve('curveUp3', 0.25)).toBeGreaterThan(evaluateCurve('curveUp2', 0.25));
    expect(evaluateCurve('curveUp2', 0.25)).toBeGreaterThan(evaluateCurve('curveUp1', 0.25));
    expect(evaluateCurve('curveUp1', 0.25)).toBeGreaterThan(evaluateCurve('linear', 0.25));
  });

  it('provides valid CSS cubic-bezier strings & 60fps frame conversion', () => {
    expect(BEZIER_MAP.curveUp2).toMatch(/^cubic-bezier\(/);
    expect(BEZIER_MAP.curveDown1).toMatch(/^cubic-bezier\(/);
    expect(framesToMs(4)).toBeCloseTo(66.67, 1);
    expect(framesToMs(8)).toBeCloseTo(133.33, 1);
    expect(framesToMs(10)).toBeCloseTo(166.67, 1);
    expect(framesToMs(12)).toBe(200);
  });
});

describe('PR-T1: Calibrated P3R 9-Slot S-Curve MENU Angles', () => {
  it('uses calibrated P3R-inspired counter-slanted S-curve range across all 9 items', () => {
    expect(MENU).toHaveLength(9);
    expect(MENU[0].rot).toBeLessThanOrEqual(-22);
    expect(MENU[MENU.length - 1].rot).toBeGreaterThanOrEqual(8);
    expect(MENU.map((m) => m.href)).toEqual([
      '/journal/',
      '/projects/',
      '/portfolio/',
      '/music/',
      '/lounge/',
      '/about/',
      '/archives/',
      '/contact/',
      '/config/',
    ]);
  });
});
