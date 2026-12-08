// Shared NormalizedRig machinery for Vrm1Adapter and GltfRigAdapter.

import { headFrame } from '../headbasis.js';
import { MIXAMO_TO_VRM } from '../humanoid-map.js';

export const EXPR_KEYS = ['relaxed', 'sad', 'surprised', 'happy', 'neutral'];
export const EYE_LOOK_CLAMP_RAD = 0.22;

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function computeHipsToHeadDist(getBoneNode, THREE) {
  const hips = getBoneNode('hips', true) || getBoneNode('hips', false);
  const head = getBoneNode('head', true) || getBoneNode('head', false);
  if (!hips || !head) return 0.55;
  hips.updateWorldMatrix?.(true, false);
  head.updateWorldMatrix?.(true, false);
  const a = THREE ? new THREE.Vector3() : { x: 0, y: 0, z: 0 };
  const b = THREE ? new THREE.Vector3() : { x: 0, y: 0, z: 0 };
  if (typeof hips.getWorldPosition === 'function') hips.getWorldPosition(a);
  else Object.assign(a, hips.position || { x: 0, y: 0, z: 0 });
  if (typeof head.getWorldPosition === 'function') head.getWorldPosition(b);
  else Object.assign(b, head.position || { x: 0, y: 0, z: 0 });
  const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  return d > 1e-4 ? d : 0.55;
}

export function countMorphTargets(root) {
  let count = 0;
  root?.traverse?.((o) => {
    if (!o.isMesh) return;
    if (o.morphTargetDictionary) count += Object.keys(o.morphTargetDictionary).length;
    else if (Array.isArray(o.morphTargetInfluences)) count += o.morphTargetInfluences.length;
  });
  return count;
}

export function defaultCamOffset(modelSpec) {
  return Array.isArray(modelSpec?.camOffset) && modelSpec.camOffset.length === 3
    ? [...modelSpec.camOffset]
    : [0, 0, 0];
}

