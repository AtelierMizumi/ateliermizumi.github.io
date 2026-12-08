import { describe, it, expect } from 'vitest';
import { createPoseMotionController } from '../src/scripts/hero/pose-motion';

describe('pose-motion controller', () => {
  it('blends smoothly over ~0.42s when switching routes and snaps on initial or reduced motion', () => {
    const ctrl = createPoseMotionController();
    ctrl.setTarget({ head: [0, 0, 0], rightUpperArm: [0, 0, 1.2] }, [0, 0, 0], true);
    const s0 = ctrl.evaluate(0, 0, { reduce: false, musicActive: false, musicPlaying: false, bass: 0, energy: 0 });
    expect(s0.bones.rightUpperArm[2]).toBeCloseTo(1.2, 4);

    // Switch target without snap
    ctrl.setTarget({ head: [0.2, -0.4, 0], rightUpperArm: [0.3, 0.5, 0.8] }, [0.04, 0.2, 0], false);
    const mid = ctrl.evaluate(0.21, 0.21, { reduce: true, musicActive: false, musicPlaying: false, bass: 0, energy: 0 });
    expect(mid.bones.head[0]).toBeGreaterThan(0.05);
    expect(mid.bones.head[0]).toBeLessThan(0.19);
    expect(mid.root[1]).toBeGreaterThan(0.05);

    // Settle after blend duration
    const end = ctrl.evaluate(0.5, 0.25, { reduce: true, musicActive: false, musicPlaying: false, bass: 0, energy: 0 });
    expect(end.bones.head[0]).toBeCloseTo(0.2, 4);
    expect(end.bones.rightUpperArm[2]).toBeCloseTo(0.8, 4);
    expect(end.root[1]).toBeCloseTo(0.2, 4);
  });

  it('produces bounded non-cumulative breathing & shoulder sway over 1000 frames', () => {
    const ctrl = createPoseMotionController();
    const baseHead: [number, number, number] = [0.05, 0.3, 0.04];
    ctrl.setTarget({ spine: [0.06, 0, 0], chest: [0.06, 0, 0], head: baseHead }, [0.02, 0.2, 0], true);

    let minHeadX = Infinity;
    let maxHeadX = -Infinity;
    let t = 0;
    for (let i = 0; i < 1000; i++) {
      t += 1 / 60;
      const ev = ctrl.evaluate(t, 1 / 60, { reduce: false, musicActive: false, musicPlaying: false, bass: 0, energy: 0 });
      minHeadX = Math.min(minHeadX, ev.bones.head[0]);
      maxHeadX = Math.max(maxHeadX, ev.bones.head[0]);
      expect(Math.abs(ev.bones.head[0] - baseHead[0])).toBeLessThan(0.08);
      expect(Math.abs(ev.bones.spine[0] - 0.06)).toBeLessThan(0.08);
    }
    expect(maxHeadX - minHeadX).toBeGreaterThan(0.01);
  });

  it('adds rhythmic beat groove only when music is playing and reducedMotion is false', () => {
    const ctrl = createPoseMotionController();
    ctrl.setTarget({ head: [0, 0, 0], chest: [0, 0, 0], rightUpperArm: [0.1, 0.5, 0.9] }, [0, 0, 0], true);

    const idle = ctrl.evaluate(0.23, 0.016, { reduce: false, musicActive: true, musicPlaying: false, bass: 0.9, energy: 0.8 });
    const groove = ctrl.evaluate(0.23, 0.016, { reduce: false, musicActive: true, musicPlaying: true, bass: 0.9, energy: 0.8 });
    const reduced = ctrl.evaluate(0.23, 0.016, { reduce: true, musicActive: true, musicPlaying: true, bass: 0.9, energy: 0.8 });

    expect(Math.abs(groove.bones.head[0] - idle.bones.head[0])).toBeGreaterThan(0.005);
    expect(reduced.bones.head[0]).toBeCloseTo(0, 5);
    expect(reduced.bones.rightUpperArm[2]).toBeCloseTo(0.9, 5);
  });
});
