// Dual-normal lip math mirroring the fragment shader formulation (zero DOM/WebGL).

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const clamp01 = (v) => clamp(v, 0, 1);

const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function normalize3(v) {
  const x = Array.isArray(v) ? v[0] : (v?.x ?? 0);
  const y = Array.isArray(v) ? v[1] : (v?.y ?? 0);
  const z = Array.isArray(v) ? v[2] : (v?.z ?? 0);
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

/**
 * Evaluate Dual-Normal lip crease, lower-lip translucent cyan wash, and Blinn-Phong gloss specular.
 */
export function evaluateLipTerms({
  normalShell,
  normalOrig,
  lightDir,
  viewDir,
  lipMask = 0,
  lum = 1,
  params = {},
}) {
  const m = clamp01(lipMask);
  if (m <= 0) return { creaseMask: 0, washMask: 0, glossSpec: 0 };

  const nS = normalize3(normalShell);
  const nO = normalize3(normalOrig);
  const L = normalize3(lightDir);
  const V = normalize3(viewDir);

  const soft = clamp01(params.lipSoft ?? 0);
  const washAlpha = clamp(params.washAlpha ?? 0, 0, 0.75);
  const glossCut = clamp(params.glossCut ?? 0.85, 0.65, 0.99);
  const glossPower = clamp01(params.glossPower ?? 0);

  // Crease persists across both p3r-closeup-soft (lipSoft=1) and p3r-graphic-flat (lipSoft=0)
  const lipGate = smoothstep(0.1, 0.25, m);
  const slitGate = smoothstep(0.2, 0.38, m);
  const darkPaint = slitGate * (1 - smoothstep(0.49, 0.55, lum));
  const foldGate = m > 0.75 ? smoothstep(0.75, 0.88, m) : 0;
  const downFold = smoothstep(-0.25, -0.45, nO[1]);
  const nDotS = nO[0] * nS[0] + nO[1] * nS[1] + nO[2] * nS[2];
  const shellDelta = Math.max(0, nS[1] - nO[1]) + (1 - nDotS);
  const geomCrease = foldGate * Math.max(downFold, smoothstep(0.22, 0.50, shellDelta) * (nO[1] < -0.25 ? 1 : 0));
  const creaseMask = clamp01(lipGate * Math.max(darkPaint, geomCrease));

  // Sync upward lower-lip normal tilt with CHAR_FRAG for flat-faced anime meshes without perturbing steep lips
  const flatLipBias = smoothstep(0.15, 0.55, m) * smoothstep(-0.1, 0.12, nO[1]) * (1 - smoothstep(0.3, 0.43, nO[1]));
  const nLip = normalize3([nO[0], nO[1] + 0.16 * flatLipBias, nO[2]]);
  const lowerSlope = smoothstep(0.0, 0.3, nLip[1]);
  const washMask = soft === 0 ? 0 : clamp(m * soft * washAlpha * lowerSlope * (1 - creaseMask), 0, 0.75);

  // Blinn-Phong gloss highlight on tilted lower-lip geometry
  const hx = L[0] + V[0];
  const hy = L[1] + V[1];
  const hz = L[2] + V[2];
  const hLen = Math.hypot(hx, hy, hz);
  const ndh = hLen > 1e-6 ? Math.max(0, (nLip[0] * hx + nLip[1] * hy + nLip[2] * hz) / hLen) : 0;
  const spec = Math.pow(ndh, 24);
  const glossSpec = soft === 0 ? 0 : clamp01(smoothstep(glossCut, 1.0, spec) * smoothstep(0.05, 0.35, m) * soft * glossPower * lowerSlope * (1 - creaseMask));

  return { creaseMask, washMask, glossSpec };
}
