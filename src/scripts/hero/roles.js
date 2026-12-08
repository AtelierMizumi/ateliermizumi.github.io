// Render roles by material name (VRoid naming). Order matters: first match wins.
export const ROLE = { SKIN: 0, LIGHT: 1, DARK: 2, HAIR: 3, TEX: 4, INK: 5, AUTO: 6 };

const RULES = [
  [/Face_\d+_SKIN/i, 'FACE'], [/_SKIN/i, 'SKIN'],
  [/Tie|Necktie/i, 'INK'],
  [/Tops/i, 'TOPS'], [/Bottoms/i, 'DARK'], [/Shoes/i, 'DARK'],
  [/Accessory|Neck/i, 'INK'],
  [/HAIR/i, 'HAIR'],
  [/EyeWhite|EyeIris|EyeHighlight|Eyeline|Brow|Mouth|FACE/i, 'TEX'],
];

const EXPLICIT = /^(FACE|SKIN|LIGHT|DARK|HAIR|TEX|INK|AUTO)__/;             // Blender-built models name the role outright
const EXPLICIT_HAIR = /^HAIR_(INNER|OUTER|ACCENT)__/i;

export function roleOf(name, opts = {}) {
  if (EXPLICIT_HAIR.test(name)) return 'HAIR';
  const m = EXPLICIT.exec(name); if (m) return m[1];
  for (const [re, r] of RULES) if (re.test(name)) return r === 'TOPS' ? (opts.tops || 'AUTO') : r;
  return 'LIGHT';
}

/**
 * Hint hair stratum from explicit material name prefixes or VRoid HairBack naming.
 * Returns 'inner' | 'outer' | 'accent' | 'auto'.
 */
export function hairLayerHint(name = '') {
  if (/^HAIR_INNER__/i.test(name) || /HairBack/i.test(name)) return 'inner';
  if (/^HAIR_OUTER__/i.test(name)) return 'outer';
  if (/^HAIR_ACCENT__/i.test(name)) return 'accent';
  return 'auto';
}

// face-part shader: 0 generic, 1 line, 2 iris, 3 eye white, 4 highlight, 5 mouth
export function subOf(name) {
  if (/Eyeline|Brow/i.test(name)) return 1;
  if (/Iris/i.test(name)) return 2;
  if (/EyeWhite/i.test(name)) return 3;
  if (/Highlight/i.test(name)) return 4;
  if (/Mouth/i.test(name)) return 5;
  return 0;
}
