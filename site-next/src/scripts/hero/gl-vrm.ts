import {
  AlwaysStencilFunc,
  AmbientLight,
  AnimationMixer,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  ClampToEdgeWrapping,
  Clock,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  EqualStencilFunc,
  Euler,
  KeepStencilOp,
  LinearFilter,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  NearestFilter,
  NoColorSpace,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  ReplaceStencilOp,
  RGBADepthPacking,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { createEyeLifeController } from './eye-life';
import { createMp3RigProps } from './mp3-prop';
import { createPoseMotionController } from './pose-motion';

const THREE = {
  AlwaysStencilFunc,
  AmbientLight,
  AnimationMixer,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  ClampToEdgeWrapping,
  Clock,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  EqualStencilFunc,
  Euler,
  KeepStencilOp,
  LinearFilter,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  NearestFilter,
  NoColorSpace,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  ReplaceStencilOp,
  RGBADepthPacking,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} as const;
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { roleOf, subOf, hairLayerHint } from './roles.js';
import { applyFaceShell } from './faceshell.js';
import { faceThreshold } from './sdf.js';
import { outlineWidthPx, makeOutlineMat, outlineTintForRole, setOutlineColor } from './outline.js';
import { PROFILES } from './shader/profiles.js';
import { classifyHairStrata } from './shader/hair-stratum.js';
import { createHairDepthPass } from './shader/hair-depth-pass.js';
import { createShaderProfileEngine } from './shader/profile-engine.js';
import { loadRig } from './rig/adapter.js';
import { SLAB_SPECS, slabModeCode, defaultLayerMask, type LayerMask } from '../slab-shadow';
import { isReducedMotion } from '../layout-config';
import { resolveMsaaSamples, resolveStencilCutoutPass } from './stencil-cutout';

function parseHexRgb(h: string): [number, number, number] {
  return [
    parseInt(h.slice(1, 3), 16) / 255,
    parseInt(h.slice(3, 5), 16) / 255,
    parseInt(h.slice(5, 7), 16) / 255,
  ];
}

function rawColor(h: string): THREE.Color {
  const [r, g, b] = parseHexRgb(h);
  return new THREE.Color().setRGB(r, g, b);
}

function createWaterGradientTarget(): { texture: THREE.DataTexture; update(t: number): void; dispose(): void } {
  const w = 64;
  const h = 64;
  const data = new Uint8Array(w * h * 4);
  const stops: [number, [number, number, number]][] = [
    [0.0, [3, 10, 42]],
    [0.2, [6, 26, 110]],
    [0.45, [10, 43, 176]],
    [0.78, [11, 77, 224]],
    [1.0, [26, 140, 255]],
  ];
  const baseRow = new Uint8Array(h * 3);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    const f = Math.min(1, Math.max(0, (t - t0) / Math.max(t1 - t0, 1e-6)));
    baseRow[y * 3] = Math.round(c0[0] + (c1[0] - c0[0]) * f);
    baseRow[y * 3 + 1] = Math.round(c0[1] + (c1[1] - c0[1]) * f);
    baseRow[y * 3 + 2] = Math.round(c0[2] + (c1[2] - c0[2]) * f);
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.NoColorSpace;

  let lastStep = -1;
  function update(t: number) {
    const step = Math.floor(t * 6 + 1e-4);
    if (step === lastStep) return;
    lastStep = step;
    const ts = step / 6;
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const br = baseRow[y * 3];
      const bg = baseRow[y * 3 + 1];
      const bb = baseRow[y * 3 + 2];
      const bandMask = v > 0.56 ? Math.min(1, (v - 0.56) / 0.25) : 0;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const w1 = Math.sin(u * 12.566 + ts * 1.1 + Math.sin(v * 9.0 - ts * 0.8));
        const w2 = Math.cos(u * 18.849 - ts * 1.4 + v * 11.0);
        const caustic = Math.max(0, w1 * w2);
        const glint = caustic > 0.55 ? (caustic - 0.55) / 0.45 : 0;
        const c1 = glint * (0.28 + 0.42 * bandMask);
        const c2 = caustic * 0.16 * (0.35 + 0.65 * v);
        const off = (y * w + x) * 4;
        data[off] = Math.min(255, Math.round(br + c1 * 156 + c2 * 98));
        data[off + 1] = Math.min(255, Math.round(bg + c1 * 245 + c2 * 230));
        data[off + 2] = Math.min(255, Math.round(bb + c1 * 255 + c2 * 255));
        data[off + 3] = 255;
      }
    }
    texture.needsUpdate = true;
  }

  update(0);
  return {
    texture,
    update,
    dispose() {
      texture.dispose();
    },
  };
}

export interface GlVrmHandle {
  applyPreset(nextPreset: any): void;
  setLayerMask(mask: Partial<LayerMask>): void;
  getLayerMask(): LayerMask;
  setTimeScale(scale: number): void;
  getTimeScale(): number;
  setMusicInteraction?(opts: { active: boolean; playing: boolean; energy?: number; bass?: number; propVisible?: boolean }): void;
  stepFrame(dtSec?: number): void;
  getPreset(): any;
  destroy(): void;
}

