import { describe, it, expect } from 'vitest';
import {
  AlwaysStencilFunc,
  EqualStencilFunc,
  KeepStencilOp,
  NotEqualStencilFunc,
  ReplaceStencilOp,
} from 'three';
import { resolveMsaaSamples, resolveStencilCutoutPass } from '../src/scripts/hero/stencil-cutout';

describe('WebGL2 MSAA clamp and dual-color stencil cutout (p3r-reload-menu port)', () => {
  it('clamps MSAA samples to [0, 4] and disables MSAA on software GL', () => {
    expect(resolveMsaaSamples(8, false)).toBe(4);
    expect(resolveMsaaSamples(4, false)).toBe(4);
    expect(resolveMsaaSamples(2, false)).toBe(2);
    expect(resolveMsaaSamples(0, false)).toBe(0);
    expect(resolveMsaaSamples(-1, false)).toBe(0);
    expect(resolveMsaaSamples(8, true)).toBe(0);
  });

  it('resolves write-mask, inside-mask (Equal), and outside-mask (NotEqual) stencil passes', () => {
    expect(resolveStencilCutoutPass('write-mask', 1)).toEqual({
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: AlwaysStencilFunc,
      stencilZPass: ReplaceStencilOp,
      colorWrite: false,
      depthWrite: false,
      depthTest: true,
    });

    expect(resolveStencilCutoutPass('inside-mask', 1)).toEqual({
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: EqualStencilFunc,
      stencilZPass: KeepStencilOp,
      colorWrite: true,
      depthWrite: false,
      depthTest: false,
    });

    expect(resolveStencilCutoutPass('outside-mask', 2)).toEqual({
      stencilWrite: false,
      stencilRef: 2,
      stencilFunc: NotEqualStencilFunc,
      stencilZPass: KeepStencilOp,
      colorWrite: true,
      depthWrite: false,
      depthTest: false,
    });
  });
});
