import { describe, expect, it } from 'vitest';
import {
  SLAB_SPECS,
  computeCurvedTextRadius,
  countExposedPolygonEdges,
} from '../src/scripts/slab-shadow';

describe('P2-T1: Foreground Slab Edge Clipping & R+4px Curved Text Geometry', () => {
  it('computes R + 4px exactly for curved typography tracks', () => {
    expect(computeCurvedTextRadius(300)).toBe(304);
    expect(computeCurvedTextRadius(410)).toBe(414);
  });

  it('guarantees <= 3 exposed polygon edges at 21:9 (2560x1080) and 1:1 (900x900) for all oversized foreground slabs', () => {
    const viewports: [number, number][] = [
      [2560, 1080],
      [1920, 1080],
      [1440, 810],
      [900, 900],
      [390, 844],
    ];
    for (const [id, spec] of Object.entries(SLAB_SPECS)) {
      if (!spec.normalizedPoly) continue;
      for (const [w, h] of viewports) {
        const poly = spec.normalizedPoly(w, h);
        const exposed = countExposedPolygonEdges(poly, w, h);
        expect(exposed, `${id} at ${w}x${h}`).toBeLessThanOrEqual(3);
      }
    }
  });
});