export async function mountGlVrm(
  canvas: HTMLCanvasElement,
  vrmUrl: string,
  sdfUrl: string | undefined,
  initialPreset: any,
  isCancelled?: () => boolean,
  onContextEvent?: (lost: boolean) => void,
): Promise<GlVrmHandle | null> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.autoClear = false;

  const glCtx = renderer.getContext();
  const dbgExt = glCtx.getExtension('WEBGL_debug_renderer_info');
  const glRendererStr = dbgExt ? String(glCtx.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(glRendererStr);
  if (isSoftwareGl) renderer.setPixelRatio(1);

  const res = new THREE.Vector2(8, 8);
  const maxSamples = renderer.capabilities.isWebGL2
    ? Number(glCtx.getParameter((glCtx as WebGL2RenderingContext).MAX_SAMPLES) || 0)
    : 0;
  const charRT = new THREE.WebGLRenderTarget(8, 8, {
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    samples: resolveMsaaSamples(maxSamples, isSoftwareGl),
    stencilBuffer: true,
  });
  const waterRT = createWaterGradientTarget();
  const hairDepthPass = createHairDepthPass(THREE, { scale: 0.5 });
  const profileEngine = createShaderProfileEngine(THREE, { waterRT, hairDepthPass });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(initialPreset?.camera?.fovDeg ?? 20, 1, 0.05, 50);
  const LIGHT_DIR = new THREE.Vector3(0.55, -0.35, 0.76).normalize();
  scene.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.copy(LIGHT_DIR);
  scene.add(sun);
  const lookTarget = new THREE.Object3D();
  scene.add(lookTarget);

  const rig = await loadRig(
    { url: vrmUrl, sdf: sdfUrl },
    { THREE, GLTFLoader, VRMLoaderPlugin, VRMUtils },
  );
  if (isCancelled?.()) {
    rig.dispose();
    charRT.dispose();
    waterRT.dispose();
    hairDepthPass.dispose?.();
    renderer.dispose();
    return null;
  }
  scene.add(rig.root);

  // Reusable tarot card prop attached once to rightHand / root (0 per-hop allocations)
  const tarotGeo = new BoxGeometry(0.095, 0.145, 0.006);
  const tarotMat = new MeshBasicMaterial({ color: 0x0a2bb0 });
  const tarotMesh = new Mesh(tarotGeo, tarotMat);
  tarotMesh.name = 'tarot-card-prop';
  tarotMesh.visible = false;
  const rightHand = rig.getBoneNode('rightHand', false) || rig.getBoneNode('chest', false) || rig.root;
  tarotMesh.position.set(0.03, 0.07, 0.04);
  tarotMesh.rotation.set(0.18, 0.32, -0.18);
  rightHand.add(tarotMesh);

  const HEAD_OFFSET = new THREE.Vector3(0, 0.075, -0.03);
  rig.root.updateMatrixWorld(true);
  const restHeadCenter = rig.headBasis(HEAD_OFFSET).center.clone();

  const charMats: THREE.ShaderMaterial[] = [];
  const outlineMeshes: THREE.SkinnedMesh[] = [];
  const hairMeshes: THREE.Mesh[] = [];
  const nonHairMeshes: THREE.Mesh[] = [];
  const outlines: [THREE.SkinnedMesh, string, any][] = [];

  const _vp = new THREE.Vector3();
  const _vn = new THREE.Vector3();
  const _nMat = new THREE.Matrix3();

  rig.scene.traverse((o: any) => {
    if (!o.isMesh || o === tarotMesh) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const src = mats.find((m: any) => !m?.isOutline) || mats[0];
    const name = (src?.name || '').replace(/ \(.*\)$/, '');
    const role = roleOf(name);
    const sub = role === 'TEX' ? subOf(name) : 0;
    const hHint = role === 'HAIR' ? hairLayerHint(name) : 'auto';
    const transparent = role === 'TEX' && (src?.transparent || /Eye|Brow|line|Mouth|Highlight/i.test(name));
    o.userData.role = role;

    if (role === 'HAIR') {
      hairMeshes.push(o);
      if (!o.geometry.attributes.aHairInner) {
        const posAttr = o.geometry.attributes.position;
        const norAttr = o.geometry.attributes.normal;
        if (posAttr && norAttr) {
          _nMat.getNormalMatrix(o.matrixWorld);
          const P = new Float32Array(posAttr.count * 3);
          const N = new Float32Array(posAttr.count * 3);
          for (let i = 0; i < posAttr.count; i++) {
            _vp.fromBufferAttribute(posAttr, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3);
            _vn.fromBufferAttribute(norAttr, i).applyMatrix3(_nMat).normalize().toArray(N, i * 3);
          }
          const strata = classifyHairStrata({
            materialName: name,
            positions: P,
            normals: N,
            colors: o.geometry.attributes.color?.array,
            headCenter: [restHeadCenter.x, restHeadCenter.y, restHeadCenter.z],
            headFwd: [0, 0, 1],
            headRadius: 0.12,
          });
          o.geometry.setAttribute('aHairInner', new THREE.BufferAttribute(strata, 1));
        }
      }
    } else {
      nonHairMeshes.push(o);
    }

    const mat = profileEngine.makeCharMat({
      role,
      map: src?.map || null,
      transparent,
      sub,
      hairHint: hHint,
    });
    o.material = mat;
    charMats.push(mat);
    o.renderOrder = transparent ? 2 : 0;
    if (role !== 'TEX' && o.isSkinnedMesh) outlines.push([o, role, src]);
  });

  for (const [o, role, src] of outlines) {
    const h = new THREE.SkinnedMesh(
      o.geometry,
      makeOutlineMat(THREE, {
        widthPx: outlineWidthPx(role, src?.outlineWidthFactor),
        widthTex: src?.outlineWidthMultiplyTexture || null,
        color: outlineTintForRole(role),
        res,
        baseVert: profileEngine.baseVert,
        role,
      }),
    );
    h.userData.outlineRole = role;
    h.userData.baseWidthPx = (h.material as THREE.ShaderMaterial).uniforms.width.value;
    h.bind(o.skeleton, o.bindMatrix);
    h.morphTargetInfluences = o.morphTargetInfluences;
    h.morphTargetDictionary = o.morphTargetDictionary;
    h.frustumCulled = false;
    h.renderOrder = -1;
    h.position.copy(o.position);
    h.quaternion.copy(o.quaternion);
    h.scale.copy(o.scale);
    o.parent?.add(h);
    outlineMeshes.push(h);
  }

  const yieldTask = () => new Promise<void>((r) => setTimeout(r, 0));
  const waitVtIdle = async () => {
    while (
      !isCancelled?.() &&
      (Boolean((window as any).__vtPending) || document.documentElement.hasAttribute('data-vt'))
    ) {
      await new Promise<void>((r) => setTimeout(r, 50));
    }
  };
  await yieldTask();
  if (isCancelled?.()) {
    rig.dispose();
    charRT.dispose();
    waterRT.dispose();
    hairDepthPass.dispose?.();
    renderer.dispose();
    return null;
  }

  const clonePass = (o: any, passNo: number) => {
    const m = profileEngine.clonePassMat(o.material, passNo);
    const passSpec = resolveStencilCutoutPass(passNo === 1 ? 'write-mask' : 'inside-mask', 1);
    m.stencilWrite = passSpec.stencilWrite;
    m.stencilRef = passSpec.stencilRef;
    m.stencilFunc = passSpec.stencilFunc;
    m.stencilZPass = passSpec.stencilZPass;
    m.colorWrite = passSpec.colorWrite;
    m.depthWrite = passSpec.depthWrite;
    m.depthTest = passSpec.depthTest;
    if (passNo !== 1) m.transparent = true;
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, m) : new THREE.Mesh(o.geometry, m);
    if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
    c.morphTargetInfluences = o.morphTargetInfluences;
    c.morphTargetDictionary = o.morphTargetDictionary;
    c.frustumCulled = false;
    c.renderOrder = passNo === 1 ? 5 : 10;
    c.position.copy(o.position);
    c.quaternion.copy(o.quaternion);
    c.scale.copy(o.scale);
    o.parent?.add(c);
    charMats.push(m);
  };

  const bodies: any[] = [];
  rig.scene.traverse((o: any) => {
    if (o.isMesh && charMats.includes(o.material)) bodies.push(o);
  });
  for (const o of bodies) {
    const role = o.userData.role;
    const sub = o.material.uniforms.uSub.value;
    if (role === 'HAIR') clonePass(o, 1);
    if (role === 'TEX' && (sub === 1 || sub === 2)) clonePass(o, 2);
  }

  const headBone = rig.getBoneNode('head', true);
  rig.scene.traverse((o: any) => {
    if (o.isSkinnedMesh && o.userData.role === 'FACE' && headBone) {
      applyFaceShell(THREE, o, headBone);
    }
  });

  // Procedural 3D MP3 player + headphones attached after toon/face passes so metallic shader stays crisp
  const mp3Props = createMp3RigProps(rig);
  const eyeLife = createEyeLifeController();
  const poseMotion = createPoseMotionController();
  let musicState = { active: false, playing: false, energy: 0, bass: 0, propVisible: false };

  if (sdfUrl) {
    const tex = await new THREE.TextureLoader().loadAsync(sdfUrl);
    tex.flipY = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    for (const m of charMats) {
      m.uniforms.faceSdf.value = tex;
      m.uniforms.useSdf.value = 1;
    }
  }

  // Compositor shader: foreground slab mask, character ghosting, 2-slot reusable motion afterimage
  const compMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D chr;
      uniform vec2 ghostOff;
      uniform float ghostOp;
      uniform float heroAlpha;
      uniform vec3 shadowColor;
      uniform float isMobile;
      uniform int slabMode;
      uniform float aspect;
      uniform float afterimageAmt;
      uniform vec3 lutTint;
      uniform float lutStrength;

      float maskInSlab(vec2 uv) {
        if (slabMode == 0) return 0.0;
        if (slabMode == 1) {
          float edge = mix(isMobile > 0.5 ? 0.14 : 0.18, isMobile > 0.5 ? 0.32 : 0.44, uv.y);
          return step(uv.x, edge);
        }
        if (slabMode == 2) {
          float edge = mix(0.40, 0.84, uv.y);
          return step(edge, uv.x);
        }
        if (slabMode == 3) {
          vec2 c = vec2(0.74, 0.62);
          vec2 d = (uv - c) * vec2(aspect, 1.0);
          return 1.0 - smoothstep(0.47, 0.49, length(d));
        }
        if (slabMode == 4) {
          return step(uv.y, 0.22);
        }
        return 0.0;
      }

      void main() {
        vec4 c = texture2D(chr, vUv);
        vec3 straightRgb = c.a > 0.0001 ? clamp(c.rgb / c.a, 0.0, 1.0) : vec3(0.0);
        float cA = c.a * heroAlpha;
        float inSlab = maskInSlab(vUv);
        float g = texture2D(chr, vUv - ghostOff).a * (1.0 - cA) * inSlab;
        float ga = g * ghostOp;

        // Reusable 2-layer motion afterimage (HeroBlur Prev1/Prev2) on route/pose swap
        vec4 af1 = texture2D(chr, vUv - vec2(0.078, 0.0)) * 0.5 * afterimageAmt;
        vec4 af2 = texture2D(chr, vUv - vec2(0.156, 0.0)) * 0.25 * afterimageAmt;
        float afA = clamp(af1.a + af2.a, 0.0, 0.65) * (1.0 - cA);
        vec3 afCol = vec3(0.49, 0.96, 1.0);

        vec3 rgb = straightRgb * cA + shadowColor * ga * (1.0 - cA) + afCol * afA;
        rgb = mix(rgb, rgb * lutTint + lutTint * 0.05 * cA, lutStrength * cA);
        float a = clamp(cA + ga * (1.0 - cA) + afA, 0.0, 1.0);
        gl_FragColor = vec4(rgb, a);
      }
    `,
    transparent: false,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      chr: { value: charRT.texture },
      ghostOff: { value: new THREE.Vector2(-0.025, 0.02) },
      ghostOp: { value: 0.5 },
      heroAlpha: { value: 1.0 },
      shadowColor: { value: rawColor('#B4BFD6') },
      isMobile: { value: window.innerWidth <= 760 ? 1 : 0 },
      slabMode: { value: 1 },
      aspect: { value: 16 / 9 },
      afterimageAmt: { value: 0 },
      lutTint: { value: new THREE.Color(1, 1, 1) },
      lutStrength: { value: 0.0 },
    },
  });
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const compScene = new THREE.Scene();
  const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
  quadMesh.frustumCulled = false;
  compScene.add(quadMesh);

  let currentPreset = structuredClone(initialPreset);
  let faceThresholdOffset = 0;
  let layerMask: LayerMask = defaultLayerMask();
  let timeScale = 1.0;
  let afterimageDecay = 0;
  let poseCam = {
    bone: 'head',
    dist: 2.95 * 0.48,
    shift: [-0.275, 0.04],
    fov: 20,
    yaw: THREE.MathUtils.degToRad(24),
    pitch: THREE.MathUtils.degToRad(2),
    roll: THREE.MathUtils.degToRad(-4),
  };
  let poseBones: Record<string, number[]> = {};
  let poseRoot: number[] = [0, 0, 0];
  let poseExpr: Record<string, number> = {};
  let poseLid = 0;

  function applyLookdevAndOutlines(preset: any) {
    const profileId = preset?.shaderProfile ?? 'p3r-closeup-soft';
    const lookdev = preset?.lookdev ?? null;
    const activeId = profileEngine.applyProfile(profileId, lookdev);
    profileEngine.uniforms.facePaint.value = 1;
    const cfg = (PROFILES as Record<string, any>)[activeId] ?? PROFILES['p3r-closeup-soft'];
    const clothCol = lookdev?.outlines?.clothInkColor ?? cfg.clothInkColor;
    const featCol = lookdev?.outlines?.featureInkColor ?? cfg.featureInkColor;
    for (const h of outlineMeshes) {
      h.visible = layerMask.outlines;
      const r = h.userData.outlineRole;
      if (!r) continue;
      const hairOutlineCol = activeId === 'lookdev-solid' ? clothCol : '#0A1A6E';
      const tint = r === 'HAIR' ? hairOutlineCol : (r === 'TEX' || r === 'INK' || r === 'FACE') ? featCol : clothCol;
      setOutlineColor(h.material, tint);
      (h.material as THREE.ShaderMaterial).uniforms.width.value =
        (h.userData.baseWidthPx ?? 1.4) * (lookdev?.outlines?.baseWidthPx ?? 1.4) / 1.4;
    }
    faceThresholdOffset = (lookdev?.face?.sdfThreshold ?? 0.5) - 0.5;
  }

  function applyCameraPreset(camCfg: any, charMode: string) {
    const def = camCfg ?? {
      anchorBone: 'head',
      distInHeadUnits: 2.55,
      fovDeg: 20,
      shiftViewport: [-0.30, -0.05],
      yawDeg: 20,
      pitchDeg: 0,
      rollDeg: 0,
    };
    const isMini = charMode === 'mini-fall';
    poseCam = {
      bone: isMini ? 'chest' : (def.anchorBone ?? 'head'),
      dist: (isMini ? Math.max(def.distInHeadUnits ?? 5.5, 6.2) : (def.distInHeadUnits ?? 2.55)) * 0.48,
      shift: isMini ? (def.shiftViewport ?? [0, -0.34]) : (def.shiftViewport ?? [-0.30, -0.05]),
      fov: def.fovDeg ?? 20,
      yaw: THREE.MathUtils.degToRad(def.yawDeg ?? 20),
      pitch: THREE.MathUtils.degToRad(def.pitchDeg ?? 0),
      roll: THREE.MathUtils.degToRad(def.rollDeg ?? 0),
    };
  }

  const windVec = new THREE.Vector3(-0.35, -0.92, 0).normalize();
  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = isReducedMotion(undefined, mql.matches);

  function applyPreset(nextPreset: any) {
    const prevScene = currentPreset?.sceneId;
    currentPreset = structuredClone(nextPreset);
    const sceneId = currentPreset?.sceneId ?? 'main';
    const charMode = currentPreset?.characterMode ?? 'hero';
    const shadowCfg = currentPreset?.lookdev?.silhouetteShadow;
    const slabMode = SLAB_SPECS[sceneId]?.maskMode ?? 'none';

    applyLookdevAndOutlines(currentPreset);
    applyCameraPreset(currentPreset?.camera, charMode);

    const ghostMode = charMode === 'ghost';
    const ghostAlpha = Math.min(0.4, Math.max(0.15, currentPreset?.ghostAlpha ?? 0.36));
    compMat.uniforms.heroAlpha.value = layerMask.hero ? (ghostMode ? ghostAlpha : 1.0) : 0.0;
    compMat.uniforms.ghostOff.value.fromArray(shadowCfg?.offsetViewport ?? [-0.025, 0.02]);
    compMat.uniforms.ghostOp.value = (!layerMask.silhouetteShadow || ghostMode || shadowCfg?.enabled === false) ? 0.0 : 0.5;
    compMat.uniforms.shadowColor.value.copy(shadowCfg?.color ? rawColor(shadowCfg.color) : rawColor('#B4BFD6'));
    compMat.uniforms.slabMode.value = layerMask.slab ? slabModeCode(slabMode) : 0;

    const activeProps: string[] = Array.isArray(currentPreset?.props?.active) ? currentPreset.props.active : [];
    tarotMesh.visible = activeProps.includes('tarot-card');
    const mp3Active = activeProps.includes('mp3-player') || (musicState.active && musicState.propVisible);
    mp3Props.setState({ visible: mp3Active, playing: musicState.playing, beat: musicState.bass });

    // Subtle P3R-style per-route LUT tint shift on hero pass
    const LUT_TINTS: Record<string, [string, number]> = {
      main: ['#FFFFFF', 0.0],
      journal: ['#D7ECFF', 0.14],
      projects: ['#C2F2FF', 0.16],
      portfolio: ['#CCE5FF', 0.12],
      music: ['#9FE4FF', 0.20],
      lounge: ['#98C4FF', 0.22],
      about: ['#D8F0FF', 0.12],
      archive: ['#B5D1EE', 0.20],
      contact: ['#C8EAFF', 0.14],
      config: ['#BBE3FF', 0.18],
    };
    const [lutHex, lutAmt] = LUT_TINTS[sceneId] ?? ['#FFFFFF', 0.0];
    compMat.uniforms.lutTint.value.copy(rawColor(lutHex));
    compMat.uniforms.lutStrength.value = lutAmt;

    poseBones = currentPreset?.pose?.boneOffsetsRad ?? {};
    poseRoot = currentPreset?.pose?.rootEulerRad ?? [0, 0, 0];
    poseExpr = currentPreset?.pose?.expression ?? {};
    poseLid = currentPreset?.pose?.lidClose ?? 0;

    const snapPose = !prevScene || prevScene === sceneId || reduce;
    poseMotion.setTarget(poseBones, poseRoot, snapPose);
    rig.applyPose(poseBones, poseRoot, 1);
    if (!prevScene || prevScene !== sceneId) {
      rig.springBoneManager?.reset();
      for (let i = 0; i < 6; i++) rig.update(1 / 30, windVec);
    }

    if (prevScene && prevScene !== sceneId && !reduce) {
      afterimageDecay = 1.0;
    }
    renderStep(0, false);
  }

  const _v = new THREE.Vector3();
  const _r = new THREE.Vector3();
  const _u = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _tgt = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _upY = new THREE.Vector3(0, 1, 0);

  function updateCamera() {
    if (camera.fov !== poseCam.fov) {
      camera.fov = poseCam.fov;
      camera.updateProjectionMatrix();
    }
    const node = rig.getBoneNode(poseCam.bone) || rig.getBoneNode('head');
    if (node) node.getWorldPosition(_v);
    _v.x += rig.camOffset[0] || 0;
    _v.y += rig.camOffset[1] || 0;
    _v.z += rig.camOffset[2] || 0;

    const isMobile = window.innerWidth <= 760;
    const isTablet = !isMobile && window.innerWidth <= 1024;
    const distScale = isMobile ? 1.62 : isTablet ? 1.22 : 1.0;
    const dist = poseCam.dist * (rig.hipsToHeadDist / 0.48) * distScale;
    _d.set(
      Math.sin(poseCam.yaw) * Math.cos(poseCam.pitch),
      Math.sin(poseCam.pitch),
      Math.cos(poseCam.yaw) * Math.cos(poseCam.pitch),
    ).normalize();
    _pos.copy(_v).addScaledVector(_d, dist);
    _r.crossVectors(_upY, _d).normalize();
    _u.crossVectors(_d, _r).normalize();

    const sceneId = currentPreset?.sceneId ?? 'main';
    const shiftX = sceneId === 'main' ? (isMobile ? -0.30 : isTablet ? -0.28 : poseCam.shift[0]) : poseCam.shift[0];
    const shiftY = sceneId === 'main' ? (isMobile ? 0.02 : isTablet ? -0.02 : poseCam.shift[1]) : poseCam.shift[1];
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    _tgt.copy(_v)
      .addScaledVector(_r, -shiftX * viewH * camera.aspect)
      .addScaledVector(_u, -shiftY * viewH);
    _pos
      .addScaledVector(_r, -shiftX * viewH * camera.aspect)
      .addScaledVector(_u, -shiftY * viewH);
    _up.copy(_u).applyAxisAngle(_d, poseCam.roll);

    camera.position.copy(_pos);
    camera.up.copy(_up);
    camera.lookAt(_tgt);
    camera.updateMatrixWorld(true);
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, rect.width);
    const h = Math.max(2, rect.height);
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(res);
    charRT.setSize(res.x, res.y);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clearColor();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    compMat.uniforms.isMobile.value = window.innerWidth <= 760 ? 1 : 0;
    compMat.uniforms.aspect.value = w / h;
  }

  layout();
  const onResize = () => requestAnimationFrame(layout);
  addEventListener('resize', onResize);

  const headC = new THREE.Vector3();
  const headUp = new THREE.Vector3(0, 1, 0);
  const headRight = new THREE.Vector3(1, 0, 0);
  const headFwd = new THREE.Vector3(0, 0, 1);
  const zeroUvOffset = new THREE.Vector2(0, 0);
  const emptyHairDepthPass = {
    texture: hairDepthPass.texture,
    hasHair: false,
    uvOffset: zeroUvOffset,
    depthRes: res,
  };
  let lastFlip: boolean | undefined;
  let frameCount = 0;

  function syncShaderFrame() {
    const f = rig.headBasis(HEAD_OFFSET);
    headC.copy(f.center);
    headUp.copy(f.up);
    headRight.copy(f.right);
    headFwd.copy(f.fwd);

    const ft = faceThreshold(
      [LIGHT_DIR.dot(headRight), LIGHT_DIR.dot(headUp), LIGHT_DIR.dot(headFwd)],
      lastFlip,
    );
    lastFlip = ft.flip;
    profileEngine.uniforms.faceT.value = THREE.MathUtils.clamp(ft.t + faceThresholdOffset, 0, 1);
    profileEngine.uniforms.faceFlip.value = ft.flip ? 1 : 0;

    const headDist = camera.position.distanceTo(headC);
    const basis = { center: headC, up: headUp, right: headRight, fwd: headFwd };
    if (layerMask.hairDepth && (frameCount++ % 3) === 0) {
      hairDepthPass.render(
        renderer,
        scene,
        hairMeshes,
        camera,
        basis,
        headDist,
        LIGHT_DIR,
        res,
        profileEngine.getShadowOffset(),
        nonHairMeshes,
      );
    }
    profileEngine.updateFrame({
      cam: camera,
      headBasis: basis,
      lightDir: LIGHT_DIR,
      res,
      hairDepthPass: layerMask.hairDepth ? hairDepthPass : emptyHairDepthPass,
      blinkClose: rig.blinkClose,
    });
  }

  const clock = new THREE.Clock();
  let t = 0;
  let raf = 0;
  let destroyed = false;
  let contextLost = false;
  let slowFpsStreak = 0;

  function renderStep(dt: number, animate: boolean) {
    if (destroyed || contextLost) return;
    if (animate && dt > 0) {
      t += dt;
      rig.root.position.set(Math.sin(t * 0.6) * 0.015, Math.sin(t * 0.9) * 0.022, 0);
      afterimageDecay = Math.max(0, afterimageDecay - dt * 5.0);
    }
    const posed = poseMotion.evaluate(t, animate && dt > 0 ? dt : 0, {
      reduce,
      musicActive: musicState.active,
      musicPlaying: musicState.playing,
      bass: musicState.bass,
      energy: musicState.energy,
    });
    rig.applyPose(posed.bones, posed.root, 1);
    rig.root.updateMatrixWorld(true);
    updateCamera();

    const eyeSt = eyeLife.step(animate && dt > 0 ? dt : 0, reduce);
    if (animate && dt > 0) {
      windVec.set(-0.35 + Math.sin(t * 0.35) * 0.08, -0.92, Math.sin(t * 0.27) * 0.06).normalize();
    }
    lookTarget.position.set(
      camera.position.x + eyeSt.saccade[1] * 2.2,
      camera.position.y + eyeSt.saccade[2] * 2.2,
      camera.position.z,
    );

    const activeProps: string[] = Array.isArray(currentPreset?.props?.active) ? currentPreset.props.active : [];
    const showMp3 = activeProps.includes('mp3-player') || (musicState.active && musicState.propVisible);
    mp3Props.setState({ visible: showMp3, playing: musicState.playing, beat: musicState.bass });

    rig.setExpression(poseExpr, poseLid, eyeSt.blinkClose, lookTarget.position);
    rig.update(animate ? dt : 0, windVec);

    waterRT.update(t);
    rig.root.updateMatrixWorld(true);
    syncShaderFrame();

    renderer.setRenderTarget(charRT);
    const sceneId = currentPreset?.sceneId ?? 'main';
    if (sceneId === 'main') {
      const scissorFrac = window.innerWidth > 1024 ? 0.48 : 0.55;
      const scissorW = Math.min(res.x, Math.ceil(res.x * scissorFrac));
      renderer.setScissor(0, 0, scissorW, res.y);
      renderer.setScissorTest(true);
    } else {
      renderer.setScissorTest(false);
    }
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (layerMask.hero) {
      renderer.render(scene, camera);
    }

    compMat.uniforms.afterimageAmt.value = (reduce || slowFpsStreak > 8) ? 0 : afterimageDecay;
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.clearColor();
    renderer.render(compScene, orthoCam);
  }

  if (isCancelled?.()) {
    removeEventListener('resize', onResize);
    tarotGeo.dispose();
    tarotMat.dispose();
    mp3Props.dispose();
    charRT.dispose();
    waterRT.dispose();
    hairDepthPass.dispose?.();
    quadMesh.geometry.dispose();
    compMat.dispose();
    rig.dispose();
    renderer.dispose();
    return null;
  }

  await waitVtIdle();
  // Pre-warm optional prop geometries once so lazy first-visit allocation never skews GPU memory across hops
  applyCameraPreset(initialPreset?.camera, initialPreset?.characterMode ?? 'hero');
  rig.root.updateMatrixWorld(true);
  updateCamera();
  tarotMesh.frustumCulled = false;
  tarotMesh.visible = true;
  mp3Props.setState({ visible: true, playing: false, beat: 0 });
  renderer.setRenderTarget(charRT);
  renderer.setScissorTest(false);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clear();
  renderer.setRenderTarget(null);
  applyPreset(initialPreset);

  const onReduceChange = () => {
    reduce = isReducedMotion(undefined, mql.matches);
    if (reduce) {
      afterimageDecay = 0;
      renderStep(0, false);
    }
  };
  mql.addEventListener?.('change', onReduceChange);
  addEventListener('atelier:config-change', onReduceChange);

  const onLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    onContextEvent?.(true);
  };
  const onRestored = () => {
    contextLost = false;
    layout();
    renderStep(0, false);
    onContextEvent?.(false);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const projectBone = (boneName: string): [number, number] | null => {
    const node = rig.getBoneNode(boneName, true) || rig.getBoneNode(boneName);
    if (!node) return null;
    node.updateWorldMatrix?.(true, false);
    const p = new THREE.Vector3();
    node.getWorldPosition(p);
    p.project(camera);
    return [(p.x + 1) * 0.5, (1 - p.y) * 0.5];
  };

  function framingMetrics() {
    rig.root.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const w = glCtx.drawingBufferWidth;
    const h = glCtx.drawingBufferHeight;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(compScene, orthoCam);
    const y0 = Math.max(0, Math.floor((1 - 0.52) * h));
    const y1 = Math.min(h, Math.ceil((1 - 0.12) * h));
    const bandH = Math.max(1, y1 - y0);
    const buf = new Uint8Array(w * bandH * 4);
    glCtx.readPixels(0, y0, w, bandH, glCtx.RGBA, glCtx.UNSIGNED_BYTE, buf);
    let maxX = 0;
    for (let y = 0; y < bandH; y++) {
      const rowOff = y * w * 4;
      for (let x = w - 1; x > maxX; x--) {
        if (buf[rowOff + x * 4 + 3] > 20) {
          maxX = x;
          break;
        }
      }
    }
    return {
      head: projectBone('head'),
      leftEye: projectBone('leftEye'),
      rightEye: projectBone('rightEye'),
      neck: projectBone('neck'),
      charXMaxInMenuBand: w > 0 ? (maxX + 1) / w : 0,
    };
  }

  const handle: GlVrmHandle = {
    applyPreset,
    setLayerMask(nextMask: Partial<LayerMask>) {
      layerMask = { ...layerMask, ...nextMask };
      applyPreset(currentPreset);
    },
    getLayerMask: () => ({ ...layerMask }),
    setTimeScale(scale: number) {
      timeScale = Math.min(2, Math.max(0, Number.isFinite(scale) ? scale : 1));
    },
    getTimeScale: () => timeScale,
    setMusicInteraction(opts) {
      musicState = {
        active: !!opts.active,
        playing: !!opts.playing,
        energy: opts.energy ?? 0,
        bass: opts.bass ?? 0,
        propVisible: opts.propVisible ?? true,
      };
      const activeProps: string[] = Array.isArray(currentPreset?.props?.active) ? currentPreset.props.active : [];
      mp3Props.setState({
        visible: activeProps.includes('mp3-player') || (musicState.active && musicState.propVisible),
        playing: musicState.playing,
        beat: musicState.bass,
      });
    },
    stepFrame(dtSec = 1 / 60) {
      timeScale = 0;
      renderStep(dtSec, true);
    },
    getPreset: () => structuredClone(currentPreset),
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      mql.removeEventListener?.('change', onReduceChange);
      removeEventListener('atelier:config-change', onReduceChange);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if ((window as any).__hero?.renderer === renderer) {
        delete (window as any).__hero;
      }
      tarotGeo.dispose();
      tarotMat.dispose();
      mp3Props.dispose();
      charRT.dispose();
      waterRT.dispose();
      hairDepthPass.dispose?.();
      quadMesh.geometry.dispose();
      compMat.dispose();
      rig.dispose();
      renderer.dispose();
    },
  };

  (window as any).__hero = {
    get hairDepthMs() {
      return hairDepthPass.lastMs;
    },
    get memory() {
      return renderer.info.memory;
    },
    get tarotVisible() {
      return tarotMesh.visible;
    },
    get mp3Visible() {
      return mp3Props.playerMesh.visible;
    },
    profile: () => profileEngine.getProfileId(),
    framingMetrics,
    setLayerMask: handle.setLayerMask,
    getLayerMask: handle.getLayerMask,
    setTimeScale: handle.setTimeScale,
    getTimeScale: handle.getTimeScale,
    stepFrame: handle.stepFrame,
    getPreset: handle.getPreset,
    applyPreset: handle.applyPreset,
    applyCamera: (cam: any) => {
      applyCameraPreset(cam, currentPreset?.characterMode ?? 'hero');
      currentPreset.camera = structuredClone(cam);
      renderStep(0, false);
    },
    applyLookdev: (pid: string, lk: any) => {
      currentPreset.shaderProfile = pid;
      currentPreset.lookdev = structuredClone(lk);
      applyPreset(currentPreset);
    },
    updatePose: (p: any) => {
      currentPreset.pose = structuredClone(p);
      rig.applyPose(p?.boneOffsetsRad ?? {}, p?.rootEulerRad ?? [0, 0, 0], 1);
      renderStep(0, false);
    },
    rig,
    camera,
    canvas,
    renderer,
  };

  let lastSoftMs = 0;
  const loop = (now: number) => {
    if (destroyed) return;
    const pausedByOverlay =
      !!document.querySelector('.loading') || document.documentElement.hasAttribute('data-vt');
    if (!pausedByOverlay) {
      if (isSoftwareGl && now - lastSoftMs < 90) {
        clock.getDelta();
        raf = requestAnimationFrame(loop);
        return;
      }
      lastSoftMs = now;
      const rawDt = Math.min(clock.getDelta(), 0.05);
      if (rawDt > 0.025) slowFpsStreak++;
      else slowFpsStreak = Math.max(0, slowFpsStreak - 1);
      if (!reduce && timeScale > 0) {
        renderStep(rawDt * timeScale, true);
      }
    } else {
      clock.getDelta();
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return handle;
}
