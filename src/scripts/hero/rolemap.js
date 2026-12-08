// UV role maps for single-material models: rectangles in texture pixels (y down), later rects win.
import { ROLE } from './roles.js';

export function roleAtPixel(json, x, y) {
  let hit = null;
  for (const r of json.rects) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) hit = r;
  return hit && { role: hit.role, sub: hit.sub || 0 };
}

// R = role index (FACE -> SKIN index with G flag), G = sub * 40, B = 255 when FACE; alpha 255 where any rect hits.
export function bakeRoleData(json) {
  const [w, h] = json.size, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hit = roleAtPixel(json, x, y); if (!hit) continue;
    const o = (y * w + x) * 4;                               // glTF UVs: v = 0 is the top row (flipY = false)
    data[o] = hit.role === 'FACE' ? ROLE.SKIN : ROLE[hit.role];
    data[o + 1] = hit.sub * 40; data[o + 2] = hit.role === 'FACE' ? 255 : 0; data[o + 3] = 255;
  }
  return { data, w, h };
}

export function bakeRoleTexture(THREE, json) {
  const { data, w, h } = bakeRoleData(json);
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
