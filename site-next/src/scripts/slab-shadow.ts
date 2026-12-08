/**
 * Clean-room Foreground Slab & Silhouette Shadow geometry helpers (zero DOM).
 * Guarantees oversized slabs expose <= 3 edges in viewport (21:9 to 1:1)
 * and curved SVG <textPath> tracks follow R_disc + 4px strictly.
 */

export type Pt = [number, number];
export type SlabMaskMode = 'none' | 'left-diagonal' | 'right-diagonal' | 'circle-right' | 'bottom-band';

export interface SlabSpec {
  id: string;
  maskMode: SlabMaskMode;
  normalizedPoly?: (w: number, h: number) => Pt[];
}

export const SLAB_SPECS: Record<string, SlabSpec> = {
  main: {
    id: 'main',
    maskMode: 'left-diagonal',
    normalizedPoly: (w, h) => [
      [-0.02 * w, -0.02 * h],
      [0.44 * w, -0.02 * h],
      [0.18 * w, 1.02 * h],
      [-0.02 * w, 1.02 * h],
    ],
  },
  journal: {
    id: 'journal',
    maskMode: 'none',
  },
  projects: {
    id: 'projects',
    maskMode: 'right-diagonal',
    normalizedPoly: (w, h) => [
      [0.48 * w + 0.35 * 0.52 * w, -0.02 * h],
      [1.02 * w, -0.02 * h],
      [1.02 * w, 1.02 * h],
      [0.48 * w, 1.02 * h],
    ],
  },
  portfolio: {
    id: 'portfolio',
    maskMode: 'circle-right',
  },
  lounge: {
    id: 'lounge',
    maskMode: 'bottom-band',
    normalizedPoly: (w, h) => [
      [-0.02 * w, 0.78 * h],
      [1.02 * w, 0.78 * h],
      [1.02 * w, 1.02 * h],
      [-0.02 * w, 1.02 * h],
    ],
  },
  archive: {
    id: 'archive',
    maskMode: 'none',
  },
  contact: {
    id: 'contact',
    maskMode: 'right-diagonal',
    normalizedPoly: (w, h) => [
      [0.40 * w + 0.60 * 0.60 * w, -0.02 * h],
      [1.02 * w, -0.02 * h],
      [1.02 * w, 1.02 * h],
      [0.40 * w, 1.02 * h],
    ],
  },
  music: {
    id: 'music',
    maskMode: 'bottom-band',
    normalizedPoly: (w, h) => [
      [-0.02 * w, 0.72 * h],
      [1.02 * w, 0.72 * h],
      [1.02 * w, 1.02 * h],
      [-0.02 * w, 1.02 * h],
    ],
  },
  about: {
    id: 'about',
    maskMode: 'right-diagonal',
    normalizedPoly: (w, h) => [
      [0.46 * w + 0.36 * 0.54 * w, -0.02 * h],
      [1.02 * w, -0.02 * h],
      [1.02 * w, 1.02 * h],
      [0.46 * w, 1.02 * h],
    ],
  },
  config: {
    id: 'config',
    maskMode: 'none',
  },
};

export function slabModeCode(mode: SlabMaskMode): number {
  switch (mode) {
    case 'left-diagonal':
      return 1;
    case 'right-diagonal':
      return 2;
    case 'circle-right':
      return 3;
    case 'bottom-band':
      return 4;
    default:
      return 0;
  }
}

export function computeCurvedTextRadius(discRadiusPx: number): number {
  return discRadiusPx + 4;
}

function clipHalfPlane(poly: Pt[], inside: (p: Pt) => boolean, intersect: (a: Pt, b: Pt) => Pt): Pt[] {
  if (poly.length === 0) return [];
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia && ib) {
      out.push(b);
    } else if (ia && !ib) {
      out.push(intersect(a, b));
    } else if (!ia && ib) {
      out.push(intersect(a, b));
      out.push(b);
    }
  }
  return out;
}

export function clipPolygonToViewport(poly: Pt[], w: number, h: number): Pt[] {
  let out = clipHalfPlane(
    poly,
    (p) => p[0] >= 0,
    (a, b) => {
      const t = (0 - a[0]) / (b[0] - a[0] || 1e-9);
      return [0, a[1] + t * (b[1] - a[1])];
    },
  );
  out = clipHalfPlane(
    out,
    (p) => p[0] <= w,
    (a, b) => {
      const t = (w - a[0]) / (b[0] - a[0] || 1e-9);
      return [w, a[1] + t * (b[1] - a[1])];
    },
  );
  out = clipHalfPlane(
    out,
    (p) => p[1] >= 0,
    (a, b) => {
      const t = (0 - a[1]) / (b[1] - a[1] || 1e-9);
      return [a[0] + t * (b[0] - a[0]), 0];
    },
  );
  out = clipHalfPlane(
    out,
    (p) => p[1] <= h,
    (a, b) => {
      const t = (h - a[1]) / (b[1] - a[1] || 1e-9);
      return [a[0] + t * (b[0] - a[0]), h];
    },
  );
  return out;
}

/**
 * Counts how many edges of the clipped polygon lie STRICTLY inside the viewport
 * (i.e. are not collinear with viewport boundaries x=0, x=w, y=0, y=h).
 */
export function countExposedPolygonEdges(poly: Pt[], w: number, h: number): number {
  const clipped = clipPolygonToViewport(poly, w, h);
  if (clipped.length < 3) return 0;
  const eps = 0.5;
  const onLeft = (p: Pt) => Math.abs(p[0]) <= eps;
  const onRight = (p: Pt) => Math.abs(p[0] - w) <= eps;
  const onTop = (p: Pt) => Math.abs(p[1]) <= eps;
  const onBottom = (p: Pt) => Math.abs(p[1] - h) <= eps;

  let exposed = 0;
  for (let i = 0; i < clipped.length; i++) {
    const a = clipped[i];
    const b = clipped[(i + 1) % clipped.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1.0) continue;
    const isBoundaryEdge =
      (onLeft(a) && onLeft(b)) ||
      (onRight(a) && onRight(b)) ||
      (onTop(a) && onTop(b)) ||
      (onBottom(a) && onBottom(b));
    if (!isBoundaryEdge) exposed++;
  }
  return exposed;
}

export const LAYER_KEYS = [
  'water',
  'caustics',
  'slab',
  'silhouetteShadow',
  'hero',
  'hairDepth',
  'outlines',
  'cursor',
] as const;

export type LayerKey = (typeof LAYER_KEYS)[number];
export type LayerMask = Record<LayerKey, boolean>;

export function defaultLayerMask(): LayerMask {
  return {
    water: true,
    caustics: true,
    slab: true,
    silhouetteShadow: true,
    hero: true,
    hairDepth: true,
    outlines: true,
    cursor: true,
  };
}
