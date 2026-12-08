// CharacterRigAdapter seam: loads VRM 0/1 into a single NormalizedRig contract.

import { createVrm1Adapter } from './vrm1-adapter.js';
import { computeHipsToHeadDist } from './rig-core.js';

export { computeHipsToHeadDist, createVrm1Adapter };

export async function loadRig(modelSpec, deps) {
  const { GLTFLoader, VRMLoaderPlugin, VRMAnimationLoaderPlugin } = deps;
  const loader = new GLTFLoader();
  if (VRMLoaderPlugin) loader.register((parser) => new VRMLoaderPlugin(parser));
  if (VRMAnimationLoaderPlugin) loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

  const gltf = await loader.loadAsync(modelSpec.url);
  if (gltf?.userData?.vrm) {
    return createVrm1Adapter(gltf.userData.vrm, gltf, deps, modelSpec);
  }
  throw new Error(`Expected VRM asset at ${modelSpec.url}`);
}
