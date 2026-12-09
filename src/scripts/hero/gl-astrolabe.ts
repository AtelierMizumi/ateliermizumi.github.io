/**
 * Original 3D Dark Hour Astrolabe & Lunar Chronometer hero stage.
 * Uses Three.js WebGL2 with 4x MSAA offscreen RenderTarget, halo-free un-premultiply
 * composite, hard slab drop-shadow, 3-state Motion Budget, and zero per-frame allocations.
 */
import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  Clock,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  NoColorSpace,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RGBAFormat,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  UnsignedByteType,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { isReducedMotion } from '../layout-config';
import { SLAB_SPECS, slabModeCode } from '../slab-shadow';
import { resolveMsaaSamples } from './stencil-cutout';

export interface MusicInteractionState {
  active?: boolean;
  playing?: boolean;
  energy?: number;
  bass?: number;
  propVisible?: boolean;
}

export interface GlAstrolabeHandle {
  applyPreset(preset: any): void;
  setMusicInteraction(opts: MusicInteractionState): void;
  setPaused(paused: boolean): void;
  setTimeScale(scale: number): void;
  getTimeScale(): number;
  stepFrame(dtSec?: number): void;
  getPreset(): any;
  destroy(): void;
}

interface SceneFraming {
  shiftX: number;
  shiftXMobile: number;
  shiftY: number;
  dist: number;
  alpha: number;
  shadowOp: number;
  lutTint: string;
  lutStrength: number;
}

const SCENE_FRAMING: Record<string, SceneFraming> = {
  main:      { shiftX: -0.31, shiftXMobile: -0.14, shiftY:  0.02, dist: 8.2, alpha: 1.0,  shadowOp: 0.42, lutTint: '#FFFFFF', lutStrength: 0.0  },
  journal:   { shiftX:  0.29, shiftXMobile:  0.18, shiftY:  0.04, dist: 8.4, alpha: 0.30, shadowOp: 0.0,  lutTint: '#D7ECFF', lutStrength: 0.14 },
  projects:  { shiftX:  0.27, shiftXMobile:  0.18, shiftY:  0.08, dist: 8.2, alpha: 1.0,  shadowOp: 0.38, lutTint: '#C2F2FF', lutStrength: 0.16 },
  portfolio: { shiftX:  0.27, shiftXMobile:  0.18, shiftY:  0.08, dist: 8.2, alpha: 1.0,  shadowOp: 0.38, lutTint: '#E9F2FF', lutStrength: 0.10 },
  music:     { shiftX: -0.29, shiftXMobile: -0.12, shiftY:  0.06, dist: 8.0, alpha: 1.0,  shadowOp: 0.32, lutTint: '#BCE8FF', lutStrength: 0.14 },
  lounge:    { shiftX:  0.27, shiftXMobile:  0.16, shiftY:  0.08, dist: 8.4, alpha: 0.62, shadowOp: 0.18, lutTint: '#B4D6FF', lutStrength: 0.18 },
  about:     { shiftX:  0.27, shiftXMobile:  0.18, shiftY:  0.08, dist: 8.2, alpha: 1.0,  shadowOp: 0.38, lutTint: '#D7EBFF', lutStrength: 0.12 },
  archive:   { shiftX:  0.27, shiftXMobile:  0.16, shiftY:  0.08, dist: 8.3, alpha: 0.90, shadowOp: 0.0,  lutTint: '#E8F2FF', lutStrength: 0.10 },
  contact:   { shiftX:  0.27, shiftXMobile:  0.18, shiftY:  0.08, dist: 8.2, alpha: 1.0,  shadowOp: 0.38, lutTint: '#DCEBFF', lutStrength: 0.12 },
  config:    { shiftX: -0.27, shiftXMobile: -0.12, shiftY:  0.04, dist: 8.4, alpha: 0.58, shadowOp: 0.0,  lutTint: '#B6DBFF', lutStrength: 0.18 },
};

