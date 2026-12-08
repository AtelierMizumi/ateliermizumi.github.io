// Face SDF (research B2): many binary shadow masks (one per light angle) folded into one gradient texture.

const INF = 1e20;
// 1D squared distance transform (Felzenszwalb & Huttenlocher)
function dt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}

// Euclidean distance from every pixel to the nearest pixel whose mask value is 0
export function edt(mask, w, h) {
  const g = new Float64Array(w * h), n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < w * h; i++) g[i] = mask[i] ? INF : 0;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    dt1(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    dt1(f, w, d, v, z); for (let x = 0; x < w; x++) g[y * w + x] = d[x];
  }
  const out = new Float32Array(w * h); for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(g[i]); return out;
}

// masks ordered from light at the side (index 0, mostly shadow) to light in front (last, mostly lit).
// value = how early (from the side) a pixel turns lit; the step between two masks is interpolated
// from the distances to the lit boundary in each, so edges move smoothly with the light angle.
export function combineMasks(masks, w, h) {
  const n = masks.length, N = w * h, out = new Uint8Array(N);
  const toUnlit = masks.map((m) => edt(m, w, h));                          // inside lit: distance to the unlit edge
  const toLit = masks.map((m) => edt(m.map((x) => (x ? 0 : 1)), w, h));    // inside unlit: distance to the lit edge
  for (let i = 0; i < N; i++) {
    let count = 0; for (const m of masks) if (m[i]) count++;
    if (count === n) { out[i] = 255; continue; }
    if (count === 0) { out[i] = 0; continue; }
    const k = n - count;                                                     // first mask (from the side) where lit
    const a = toLit[k - 1][i], b = toUnlit[k][i];
    const frac = a + b > 0 ? b / (a + b) : .5;
    out[i] = Math.max(1, Math.min(254, Math.round(255 * (count - 1 + frac) / n)));
  }
  return out;
}

// light direction in head space (x right, y up, z forward) -> SDF threshold and mirror flag.
// Behind the head -> t > 1 (above every SDF value, also 255). Near the up axis the yaw is undefined, so t fades
// to a neutral .5. The flip keeps its previous side while |x| is small, so the lit half does not jitter (review I2).
export function faceThreshold([x, , z], prevFlip) {
  const flip = Math.abs(x) < .08 && prevFlip !== undefined ? prevFlip : x < 0;
  if (z < 0) return { t: 1.01, flip };
  const yawT = Math.min(1, Math.abs(Math.atan2(x, z)) / (Math.PI / 2));
  const r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - .05) / .25)), w = k * k * (3 - 2 * k);
  return { t: .5 + (yawT - .5) * w, flip };
}
