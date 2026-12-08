// Public sample model only (pixiv Twist VRM Public License 1.0).
export const MODELS = {
  sample: {
    url: '/models/sample.vrm',
    sdf: '/models/sample.face-sdf.png',
    credit: 'Sample avatar (pixiv Twist VRM Public License 1.0)',
  },
};

export function getModelSpec(key = 'sample') {
  return MODELS[key] || MODELS.sample;
}
