// Mixamo-style rig -> VRM humanoid bone names, and VRChat morphs -> VRM expression names.
const SIDE = { Left: 'left', Right: 'right' };
const FINGER = { Index: 'Index', Middle: 'Middle', Ring: 'Ring', Pinky: 'Little' };
const SEG = ['Proximal', 'Intermediate', 'Distal'], THUMB = ['Metacarpal', 'Proximal', 'Distal'];

export const MIXAMO_TO_VRM = { Hips: 'hips', Spine: 'spine', Chest: 'chest', Neck: 'neck', Head: 'head' };
for (const [S, s] of Object.entries(SIDE)) {
  Object.assign(MIXAMO_TO_VRM, {
    [`${S}Shoulder`]: `${s}Shoulder`, [`${S}Arm`]: `${s}UpperArm`, [`${S}ForeArm`]: `${s}LowerArm`, [`${S}Hand`]: `${s}Hand`,
    [`${S}UpLeg`]: `${s}UpperLeg`, [`${S}Leg`]: `${s}LowerLeg`, [`${S}Foot`]: `${s}Foot`, [`${S}ToeBase`]: `${s}Toes`, [`${S}Eye`]: `${s}Eye`,
  });
  for (const [F, f] of Object.entries(FINGER)) for (let i = 0; i < 3; i++) MIXAMO_TO_VRM[`${S}Hand${F}${i + 1}`] = `${s}${f}${SEG[i]}`;
  for (let i = 0; i < 3; i++) MIXAMO_TO_VRM[`${S}HandThumb${i + 1}`] = `${s}Thumb${THUMB[i]}`;
}

export const EXPRESSION_MAP = {
  blink: ['vrc.blink_left', 'vrc.blink_right'], blinkLeft: ['vrc.blink_left'], blinkRight: ['vrc.blink_right'],
  aa: ['vrc.v_aa'], oh: ['vrc.v_oh'], ee: ['vrc.v_ee'],
};

// { [vrmName]: { node } } from the bones found under root
export function humanBonesFrom(root) {
  const bones = {};
  root.traverse((o) => { const v = MIXAMO_TO_VRM[o.name]; if (v && !bones[v]) bones[v] = { node: o }; });
  return bones;
}

// Minimal stand-in for VRMExpressionManager over raw morph targets.
export function makeExpressionShim(meshes) {
  const values = {};
  return {
    setValue(name, v) { values[name] = v; },
    getValue(name) { return values[name] || 0; },
    update() {
      for (const m of meshes) {
        const dict = m.morphTargetDictionary, inf = m.morphTargetInfluences; if (!dict) continue;
        inf.fill(0);
        for (const [name, morphs] of Object.entries(EXPRESSION_MAP)) {
          const v = values[name] || 0; if (!v) continue;
          for (const t of morphs) if (t in dict) inf[dict[t]] = Math.min(1, inf[dict[t]] + v);
        }
      }
    },
  };
}
