// Screen-space depth-offset hair shadow pass (FR-04, RF2, EC-04).
// Renders ONLY hair meshes into a half-res RGBA-packed depth buffer and projects lightDir
// onto the camera's true world screen axes (camRight, camUp) for roll-invariant shadow offsets.

/**
 * Create the HairDepthShadowPass renderer helper.
 */
export function createHairDepthPass(THREE, { scale = 0.5 } = {}) {
  const hairDepthRT = new THREE.WebGLRenderTarget(8, 8, {
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  hairDepthRT.texture.minFilter = THREE.NearestFilter;
  hairDepthRT.texture.magFilter = THREE.NearestFilter;
  hairDepthRT.texture.generateMipmaps = false;
  hairDepthRT.texture.colorSpace = THREE.NoColorSpace;

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    side: THREE.DoubleSide,
  });

  const uvOffset = new THREE.Vector2(0, 0);
  const _m = new THREE.Matrix4();
  const _camRight = new THREE.Vector3();
  const _camUp = new THREE.Vector3();
  const _L = new THREE.Vector3();
  const _prevClear = new THREE.Color();
  const _hiddenMeshes = [];
  let _cachedScene = null;
  let _cachedHairList = null;
  let _cachedNonHair = [];

  const api = {
    texture: hairDepthRT.texture,
    depthRes: new THREE.Vector2(hairDepthRT.width, hairDepthRT.height),
    uvOffset,
    lastMs: 0,
    hasHair: false,

    setSize(w, h) {
      const sw = Math.max(2, Math.round(w * scale));
      const sh = Math.max(2, Math.round(h * scale));
      if (hairDepthRT.width !== sw || hairDepthRT.height !== sh) {
        hairDepthRT.setSize(sw, sh);
      }
      api.depthRes.set(sw, sh);
    },

    computeUvOffset(cam, headDist, lightDir, shadowOffset = [0.022, 0.032], viewportRes = null) {
      cam.updateMatrixWorld(true);
      _m.copy(cam.matrixWorld);
      _camRight.setFromMatrixColumn(_m, 0).normalize();
      _camUp.setFromMatrixColumn(_m, 1).normalize();

      if (Array.isArray(lightDir)) _L.set(lightDir[0], lightDir[1], lightDir[2]).normalize();
      else _L.copy(lightDir).normalize();

      const lx = _L.dot(_camRight);
      const ly = _L.dot(_camUp);

      const fovRad = THREE.MathUtils.degToRad(cam.fov || 20);
      const viewHalfH = Math.max(headDist || 1.5, 0.3) * Math.tan(fovRad * 0.5);
      const distScale = Math.min(2.5, Math.max(0.15, 0.45 / Math.max(viewHalfH, 0.05)));
      const aspect = viewportRes && viewportRes.y > 0
        ? viewportRes.x / viewportRes.y
        : (cam.aspect || 16 / 9);

      const ox = shadowOffset?.[0] ?? 0.022;
      const oy = shadowOffset?.[1] ?? 0.032;
      uvOffset.set((lx * ox * distScale) / Math.max(aspect, 0.5), ly * oy * distScale);
      return uvOffset;
    },

    render(renderer, scene, hairMeshes, cam, headBasis, headDist, lightDir, viewportRes, shadowOffset, nonHairMeshes = null) {
      const t0 = performance.now();
      const vw = viewportRes?.x ?? 8;
      const vh = viewportRes?.y ?? 8;
      api.setSize(vw, vh);
      api.computeUvOffset(cam, headDist, lightDir, shadowOffset, viewportRes);

      const hairList = Array.isArray(hairMeshes) ? hairMeshes : [];
      let anyHairVisible = false;
      for (let i = 0; i < hairList.length; i++) {
        if (hairList[i] && hairList[i].visible) { anyHairVisible = true; break; }
      }

      const prevTarget = renderer.getRenderTarget();
      const prevOverride = scene.overrideMaterial;
      renderer.getClearColor(_prevClear);
      const prevAlpha = renderer.getClearAlpha();

      if (!anyHairVisible) {
        api.hasHair = false;
        try {
          renderer.setRenderTarget(hairDepthRT);
          renderer.setClearColor(0xffffff, 1);
          renderer.clear(true, true, false);
        } finally {
          renderer.setRenderTarget(prevTarget);
          renderer.setClearColor(_prevClear, prevAlpha);
        }
        api.lastMs = performance.now() - t0;
        return;
      }

      api.hasHair = true;
      let candidates = nonHairMeshes;
      if (!candidates) {
        if (_cachedScene !== scene || _cachedHairList !== hairList) {
          _cachedScene = scene;
          _cachedHairList = hairList;
          _cachedNonHair = [];
          scene.traverse((o) => {
            if (o.isMesh && !hairList.includes(o)) _cachedNonHair.push(o);
          });
        }
        candidates = _cachedNonHair;
      }

      _hiddenMeshes.length = 0;
      for (let i = 0; i < candidates.length; i++) {
        const m = candidates[i];
        if (m && m.visible) {
          _hiddenMeshes.push(m);
          m.visible = false;
        }
      }

      try {
        scene.overrideMaterial = depthMat;
        renderer.setRenderTarget(hairDepthRT);
        renderer.setClearColor(0xffffff, 1);
        renderer.clear(true, true, false);
        renderer.render(scene, cam);
      } finally {
        scene.overrideMaterial = prevOverride;
        for (let i = 0; i < _hiddenMeshes.length; i++) {
          _hiddenMeshes[i].visible = true;
        }
        _hiddenMeshes.length = 0;
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(_prevClear, prevAlpha);
      }
      api.lastMs = performance.now() - t0;
    },

    dispose() {
      hairDepthRT.dispose();
      depthMat.dispose();
    },
  };

  return api;
}
