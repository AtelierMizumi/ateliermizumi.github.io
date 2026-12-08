// Inverted-hull outline (research B3): constant pixel width per role, scaled per vertex by VRoid's
// MToon outlineWidthMultiplyTexture when the model has one (thin on face/fringe, strong on the silhouette).
const BASE = { FACE: .7, SKIN: 1.9, LIGHT: 2.1, DARK: 1.3, AUTO: 1.3, HAIR: 1.9, INK: 1.0 };

const OUTLINE_TINTS = {
  SKIN: '#0D4AE6',
  LIGHT: '#0D4AE6',
  DARK: '#0D4AE6',
  AUTO: '#0D4AE6',
  TEX: '#060A18',
  INK: '#060A18',
  FACE: '#060A18',
  HAIR: '#0A1A6E',
};

const parseHexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// the RT pipeline writes sRGB values raw, so hex colors must not be converted to linear
const rawColor = (THREE, h) => new THREE.Color().setRGB(...parseHexRgb(h));

export function outlineWidthPx(role, factor) {
  const base = BASE[role] ?? 1.3;
  if (factor === undefined || factor === null) return base;
  return base * Math.min(2, Math.max(.5, factor / .0008));
}

/**
 * Return the two-tier outline tint for a render role.
 * Cloth/Skin/Light/Dark/Auto -> cobalt '#0D4AE6'; Tex/Ink/Face -> deep ink '#060A18'; Hair -> '#0A1A6E'.
 */
export function outlineTintForRole(role) {
  return OUTLINE_TINTS[role] ?? '#0D4AE6';
}

/**
 * Update an outline material's color uniform dynamically in raw sRGB without recompiling GLSL.
 */
export function setOutlineColor(mat, hexStr) {
  if (!mat?.uniforms?.c?.value) return;
  const [r, g, b] = parseHexRgb(hexStr);
  mat.uniforms.c.value.setRGB(r, g, b);
}

// baseVert: the character vertex shader (skinning + morphs) that ends with `vVN = normalize(transformedNormal);`
export function makeOutlineMat(THREE, { widthPx, widthTex = null, color, res, baseVert, role = null }) {
  const img = widthTex && widthTex.image;
  const skipWidthTex = role === 'SKIN' || role === 'LIGHT';
  const useTex = !skipWidthTex && !!(img && img.width > 1 && img.height > 1);
  const minW = skipWidthTex ? '2.0' : '1.25';
  const vertexShader = baseVert
    .replace('varying vec2 vUv0;', 'uniform float width; uniform vec2 res; uniform sampler2D widthTex; varying vec2 vUv0;')
    .replace('vVN = normalize(transformedNormal);', `vVN = normalize(transformedNormal);
    float w = width;
    #ifdef USE_WIDTH_TEX
      w *= texture2D(widthTex, uv).g;
    #endif
    w = width > 0.01 ? max(w, ${minW}) : 0.;
    vec4 cn = projectionMatrix * vec4(transformedNormal, 0.);
    gl_Position.xy += normalize(cn.xy + 1e-6) * w * gl_Position.w * 2. / res;`);
  const mat = new THREE.ShaderMaterial({
    vertexShader, side: THREE.BackSide, defines: useTex ? { USE_WIDTH_TEX: '' } : {},
    fragmentShader: 'precision highp float; uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }',
    uniforms: { width: { value: widthPx }, res: { value: res }, widthTex: { value: useTex ? widthTex : null }, c: { value: rawColor(THREE, color) } },
  });
  if (role) mat.userData.outlineRole = role;
  return mat;
}
