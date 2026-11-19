import { describe, it, expect } from 'vitest';
import { gradientMap, warpUv, steppedTime, causticMask1, causticMask2, causticEdge, stackColor, STEPS } from '../src/scripts/waterstack';

const hex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

describe('water stack math (P3R menu pipeline)', () => {
  it('gradientMap: luma goes through 5 constant steps at .31 / .48 / .77 / .81', () => {
    expect(hex(gradientMap(0))).toBe('#060A2B'); expect(hex(gradientMap(.309))).toBe('#060A2B');
    expect(hex(gradientMap(.31))).toBe('#0C124C'); expect(hex(gradientMap(.48))).toBe('#1B38F0');
    expect(hex(gradientMap(.77))).toBe('#3351FF'); expect(hex(gradientMap(.81))).toBe('#FCFEFE');
  });
  it('warpUv never samples outside the frame', () => {
    for (let t = 0; t < 20; t += .37) for (let u = 0; u <= 1; u += .05) for (const v of [0, .5, 1]) {
      const [x, y] = warpUv([u, v], t); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1);
    }
  });
  it('steppedTime updates six times per second', () => {
    expect(steppedTime(1.0)).toBeCloseTo(1, 6); expect(steppedTime(1.10)).toBeCloseTo(1, 6); expect(steppedTime(1.16)).toBeCloseTo(1, 6);
    expect(steppedTime(1.1667)).toBeCloseTo(7 / 6, 6); expect(steppedTime(1.34)).toBeCloseTo(8 / 6, 6);
  });
  it('caustic 1 mask is solid above the surface edge and gone well below it', () => {
    for (const u of [0, .25, .5, .75, 1]) { const e = causticEdge(u); expect(causticMask1(u, e + .01)).toBe(1); expect(causticMask1(u, e - .13)).toBe(0); expect(causticMask1(u, .1)).toBe(0); }
  });
  it('caustic 2 (the glint) lives near the top right only', () => {
    expect(causticMask2(.775, .778)).toBeGreaterThan(.9); expect(causticMask2(.1, .1)).toBe(0); expect(causticMask2(.5, .5)).toBe(0);
  });
  it('stackColor reproduces the measured game column for a dark background step (colour-space drift guard)', () => {
    // game column at x = 70 %: 50 % #0D4EB8, 80 % #0629AE, bottom between #000854 and #0013AA
    const near = (h: string, want: string, tol: number) => { for (let i = 1; i < 7; i += 2) expect(Math.abs(parseInt(h.slice(i, i + 2), 16) - parseInt(want.slice(i, i + 2), 16))).toBeLessThanOrEqual(tol); };
    near(stackColor('s0', .5), '#0D4EB8', 12); near(stackColor('s0', .2), '#0629AE', 24);
    const b = stackColor('s0', .02); expect(parseInt(b.slice(5, 7), 16)).toBeGreaterThanOrEqual(0x54); expect(parseInt(b.slice(5, 7), 16)).toBeLessThanOrEqual(0xAA);
    expect(STEPS).toHaveLength(5);
  });
});