export function createRigCore({
  kind,
  root,
  humanoid,
  animations = [],
  expressionManager = null,
  lookAt = null,
  springBoneManager = null,
  vrmTarget = null,
  isVrm0 = false,
  modelSpec = null,
  deps = {},
  onUpdate = null,
}) {
  const { THREE, GLTFLoader, VRMAnimationLoaderPlugin, VRMUtils } = deps;
  const defaultHeadOffset = new THREE.Vector3(0, 0.075, -0.03);
  const baseRootQ = isVrm0
    ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
    : new THREE.Quaternion();

  const getBoneNode = (name, raw = false) => {
    if (!name) return null;
    const mapped = MIXAMO_TO_VRM[name] || name;
    if (raw) {
      return (
        humanoid?.getRawBoneNode?.(mapped) ||
        humanoid?.getRawBoneNode?.(name) ||
        root?.getObjectByName?.(name) ||
        null
      );
    }
    return (
      humanoid?.getNormalizedBoneNode?.(mapped) ||
      humanoid?.getNormalizedBoneNode?.(name) ||
      humanoid?.getRawBoneNode?.(mapped) ||
      root?.getObjectByName?.(name) ||
      null
    );
  };

  root?.updateMatrixWorld?.(true);
  const rawHead = getBoneNode('head', true) || root;
  const normHead = getBoneNode('head', false) || rawHead;
  const rawHeadRestQ = rawHead?.getWorldQuaternion
    ? rawHead.getWorldQuaternion(new THREE.Quaternion())
    : new THREE.Quaternion();
  const normHeadRestQ = normHead?.getWorldQuaternion
    ? normHead.getWorldQuaternion(new THREE.Quaternion())
    : new THREE.Quaternion();

  const hipsToHeadDist = computeHipsToHeadDist(getBoneNode, THREE);
  const morphCount = countMorphTargets(root);
  const camOffset = defaultCamOffset(modelSpec);

  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const tmpHq = new THREE.Quaternion();
  const tmpHp = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const posedBones = new Set();

  let mixer = null;
  let activeVrmaAction = null;
  let vrmaRequest = 0;

  const ensureMixer = () => {
    if (!mixer && root) mixer = new THREE.AnimationMixer(root);
    return mixer;
  };

  const rig = {
    kind,
    scene: root,
    root,
    humanoid,
    morphCount,
    hipsToHeadDist,
    camOffset,
    animations,
    springBoneManager,
    lookAt,
    expressionManager,
    blinkClose: 0,

    getBoneNode,

    headBasis(offset = defaultHeadOffset) {
      root?.updateMatrixWorld?.(true);
      const useRaw = humanoid?.autoUpdateHumanBones === false || normHead === rawHead;
      const node = useRaw ? rawHead : normHead;
      const restQ = useRaw ? rawHeadRestQ : normHeadRestQ;
      const worldQ = node?.getWorldQuaternion
        ? node.getWorldQuaternion(tmpHq)
        : tmpHq.identity();
      const worldPos = node?.getWorldPosition
        ? node.getWorldPosition(tmpHp)
        : tmpHp.set(0, 0, 0);
      return headFrame(THREE, { worldQ, restQ, worldPos, offset });
    },

    applyPose(poseOffsetsRad, rootEulerRad, alpha = 1) {
      const offsets = poseOffsetsRad || {};
      const k = clamp(alpha ?? 1, 0, 1);

      for (const boneName of posedBones) {
        if (Object.hasOwn(offsets, boneName)) continue;
        const node = getBoneNode(boneName, false);
        if (!node) continue;
        tmpQ.identity();
        node.quaternion.slerp(tmpQ, k);
      }

      for (const [boneName, r] of Object.entries(offsets)) {
        posedBones.add(boneName);
        const node = getBoneNode(boneName, false);
        if (!node || !Array.isArray(r)) continue;
        tmpQ.setFromEuler(tmpE.set(r[0] || 0, r[1] || 0, r[2] || 0, 'XYZ'));
        node.quaternion.slerp(tmpQ, k);
      }

      if (Array.isArray(rootEulerRad) && root) {
        tmpQ
          .setFromEuler(tmpE.set(rootEulerRad[0] || 0, rootEulerRad[1] || 0, rootEulerRad[2] || 0, 'XYZ'))
          .multiply(baseRootQ);
        root.quaternion.slerp(tmpQ, k);
      }
    },

    async playVrma(vrmaSource, opts = {}) {
      const request = ++vrmaRequest;
      const fadeSec = opts?.fadeSec ?? 0.2;
      const loop = opts?.loop !== false;

      if (vrmaSource == null || vrmaSource === '') {
        if (activeVrmaAction) {
          if (fadeSec > 0) activeVrmaAction.fadeOut(fadeSec);
          else activeVrmaAction.stop();
          activeVrmaAction = null;
        }
        return null;
      }

      try {
        if (!GLTFLoader) throw new Error('GLTFLoader dependency missing');
        const vrmaLoader = new GLTFLoader();
        const Plugin = VRMAnimationLoaderPlugin || deps.VRMAnimationLoaderPlugin;
        if (Plugin) vrmaLoader.register((parser) => new Plugin(parser));

        let gltf;
        if (typeof vrmaSource === 'string') {
          gltf = await vrmaLoader.loadAsync(vrmaSource);
        } else if (vrmaSource instanceof ArrayBuffer || ArrayBuffer.isView(vrmaSource)) {
          const buf = vrmaSource instanceof ArrayBuffer
            ? vrmaSource
            : vrmaSource.buffer.slice(vrmaSource.byteOffset, vrmaSource.byteOffset + vrmaSource.byteLength);
          gltf = await vrmaLoader.parseAsync(buf, '');
        } else {
          throw new Error('Unsupported VRMA source');
        }

        if (request !== vrmaRequest) return null;
        const vrmAnim = gltf?.userData?.vrmAnimations?.[0];
        let clip = null;
        if (vrmAnim) {
          const clipMaker = deps.createVRMAnimationClip;
          if (!clipMaker) throw new Error('createVRMAnimationClip dependency missing');
          const target = vrmTarget || {
            scene: root,
            humanoid,
            expressionManager,
            lookAt,
            meta: { metaVersion: isVrm0 ? '0' : '1' },
          };
          clip = clipMaker(vrmAnim, target);
        } else if (gltf?.animations?.length) {
          clip = gltf.animations[0];
        }

        if (!clip) throw new Error('No VRMAnimation or AnimationClip found in source');

        const mx = ensureMixer();
        const prev = activeVrmaAction;
        const action = mx.clipAction(clip);
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        action.clampWhenFinished = !loop;
        action.reset().play();
        if (prev && prev !== action) {
          if (fadeSec > 0) prev.crossFadeTo(action, fadeSec, false);
          else prev.stop();
        }
        activeVrmaAction = action;
        return action;
      } catch (err) {
        if (request === vrmaRequest) console.warn('[rig] playVrma failed:', err);
        return null;
      }
    },

    setExpression(expr, lidClose = 0, blinkAmount = 0, lookTargetPos = null) {
      const closed = clamp(Math.max(blinkAmount || 0, lidClose || 0), 0, 1);

      if (morphCount > 0 && expressionManager) {
        rig.blinkClose = 0;
        const src = expr || {};
        for (const name of EXPR_KEYS) {
          expressionManager.setValue(name, clamp(src[name] ?? 0, 0, 1));
        }
        for (const [k, v] of Object.entries(src)) {
          if (!EXPR_KEYS.includes(k)) expressionManager.setValue(k, clamp(v ?? 0, 0, 1));
        }
        expressionManager.setValue('blink', closed);
        return;
      }

      // Morphless fallback: drive shader uBlinkClose + bounded LeftEye/RightEye saccade
      rig.blinkClose = closed;
      const eyeL = getBoneNode('leftEye', false);
      const eyeR = getBoneNode('rightEye', false);
      if (!eyeL && !eyeR) return;

      let pitch = 0;
      let yaw = 0;
      if (lookTargetPos) {
        const frame = rig.headBasis();
        tmpDir.copy(lookTargetPos).sub(frame.center);
        if (tmpDir.lengthSq() > 1e-6) {
          tmpDir.normalize();
          const xLocal = tmpDir.dot(frame.right);
          const yLocal = tmpDir.dot(frame.up);
          const zLocal = Math.max(0.15, tmpDir.dot(frame.fwd));
          yaw = clamp(Math.atan2(xLocal, zLocal), -EYE_LOOK_CLAMP_RAD, EYE_LOOK_CLAMP_RAD);
          pitch = clamp(-Math.atan2(yLocal, zLocal), -EYE_LOOK_CLAMP_RAD, EYE_LOOK_CLAMP_RAD);
        }
      }
      tmpQ.setFromEuler(tmpE.set(pitch, yaw, 0, 'YXZ'));
      if (eyeL) eyeL.quaternion.copy(tmpQ);
      if (eyeR) eyeR.quaternion.copy(tmpQ);
    },

    update(dt = 0, windVec = null) {
      if (mixer && dt > 0) mixer.update(dt);
      if (onUpdate) onUpdate(dt, windVec);
    },

    dispose() {
      vrmaRequest++;
      if (activeVrmaAction) {
        activeVrmaAction.stop();
        activeVrmaAction = null;
      }
      if (mixer) {
        mixer.stopAllAction();
        if (root) mixer.uncacheRoot(root);
        mixer = null;
      }
      if (!root) return;
      if (typeof VRMUtils?.deepDispose === 'function') {
        VRMUtils.deepDispose(root);
        return;
      }
      root.traverse?.((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        for (const m of mats) {
          for (const v of Object.values(m)) {
            if (v && typeof v === 'object' && v.isTexture) v.dispose?.();
          }
          m.dispose?.();
        }
      });
    },
  };

  return rig;
}
