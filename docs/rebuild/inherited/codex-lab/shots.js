export const palettes = {
  tide: { label: 'Thủy triều', cloth: '#60b8ce', hair: '#638f9c', water: '#9bdfff', theme: '#a8e3ed' },
  dusk: { label: 'Chạng vạng', cloth: '#a6a3d8', hair: '#8274a3', water: '#c9b8ff', theme: '#d2c9ef' },
};

export const avatars = {
  twist: {
    id: 'twist', label: 'Twist', cameraOffset: [.025, .02], scale: 1,
    headphones: { width: .35, height: .47, depth: .03 },
    materials: {
      skin: ['Body_00_SKIN', 'Face_00_SKIN'],
      hair: ['HairBack_00_HAIR', 'Hair_00_HAIR'],
      cloth: ['Bottoms_01_CLOTH', 'Shoes_01_CLOTH', 'Tops_01_CLOTH'],
      ink: ['EyeIris_00_EYE', 'EyeWhite_00_EYE', 'FaceEyeline_00_FACE', 'FaceBrow_00_FACE'],
    },
    water: ['Tops_01_CLOTH', 'Bottoms_01_CLOTH'],
  },
  alicia: {
    id: 'alicia', label: 'Alicia', cameraOffset: [-.015, .08], scale: 1.10, forwardSign: -1,
    headphones: { width: .34, height: .53, depth: .04 },
    materials: {
      skin: ['Alicia_body', 'Alicia_face'],
      hair: ['Alicia_hair'],
      cloth: ['Alicia_wear'],
      ink: ['Alicia_eye'],
    },
    water: ['Alicia_wear'],
  },
};

const standing = { leftUpperArm: [0, 0, -1.18], rightUpperArm: [0, 0, 1.18] };
const legs = {
  leftUpperLeg: [-1.35, .06, .07], rightUpperLeg: [-1.46, .04, -.06],
  leftLowerLeg: [1.39, 0, 0], rightLowerLeg: [1.30, 0, 0],
};
const shots = {
  home: {
    pose: { ...standing, spine: [0, -.21, .04], head: [-.025, -.20, -.07] },
    target: [0, .055], distance: 2.55, yaw: -.28, pitch: .04, is3D: true,
  },
  projects: {
    pose: { ...standing, spine: [0, .26, -.025], head: [.035, -.15, .02] },
    target: [.055, -.18], distance: 3.35, yaw: .68, pitch: .07, is3D: true,
  },
  archive: {
    pose: { ...standing, spine: [0, -.10, 0], head: [-.05, -.24, .06] },
    target: [0, .005], distance: 2.74, yaw: -.21, pitch: .04, is3D: false,
  },
  article: {
    pose: { ...legs, leftUpperArm: [.09, 0, -1.32], rightUpperArm: [0, 0, 1.29],
      leftLowerArm: [-.16, -.32, 0], rightLowerArm: [-.09, .23, 0],
      spine: [-.11, -.08, .06], head: [.19, .05, .065] },
    target: [0, -.91], distance: 6.5, yaw: .49, pitch: .13, is3D: false,
  },
  about: {
    pose: { ...standing, spine: [0, .045, 0], head: [-.02, .10, -.035] },
    target: [-.025, .06], distance: 2.44, yaw: .13, pitch: .045, is3D: false,
  },
};

export function resolveShot(route, profile, aspect, { playing = false } = {}) {
  const id = Object.hasOwn(shots, route) ? route : 'home';
  const shot = shots[id];
  const listening = id === 'article' && playing;
  const authored = listening ? {
    ...shot.pose,
    spine: [-.015, .035, -.04],
    head: [-.055, -.14, -.095],
    rightLowerArm: [-.33, .37, .12],
  } : shot.pose;
  const pose = profile.forwardSign === -1
    ? Object.fromEntries(Object.entries(authored).map(([bone, [x, y, z]]) => [bone, [-x, y, -z]]))
    : authored;
  const narrow = Math.max(.38, Math.min(1, aspect));
  const distance = shot.distance * profile.scale * (1 + (1 - narrow) * (id === 'article' ? .64 : .91));
  return {
    ...shot, id, pose, distance,
    target: shot.target.map((value, index) => value + profile.cameraOffset[index]),
  };
}

export function materialRole(profile, name) {
  const original = name.replace(/ ?\(Outline\)$/, '');
  return Object.keys(profile.materials).find(role => profile.materials[role].includes(original)) ?? null;
}
