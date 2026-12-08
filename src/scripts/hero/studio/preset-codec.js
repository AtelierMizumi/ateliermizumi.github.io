// ScenePresetV2 validation, sanitization, serialization, and v1 migration (zero DOM/WebGL).

export const SCENE_IDS = new Set([
  'main',
  'journal',
  'projects',
  'portfolio',
  'music',
  'lounge',
  'about',
  'archive',
  'contact',
  'config',
]);

export const SHADER_PROFILES = new Set([
  'p3r-closeup-soft',
  'p3r-graphic-flat',
  'lookdev-soft-toon',
  'lookdev-flat',
  'lookdev-solid',
]);

export const CHARACTER_MODES = new Set(['hero', 'ghost', 'mini-fall']);
export const ANCHOR_BONES = new Set(['hips', 'chest', 'head']);
export const PROP_IDS = new Set(['tarot-card', 'mirror-shard', 'ribbon', 'mp3-player']);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const RAD_TO_DEG = 180 / Math.PI;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function assertSafeTree(node, seen = new Set()) {
  if (node === null || typeof node !== 'object') return null;
  if (seen.has(node)) return 'Cyclic object reference';
  seen.add(node);

  if (Array.isArray(node)) {
    if (Object.getPrototypeOf(node) !== Array.prototype) return 'Forbidden array prototype';
    if (Object.getOwnPropertySymbols(node).length > 0) return 'Symbol keys are not allowed';
    for (const key of Object.getOwnPropertyNames(node)) {
      if (FORBIDDEN_KEYS.has(key)) return `Forbidden key "${key}"`;
    }
    for (let i = 0; i < node.length; i++) {
      const err = assertSafeTree(node[i], seen);
      if (err) return err;
    }
  } else {
    const proto = Object.getPrototypeOf(node);
    if (proto !== Object.prototype && proto !== null) return 'Forbidden object prototype';
    if (Object.getOwnPropertySymbols(node).length > 0) return 'Symbol keys are not allowed';
    for (const key of Object.getOwnPropertyNames(node)) {
      if (FORBIDDEN_KEYS.has(key)) return `Forbidden key "${key}"`;
      const desc = Object.getOwnPropertyDescriptor(node, key);
      const err = assertSafeTree(desc?.value, seen);
      if (err) return err;
    }
  }

  seen.delete(node);
  return null;
}

function readClampedFinite(val, min, max, path) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error(`${path} must be a finite number`);
  }
  return clamp(val, min, max);
}

function readFiniteTuple(val, len, path) {
  if (!Array.isArray(val) || val.length !== len) {
    throw new Error(`${path} must be an array of length ${len}`);
  }
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    if (typeof val[i] !== 'number' || !Number.isFinite(val[i])) {
      throw new Error(`${path}[${i}] must be a finite number`);
    }
    out[i] = val[i];
  }
  return out;
}

function readHex(val, path) {
  if (typeof val !== 'string' || !HEX_RE.test(val)) {
    throw new Error(`${path} must be a hex color string`);
  }
  return val.length === 4 ? '#' + [...val.slice(1)].map(ch => ch + ch).join('') : val;
}

function readEnum(val, allowed, path) {
  if (typeof val !== 'string' || !allowed.has(val)) {
    throw new Error(`${path} has invalid value`);
  }
  return val;
}

function readBool(val, path) {
  if (typeof val !== 'boolean') {
    throw new Error(`${path} must be a boolean`);
  }
  return val;
}