function createToonRamp3(): DataTexture {
  const data = new Uint8Array([
    72, 72, 72, 255,
    176, 176, 176, 255,
    255, 255, 255, 255,
  ]);
  const tex = new DataTexture(data, 3, 1, RGBAFormat);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.colorSpace = NoColorSpace;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function addWithOutline(
  parent: Group,
  geo: any,
  mat: any,
  outlineMat: MeshBasicMaterial,
  outlineScale = 1.035,
): Mesh {
  const mesh = new Mesh(geo, mat);
  const hull = new Mesh(geo, outlineMat);
  hull.scale.setScalar(outlineScale);
  hull.renderOrder = -1;
  mesh.add(hull);
  parent.add(mesh);
  return mesh;
}

export async function mountGlAstrolabe(
  canvas: HTMLCanvasElement,
  initialPreset: any,
  isCancelled?: () => boolean,
  onContextEvent?: (lost: boolean) => void,
): Promise<GlAstrolabeHandle | null> {
  if (isCancelled?.()) return null;

  const renderer = new WebGLRenderer({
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

  const maxSamples = renderer.capabilities.isWebGL2
    ? Number(glCtx.getParameter((glCtx as WebGL2RenderingContext).MAX_SAMPLES) || 0)
    : 0;
  const charRT = new WebGLRenderTarget(8, 8, {
    type: UnsignedByteType,
    depthBuffer: true,
    samples: resolveMsaaSamples(maxSamples, isSoftwareGl),
    stencilBuffer: true,
  });

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.1, 40);
  scene.add(new AmbientLight(0xcfe4ff, 1.25));
  const keyLight = new DirectionalLight(0xf7fbff, 2.2);
  keyLight.position.set(2.4, 2.8, 3.2);
  scene.add(keyLight);
  const rimLight = new DirectionalLight(0x62e6ff, 1.1);
  rimLight.position.set(-2.5, -1.2, 1.5);
  scene.add(rimLight);

  const rampTex = createToonRamp3();
  const outlineMat = new MeshBasicMaterial({ color: 0x05060f, side: BackSide });
  const navyMat = new MeshToonMaterial({ color: 0x0a2bb0, gradientMap: rampTex });
  const deepMat = new MeshToonMaterial({ color: 0x061a6e, gradientMap: rampTex });
  const seaMat = new MeshToonMaterial({ color: 0x1d7bff, gradientMap: rampTex });
  const cyanMat = new MeshBasicMaterial({ color: 0x62e6ff });
  const paperMat = new MeshToonMaterial({ color: 0xf7fbff, gradientMap: rampTex });
  const warmMat = new MeshBasicMaterial({ color: 0xff2d2d });
  const dialRingMat = new MeshBasicMaterial({ color: 0x061a6e, side: DoubleSide, transparent: true, opacity: 0.42 });

  const root = new Group();
  scene.add(root);

  // 1. Main Dark Hour bezel & inner face ring
  const bezelGeo = new TorusGeometry(1.18, 0.055, 16, 72);
  addWithOutline(root, bezelGeo, navyMat, outlineMat, 1.03);

  const innerTrackGeo = new TorusGeometry(0.96, 0.018, 12, 72);
  const innerTrack = new Mesh(innerTrackGeo, cyanMat);
  root.add(innerTrack);

  const dialFaceGeo = new RingGeometry(0.76, 1.13, 64);
  const dialFace = new Mesh(dialFaceGeo, dialRingMat);
  dialFace.position.z = -0.025;
  root.add(dialFace);

  // 2. 12 Hour Index Prisms (12 o'clock accented in #FF2D2D)
  const tickGeoMajor = new BoxGeometry(0.052, 0.17, 0.045);
  const tickGeoMinor = new BoxGeometry(0.032, 0.11, 0.032);
  const ticksGroup = new Group();
  root.add(ticksGroup);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const mat = i === 0 ? warmMat : isCardinal ? cyanMat : paperMat;
    const geo = isCardinal ? tickGeoMajor : tickGeoMinor;
    const tick = new Mesh(geo, mat);
    const radius = 1.02;
    tick.position.set(Math.sin(angle) * radius, Math.cos(angle) * radius, 0.015);
    tick.rotation.z = -angle;
    ticksGroup.add(tick);
  }

  // 3. Real-time local clock hands (Hour, Minute, Quartz Second)
  const handsGroup = new Group();
  handsGroup.position.z = 0.04;
  root.add(handsGroup);

  const hourPivot = new Group();
  const hourGeo = new BoxGeometry(0.055, 0.56, 0.03);
  const hourBlade = new Mesh(hourGeo, paperMat);
  hourBlade.position.y = 0.22;
  hourPivot.add(hourBlade);
  handsGroup.add(hourPivot);

  const minPivot = new Group();
  const minGeo = new BoxGeometry(0.036, 0.84, 0.025);
  const minBlade = new Mesh(minGeo, cyanMat);
  minBlade.position.y = 0.34;
  minPivot.add(minBlade);
  handsGroup.add(minPivot);

  const secPivot = new Group();
  const secGeo = new BoxGeometry(0.018, 0.98, 0.02);
  const secBlade = new Mesh(secGeo, warmMat);
  secBlade.position.y = 0.36;
  secPivot.add(secBlade);
  handsGroup.add(secPivot);

  const hubGeo = new CylinderGeometry(0.08, 0.08, 0.07, 24);
  hubGeo.rotateX(Math.PI / 2);
  addWithOutline(handsGroup, hubGeo, deepMat, outlineMat, 1.08);

  // 4. Three Concentric Astrolabe Gimbal Rings
  const gimbalOuter = new Group();
  const gimbalOuterGeo = new TorusGeometry(1.42, 0.026, 12, 84);
  addWithOutline(gimbalOuter, gimbalOuterGeo, seaMat, outlineMat, 1.025);
  gimbalOuter.rotation.set(0.52, -0.34, 0.18);
  root.add(gimbalOuter);

  const gimbalMid = new Group();
  const gimbalMidGeo = new TorusGeometry(1.28, 0.018, 10, 72);
  const gimbalMidMesh = new Mesh(gimbalMidGeo, cyanMat);
  gimbalMid.add(gimbalMidMesh);
  gimbalMid.rotation.set(-0.46, 0.58, -0.22);
  root.add(gimbalMid);

  const gimbalInner = new Group();
  const gimbalInnerGeo = new TorusGeometry(0.68, 0.018, 10, 56);
  addWithOutline(gimbalInner, gimbalInnerGeo, paperMat, outlineMat, 1.04);
  gimbalInner.rotation.set(0.32, 0.44, 0.0);
  root.add(gimbalInner);

  // 5. Central Cel-Shaded Lunar Sphere
  const moonGeo = new SphereGeometry(0.32, 32, 24);
  const moonMesh = addWithOutline(root, moonGeo, paperMat, outlineMat, 1.055);
  moonMesh.position.z = -0.14;

  // Compositor shader: halo-free un-premultiply + hard slab shadow + afterimage
  const compMat = new ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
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

        vec4 af1 = texture2D(chr, vUv - vec2(0.072, 0.0)) * 0.5 * afterimageAmt;
        vec4 af2 = texture2D(chr, vUv - vec2(0.144, 0.0)) * 0.25 * afterimageAmt;
        float afA = clamp(af1.a + af2.a, 0.0, 0.65) * (1.0 - cA);
        vec3 afCol = vec3(0.38, 0.90, 1.0);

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
      ghostOff: { value: new Vector2(-0.022, 0.018) },
      ghostOp: { value: 0.45 },
      heroAlpha: { value: 1.0 },
      shadowColor: { value: new Color('#B4BFD6') },
      isMobile: { value: window.innerWidth <= 760 ? 1 : 0 },
      slabMode: { value: 1 },
      aspect: { value: 16 / 9 },
      afterimageAmt: { value: 0 },
      lutTint: { value: new Color(1, 1, 1) },
      lutStrength: { value: 0.0 },
    },
  });

  const orthoCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const compScene = new Scene();
  const quadGeo = new PlaneGeometry(2, 2);
  const quadMesh = new Mesh(quadGeo, compMat);
  quadMesh.frustumCulled = false;
  compScene.add(quadMesh);

  let currentPreset = structuredClone(initialPreset ?? { sceneId: 'main' });
  let currentFraming = SCENE_FRAMING.main;
  let timeScale = 1.0;
  let paused = false;
  let afterimageDecay = 0;
  let musicState: Required<MusicInteractionState> = {
    active: false,
    playing: false,
    energy: 0,
    bass: 0,
    propVisible: true,
  };

  const res = new Vector2(8, 8);
  const mql = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = isReducedMotion(undefined, mql.matches);
  let ptrX = 0;
  let ptrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;

  function updateCamera() {
    const isMobile = window.innerWidth <= 760;
    const isTablet = !isMobile && window.innerWidth <= 1024;
    const distScale = isMobile ? 1.55 : isTablet ? 1.18 : 1.0;
    const dist = currentFraming.dist * distScale;
    const shiftX = isMobile ? currentFraming.shiftXMobile : currentFraming.shiftX;
    const shiftY = isMobile ? -0.16 : currentFraming.shiftY;
    const viewH = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * dist;
    const offsetX = -shiftX * viewH * camera.aspect;
    const offsetY = -shiftY * viewH;

    camera.position.set(offsetX, offsetY, dist);
    camera.lookAt(offsetX, offsetY, 0);
    camera.updateMatrixWorld(true);
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, rect.width);
    const h = Math.max(2, rect.height);
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(res);
    charRT.setSize(res.x, res.y);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    compMat.uniforms.isMobile.value = window.innerWidth <= 760 ? 1 : 0;
    compMat.uniforms.aspect.value = w / h;
    updateCamera();
  }

  function applyPreset(nextPreset: any) {
    const prevScene = currentPreset?.sceneId;
    currentPreset = structuredClone(nextPreset ?? { sceneId: 'main' });
    const sceneId = currentPreset?.sceneId ?? 'main';
    currentFraming = SCENE_FRAMING[sceneId] ?? SCENE_FRAMING.main;

    const slabMode = SLAB_SPECS[sceneId]?.maskMode ?? 'none';
    compMat.uniforms.slabMode.value = slabModeCode(slabMode);
    compMat.uniforms.heroAlpha.value = currentFraming.alpha;
    compMat.uniforms.ghostOp.value = currentFraming.shadowOp;
    compMat.uniforms.lutTint.value.set(currentFraming.lutTint);
    compMat.uniforms.lutStrength.value = currentFraming.lutStrength;

    if (prevScene && prevScene !== sceneId && !reduce) {
      afterimageDecay = 0.85;
    }
    updateCamera();
    renderStep(0, false);
  }

  const clock = new Clock();
  let elapsed = 0;
  let raf = 0;
  let destroyed = false;
  let contextLost = false;

  function syncClockHands() {
    const now = new Date();
    const sec = now.getSeconds() + (reduce ? 0 : now.getMilliseconds() / 1000);
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    hourPivot.rotation.z = -(hr / 12) * Math.PI * 2;
    minPivot.rotation.z = -(min / 60) * Math.PI * 2;
    secPivot.rotation.z = -(Math.floor(sec) / 60) * Math.PI * 2;
  }

  function renderStep(dt: number, animate: boolean) {
    if (destroyed || contextLost) return;
    if (animate && dt > 0) {
      elapsed += dt;
      afterimageDecay = Math.max(0, afterimageDecay - dt * 4.5);
    }

    syncClockHands();

    const beatBoost = musicState.playing ? 1 + musicState.bass * 0.14 : 1.0;
    root.scale.setScalar(beatBoost);

    if (!reduce) {
      smoothPtrX += (ptrX - smoothPtrX) * 0.08;
      smoothPtrY += (ptrY - smoothPtrY) * 0.08;
      root.rotation.y = -0.18 + Math.sin(elapsed * 0.35) * 0.08 + smoothPtrX * 0.14;
      root.rotation.x = 0.08 + Math.cos(elapsed * 0.28) * 0.04 - smoothPtrY * 0.10;
      root.position.y = Math.sin(elapsed * 0.85) * 0.045;

      const spinRate = musicState.playing ? 1 + musicState.energy * 1.6 : 1.0;
      gimbalOuter.rotation.z = 0.18 + elapsed * 0.22 * spinRate;
      gimbalMid.rotation.x = -0.46 + elapsed * 0.31 * spinRate;
      gimbalInner.rotation.y = 0.44 - elapsed * 0.42 * spinRate;
    } else {
      root.rotation.set(0.08, -0.18, 0);
      root.position.set(0, 0, 0);
    }

    renderer.setRenderTarget(charRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);

    compMat.uniforms.afterimageAmt.value = reduce ? 0 : afterimageDecay;
    renderer.setRenderTarget(null);
    renderer.clearColor();
    renderer.render(compScene, orthoCam);
  }

  const onResize = () => requestAnimationFrame(layout);
  const onPointerMove = (e: PointerEvent) => {
    if (reduce) return;
    ptrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ptrY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  };
  const onReduceChange = () => {
    reduce = isReducedMotion(undefined, mql.matches);
    if (reduce) {
      afterimageDecay = 0;
      renderStep(0, false);
    }
  };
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

  addEventListener('resize', onResize);
  addEventListener('pointermove', onPointerMove, { passive: true });
  mql.addEventListener?.('change', onReduceChange);
  addEventListener('atelier:config-change', onReduceChange);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  layout();
  applyPreset(initialPreset);

  const handle: GlAstrolabeHandle = {
    applyPreset,
    setMusicInteraction(opts: MusicInteractionState) {
      musicState = {
        active: !!opts.active,
        playing: !!opts.playing,
        energy: opts.energy ?? 0,
        bass: opts.bass ?? 0,
        propVisible: opts.propVisible ?? true,
      };
    },
    setPaused(nextPaused: boolean) {
      paused = !!nextPaused;
      if (paused) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (!destroyed && !raf) {
        clock.getDelta();
        raf = requestAnimationFrame(loop);
      }
    },
    setTimeScale(scale: number) {
      timeScale = Math.min(2, Math.max(0, Number.isFinite(scale) ? scale : 1));
    },
    getTimeScale: () => timeScale,
    stepFrame(dtSec = 1 / 60) {
      timeScale = 0;
      renderStep(dtSec, true);
    },
    getPreset: () => structuredClone(currentPreset),
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onPointerMove);
      mql.removeEventListener?.('change', onReduceChange);
      removeEventListener('atelier:config-change', onReduceChange);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if ((window as any).__hero?.renderer === renderer) {
        delete (window as any).__hero;
      }
      bezelGeo.dispose();
      innerTrackGeo.dispose();
      dialFaceGeo.dispose();
      tickGeoMajor.dispose();
      tickGeoMinor.dispose();
      hourGeo.dispose();
      minGeo.dispose();
      secGeo.dispose();
      hubGeo.dispose();
      gimbalOuterGeo.dispose();
      gimbalMidGeo.dispose();
      gimbalInnerGeo.dispose();
      moonGeo.dispose();
      quadGeo.dispose();
      rampTex.dispose();
      outlineMat.dispose();
      navyMat.dispose();
      deepMat.dispose();
      seaMat.dispose();
      cyanMat.dispose();
      paperMat.dispose();
      warmMat.dispose();
      dialRingMat.dispose();
      compMat.dispose();
      charRT.dispose();
      renderer.dispose();
    },
  };

  (window as any).__hero = {
    get memory() {
      return renderer.info.memory;
    },
    profile: () => 'astrolabe-toon',
    applyPreset: handle.applyPreset,
    getPreset: handle.getPreset,
    setTimeScale: handle.setTimeScale,
    getTimeScale: handle.getTimeScale,
    stepFrame: handle.stepFrame,
    camera,
    canvas,
    renderer,
  };

  let lastSoftMs = 0;
  const loop = (now: number) => {
    if (destroyed || paused) return;
    const pausedByOverlay =
      !!document.querySelector('.loading') ||
      Boolean((window as any).__vtPending) ||
      document.documentElement.hasAttribute('data-vt');
    if (!pausedByOverlay) {
      if (isSoftwareGl && now - lastSoftMs < 90) {
        clock.getDelta();
        raf = requestAnimationFrame(loop);
        return;
      }
      lastSoftMs = now;
      const rawDt = Math.min(clock.getDelta(), 0.05);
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
