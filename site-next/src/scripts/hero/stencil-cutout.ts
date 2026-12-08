import {
  AlwaysStencilFunc,
  EqualStencilFunc,
  KeepStencilOp,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  type StencilFunc,
  type StencilOp,
} from 'three';

export type StencilCutoutMode = 'write-mask' | 'inside-mask' | 'outside-mask';

export interface StencilCutoutPassSpec {
  readonly stencilWrite: boolean;
  readonly stencilRef: number;
  readonly stencilFunc: StencilFunc;
  readonly stencilZPass: StencilOp;
  readonly colorWrite: boolean;
  readonly depthWrite: boolean;
  readonly depthTest: boolean;
}

/** Clamp WebGL2 hardware MSAA samples to [0, 4] and force 0 on software GL backends. */
export function resolveMsaaSamples(maxSamples: number, isSoftwareGl: boolean): number {
  if (isSoftwareGl || !Number.isFinite(maxSamples)) return 0;
  return Math.max(0, Math.min(4, Math.floor(maxSamples)));
}

/** Resolve Three.js stencil & color/depth state for P3R dual-color stencil cutout passes. */
export function resolveStencilCutoutPass(
  mode: StencilCutoutMode,
  stencilRef = 1,
): StencilCutoutPassSpec {
  switch (mode) {
    case 'write-mask':
      return {
        stencilWrite: true,
        stencilRef,
        stencilFunc: AlwaysStencilFunc,
        stencilZPass: ReplaceStencilOp,
        colorWrite: false,
        depthWrite: false,
        depthTest: true,
      };
    case 'inside-mask':
      return {
        stencilWrite: true,
        stencilRef,
        stencilFunc: EqualStencilFunc,
        stencilZPass: KeepStencilOp,
        colorWrite: true,
        depthWrite: false,
        depthTest: false,
      };
    case 'outside-mask':
      return {
        stencilWrite: false,
        stencilRef,
        stencilFunc: NotEqualStencilFunc,
        stencilZPass: KeepStencilOp,
        colorWrite: true,
        depthWrite: false,
        depthTest: false,
      };
  }
}