function readSafeRecord(obj, path, valueValidator) {
  if (!isPlainObject(obj)) throw new Error(`${path} must be an object`);
  const out = {};
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) throw new Error(`Forbidden key "${key}" in ${path}`);
    const val = valueValidator(obj[key], `${path}.${key}`);
    Object.defineProperty(out, key, {
      value: val,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return out;
}

function validateLookdev(raw) {
  if (!isPlainObject(raw)) throw new Error('lookdev must be an object');
  const { face, lips, hair, outlines, silhouetteShadow } = raw;
  if (!isPlainObject(face)) throw new Error('lookdev.face must be an object');
  if (!isPlainObject(lips)) throw new Error('lookdev.lips must be an object');
  if (!isPlainObject(hair)) throw new Error('lookdev.hair must be an object');
  if (!isPlainObject(outlines)) throw new Error('lookdev.outlines must be an object');
  if (!isPlainObject(silhouetteShadow)) throw new Error('lookdev.silhouetteShadow must be an object');

  return {
    face: {
      sdfThreshold: readClampedFinite(face.sdfThreshold, 0, 1, 'lookdev.face.sdfThreshold'),
      skinShadeColor: readHex(face.skinShadeColor, 'lookdev.face.skinShadeColor'),
      jawRimColor: readHex(face.jawRimColor, 'lookdev.face.jawRimColor'),
      jawRimThreshold: readClampedFinite(face.jawRimThreshold, 0.5, 0.98, 'lookdev.face.jawRimThreshold'),
      blushStrength: readClampedFinite(face.blushStrength, 0, 1, 'lookdev.face.blushStrength'),
    },
    lips: {
      lipSoft: readClampedFinite(lips.lipSoft, 0, 1, 'lookdev.lips.lipSoft'),
      creaseColor: readHex(lips.creaseColor, 'lookdev.lips.creaseColor'),
      washColor: readHex(lips.washColor, 'lookdev.lips.washColor'),
      washAlpha: readClampedFinite(lips.washAlpha, 0, 0.75, 'lookdev.lips.washAlpha'),
      glossCut: readClampedFinite(lips.glossCut, 0.65, 0.99, 'lookdev.lips.glossCut'),
      glossPower: readClampedFinite(lips.glossPower, 0, 1, 'lookdev.lips.glossPower'),
    },
    hair: {
      outerWaterMix: readClampedFinite(hair.outerWaterMix, 0, 1, 'lookdev.hair.outerWaterMix'),
      outerWaterTint: readHex(hair.outerWaterTint, 'lookdev.hair.outerWaterTint'),
      innerCyanColor: readHex(hair.innerCyanColor, 'lookdev.hair.innerCyanColor'),
      innerTipColor: readHex(hair.innerTipColor, 'lookdev.hair.innerTipColor'),
      accentMagentaColor: readHex(hair.accentMagentaColor, 'lookdev.hair.accentMagentaColor'),
      accentAmount: readClampedFinite(hair.accentAmount, 0, 1, 'lookdev.hair.accentAmount'),
      depthShadowOffset: readFiniteTuple(hair.depthShadowOffset, 2, 'lookdev.hair.depthShadowOffset'),
      depthShadowBias: readClampedFinite(hair.depthShadowBias, 0.0005, 0.02, 'lookdev.hair.depthShadowBias'),
      eyeThroughAlpha: readClampedFinite(hair.eyeThroughAlpha, 0, 0.85, 'lookdev.hair.eyeThroughAlpha'),
    },
    outlines: {
      clothInkColor: readHex(outlines.clothInkColor, 'lookdev.outlines.clothInkColor'),
      featureInkColor: readHex(outlines.featureInkColor, 'lookdev.outlines.featureInkColor'),
      baseWidthPx: readClampedFinite(outlines.baseWidthPx, 0.6, 2.5, 'lookdev.outlines.baseWidthPx'),
    },
    silhouetteShadow: {
      enabled: readBool(silhouetteShadow.enabled, 'lookdev.silhouetteShadow.enabled'),
      color: readHex(silhouetteShadow.color, 'lookdev.silhouetteShadow.color'),
      offsetViewport: readFiniteTuple(silhouetteShadow.offsetViewport, 2, 'lookdev.silhouetteShadow.offsetViewport'),
    },
  };
}

function validateCamera(raw) {
  if (!isPlainObject(raw)) throw new Error('camera must be an object');
  return {
    anchorBone: readEnum(raw.anchorBone, ANCHOR_BONES, 'camera.anchorBone'),
    distInHeadUnits: readClampedFinite(raw.distInHeadUnits, 0.2, 12, 'camera.distInHeadUnits'),
    fovDeg: readClampedFinite(raw.fovDeg, 16, 45, 'camera.fovDeg'),
    shiftViewport: readFiniteTuple(raw.shiftViewport, 2, 'camera.shiftViewport'),
    yawDeg: readClampedFinite(raw.yawDeg, -180, 180, 'camera.yawDeg'),
    pitchDeg: readClampedFinite(raw.pitchDeg, -90, 90, 'camera.pitchDeg'),
    rollDeg: readClampedFinite(raw.rollDeg, -180, 180, 'camera.rollDeg'),
  };
}

function validatePose(raw) {
  if (!isPlainObject(raw)) throw new Error('pose must be an object');
  let vrmaClipKey = null;
  if (raw.vrmaClipKey !== undefined && raw.vrmaClipKey !== null) {
    if (typeof raw.vrmaClipKey !== 'string') {
      throw new Error('pose.vrmaClipKey must be a string or null');
    }
    vrmaClipKey = raw.vrmaClipKey;
  }

  return {
    vrmaClipKey,
    rootEulerRad: readFiniteTuple(raw.rootEulerRad, 3, 'pose.rootEulerRad'),
    boneOffsetsRad: readSafeRecord(raw.boneOffsetsRad, 'pose.boneOffsetsRad', (v, p) => readFiniteTuple(v, 3, p)),
    expression: readSafeRecord(raw.expression, 'pose.expression', (v, p) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${p} must be a finite number`);
      return v;
    }),
    lidClose: readClampedFinite(raw.lidClose, 0, 1, 'pose.lidClose'),
  };
}

function validateProps(raw) {
  if (!isPlainObject(raw)) throw new Error('props must be an object');
  if (!Array.isArray(raw.active)) throw new Error('props.active must be an array');
  return {
    active: raw.active.map((item, idx) => readEnum(item, PROP_IDS, `props.active[${idx}]`)),
  };
}

/**
 * Parse, validate, and clamp a ScenePresetV2 from a JSON string or plain object.
 * Rejects prototype pollution keys (`__proto__`, `constructor`, `prototype`) and non-finite numbers.
 */
export function parsePreset(rawJson) {
  let parsed;
  try {
    if (typeof rawJson === 'string') {
      if (!rawJson.trim()) return { ok: false, error: 'Preset JSON string is empty' };
      parsed = JSON.parse(rawJson, (key, value) => {
        if (key !== '' && FORBIDDEN_KEYS.has(key)) {
          throw new Error(`Forbidden key "${key}"`);
        }
        return value;
      });
    } else {
      parsed = rawJson;
    }

    const treeErr = assertSafeTree(parsed);
    if (treeErr) return { ok: false, error: treeErr };
    if (!isPlainObject(parsed)) return { ok: false, error: 'Preset root must be a plain object' };
    if (parsed.version !== 2) return { ok: false, error: 'Preset version must strictly equal 2' };

    const sceneId = readEnum(parsed.sceneId, SCENE_IDS, 'sceneId');
    const shaderProfile = readEnum(parsed.shaderProfile, SHADER_PROFILES, 'shaderProfile');
    const characterMode = readEnum(parsed.characterMode, CHARACTER_MODES, 'characterMode');

    const value = {
      version: 2,
      sceneId,
      shaderProfile,
      characterMode,
    };

    if (characterMode === 'ghost') {
      value.ghostAlpha = parsed.ghostAlpha === undefined
        ? 0.36
        : readClampedFinite(parsed.ghostAlpha, 0, 0.40, 'ghostAlpha');
    } else if (parsed.ghostAlpha !== undefined) {
      value.ghostAlpha = readClampedFinite(parsed.ghostAlpha, 0, 1, 'ghostAlpha');
    }

    value.lookdev = validateLookdev(parsed.lookdev);
    value.camera = validateCamera(parsed.camera);
    value.pose = validatePose(parsed.pose);
    value.props = validateProps(parsed.props);

    return { ok: true, value };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Validate and serialize a ScenePresetV2 object to deterministic 2-space indented JSON.
 */
export function serializePreset(preset) {
  const res = parsePreset(preset);
  if (!res.ok) throw new Error(`Cannot serialize invalid ScenePresetV2: ${res.error}`);
  return JSON.stringify(res.value, null, 2);
}

/**
 * Migrate a v1 pose/cam config (hero.js P entries) into a validated ScenePresetV2.
 */
export function migrateV1ToV2(v1CamRotPose, sceneId = 'main') {
  const targetScene = readEnum(sceneId, SCENE_IDS, 'sceneId');
  const treeErr = assertSafeTree(v1CamRotPose ?? {});
  if (treeErr) throw new Error(treeErr);
  if (v1CamRotPose !== undefined && v1CamRotPose !== null && !isPlainObject(v1CamRotPose)) {
    throw new Error('v1CamRotPose must be an object');
  }

  const v1 = v1CamRotPose ?? {};
  const cam = isPlainObject(v1.cam) ? v1.cam : {};
  const closeupSoft = targetScene === 'main' || targetScene === 'portfolio';
  const shaderProfile = closeupSoft ? 'p3r-closeup-soft' : 'p3r-graphic-flat';
  const characterMode = targetScene === 'journal'
    ? 'ghost'
    : targetScene === 'archive'
      ? 'mini-fall'
      : 'hero';

  const rawBone = cam.bone ?? 'head';
  const anchorBone = rawBone === 'neck' ? 'head' : rawBone;

  const yawRad = cam.yaw ?? 0;
  const pitchRad = cam.pitch ?? 0;
  const rollRad = cam.roll ?? 0;
  if (![yawRad, pitchRad, rollRad].every((n) => typeof n === 'number' && Number.isFinite(n))) {
    throw new Error('v1 camera angles must be finite numbers');
  }

  const v2Candidate = {
    version: 2,
    sceneId: targetScene,
    shaderProfile,
    characterMode,
    ...(characterMode === 'ghost' ? { ghostAlpha: 0.36 } : {}),
    lookdev: {
      face: {
        sdfThreshold: 0.5,
        skinShadeColor: '#88EEFF',
        jawRimColor: '#7DF6FF',
        jawRimThreshold: 0.78,
        blushStrength: closeupSoft ? 0.35 : 0,
      },
      lips: {
        lipSoft: closeupSoft ? 1 : 0,
        creaseColor: '#0F214C',
        washColor: '#95EAFA',
        washAlpha: closeupSoft ? 0.45 : 0,
        glossCut: closeupSoft ? 0.85 : 0.9,
        glossPower: closeupSoft ? 0.65 : 0,
      },
      hair: {
        outerWaterMix: 0.8,
        outerWaterTint: targetScene === 'portfolio' ? '#38B6FF' : '#001FB8',
        innerCyanColor: '#00DCFF',
        innerTipColor: '#7DF6FF',
        accentMagentaColor: '#FF2E88',
        accentAmount: 0.35,
        depthShadowOffset: [0.015, -0.02],
        depthShadowBias: 0.004,
        eyeThroughAlpha: 0.45,
      },
      outlines: {
        clothInkColor: '#0D4AE6',
        featureInkColor: '#060A18',
        baseWidthPx: 1.4,
      },
      silhouetteShadow: {
        enabled: targetScene !== 'journal',
        color: '#B4BFD6',
        offsetViewport: [-0.025, 0.02],
      },
    },
    camera: {
      anchorBone,
      distInHeadUnits: cam.dist ?? 1.9,
      fovDeg: cam.fov ?? 20,
      shiftViewport: cam.shift ?? [0, 0],
      yawDeg: yawRad * RAD_TO_DEG,
      pitchDeg: pitchRad * RAD_TO_DEG,
      rollDeg: rollRad * RAD_TO_DEG,
    },
    pose: {
      vrmaClipKey: null,
      rootEulerRad: v1.root ?? v1.rot ?? [0, 0, 0],
      boneOffsetsRad: v1.bones ?? {},
      expression: v1.expr ?? {},
      lidClose: v1.lid ?? 0,
    },
    props: {
      active: targetScene === 'contact' ? ['tarot-card'] : [],
    },
  };

  const res = parsePreset(v2Candidate);
  if (!res.ok) throw new Error(`Migration produced invalid ScenePresetV2: ${res.error}`);
  return res.value;
}
