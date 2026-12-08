// Deterministic 3-stratum hair classifier (head-space geometry fallback, zero DOM/WebGL).

const clamp01 = (v) => Math.min(1, Math.max(0, v));

const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Classify per-vertex hair stratum in [0..1] (0 = outer water-tinted shell, 1 = inner cyan layer).
 * Priority: explicit material name -> COLOR_0.r -> deterministic head-space geometry heuristic.
 */
export function classifyHairStrata({
  materialName = '',
  positions,
  normals,
  colors,
  headCenter = [0, 0, 0],
  headFwd = [0, 0, 1],
  headRadius = 0.12,
}) {
  const count = Math.floor((positions?.length ?? 0) / 3);
  const out = new Float32Array(count);
  if (count === 0) return out;

  if (/inner|hairback/i.test(materialName)) {
    out.fill(1.0);
    return out;
  }
  if (/outer/i.test(materialName)) {
    out.fill(0.0);
    return out;
  }

  if (colors && colors.length > 0) {
    const stride = colors.length === count * 4 ? 4 : colors.length === count * 3 ? 3 : 0;
    if (stride > 0) {
      for (let i = 0; i < count; i++) {
        out[i] = clamp01(colors[i * stride]);
      }
      return out;
    }
  }

  const [cx, cy, cz] = headCenter;
  const fLen = Math.hypot(headFwd[0], headFwd[1], headFwd[2]) || 1;
  const fx = headFwd[0] / fLen;
  const fy = headFwd[1] / fLen;
  const fz = headFwd[2] / fLen;
  const radius = Math.max(headRadius || 1, 1e-5);

  for (let i = 0; i < count; i++) {
    const p = i * 3;
    const dx = positions[p] - cx;
    const dy = positions[p + 1] - cy;
    const dz = positions[p + 2] - cz;
    const dist = Math.hypot(dx, dy, dz);

    const rx = dist > 1e-6 ? dx / dist : 0;
    const ry = dist > 1e-6 ? dy / dist : 1;
    const rz = dist > 1e-6 ? dz / dist : 0;

    const n0 = normals[p];
    const n1 = normals[p + 1];
    const n2 = normals[p + 2];
    const nLen = Math.hypot(n0, n1, n2) || 1;
    const nx = n0 / nLen;
    const ny = n1 / nLen;
    const nz = n2 / nLen;

    const nDotR = nx * rx + ny * ry + nz * rz;
    const inward = clamp01((-nDotR + 0.15) * 2.0);
    const nearSkull = 1 - smoothstep(0.65 * radius, 1.15 * radius, dist);

    // Bangs underside in front of the head whose normal faces back toward the skull/neck
    const fwdDotPos = rx * fx + ry * fy + rz * fz;
    const nDotFwd = nx * fx + ny * fy + nz * fz;
    const undercut = smoothstep(-0.2, 0.3, fwdDotPos) * clamp01((-nDotFwd + 0.1) * 1.4);

    const stratum = inward * Math.max(0.65 * nearSkull + 0.35, undercut);
    out[i] = clamp01(stratum);
  }

  return out;
}
