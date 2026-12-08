// VRM 0.0 / VRM 1.0 NormalizedRig adapter wrapping @pixiv/three-vrm.

import { createRigCore } from './rig-core.js';

export function createVrm1Adapter(vrm, gltf, deps = {}, modelSpec = null) {
  const { THREE, VRMUtils } = deps;
  const isVrm0 = vrm?.meta?.metaVersion === '0';

  if (gltf?.scene) {
    VRMUtils?.removeUnnecessaryVertices?.(gltf.scene);
    VRMUtils?.combineSkeletons?.(gltf.scene);
  }
  if (typeof VRMUtils?.rotateVRM0 === 'function') {
    VRMUtils.rotateVRM0(vrm);
  } else if (isVrm0 && vrm?.scene) {
    vrm.scene.rotation.y = Math.PI;
  }

  const joints = vrm.springBoneManager ? [...vrm.springBoneManager.joints] : [];
  const springSettings = [...new Set(joints.map((j) => j.settings).filter(Boolean))];
  for (const st of springSettings) {
    st.gravityPower = 0.12;
    st.dragForce = Math.min(0.7, (st.dragForce || 0) * 1.5 + 0.1);
  }

  const lookTargetObj = new THREE.Object3D();
  if (vrm.lookAt) {
    vrm.lookAt.target = lookTargetObj;
    vrm.lookAt.autoUpdate = true;
  }

  const rig = createRigCore({
    kind: 'vrm',
    root: vrm.scene,
    humanoid: vrm.humanoid,
    animations: gltf?.animations || vrm.animations || [],
    expressionManager: vrm.expressionManager || null,
    lookAt: vrm.lookAt || null,
    springBoneManager: vrm.springBoneManager || null,
    vrmTarget: vrm,
    isVrm0,
    modelSpec,
    deps,
    onUpdate(dt, windVec) {
      if (windVec && springSettings.length) {
        for (const st of springSettings) {
          st.gravityDir?.copy?.(windVec)?.normalize?.();
        }
      }
      vrm.update?.(dt);
    },
  });

  const baseSetExpression = rig.setExpression;
  rig.setExpression = (expr, lidClose = 0, blinkAmount = 0, lookTargetPos = null) => {
    if (lookTargetPos && vrm.lookAt) {
      lookTargetObj.position.copy(lookTargetPos);
      if (vrm.lookAt.target !== lookTargetObj && vrm.lookAt.target?.isObject3D) {
        vrm.lookAt.target.position.copy(lookTargetPos);
      }
    }
    baseSetExpression(expr, lidClose, blinkAmount, lookTargetPos);
  };

  return rig;
}
