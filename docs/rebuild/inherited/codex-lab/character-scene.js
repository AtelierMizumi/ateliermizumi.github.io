import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { avatars, materialRole, palettes, resolveShot } from './shots.js';

const models = {
  alicia: new URL('./Alicia.vrm', import.meta.url).href,
  twist: new URL('./Twist.vrm', import.meta.url).href,
};

function maskWater(material, water) {
  // The mesh's existing alpha test and occlusion are the silhouette mask.
  // Eye, skin, hair and outlines run their original shader.
  const compile = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, water);
    shader.fragmentShader = `
      uniform vec2 waterResolution;
      uniform float waterPhase;
      uniform float waterAmount;
      uniform vec3 waterColor;
      vec3 waterReflection(vec3 surface) {
        vec2 uv = gl_FragCoord.xy / waterResolution.y;
        float broad = sin(uv.y * 22.0 + sin(uv.x * 8.0 + waterPhase) * 1.9 + waterPhase);
        float cross = sin(uv.x * 15.0 - uv.y * 30.0 + sin(uv.y * 8.0) * 2.0 - waterPhase);
        float ripple = pow(max(0.0, broad * .65 + cross * .35), 3.0);
        return mix(surface, waterColor, ripple * waterAmount);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader
      .replace('gl_FragColor = vec4( col, diffuseColor.a );\n  postCorrection();\n}', 'gl_FragColor = vec4( waterReflection(col), diffuseColor.a );\n  postCorrection();\n}')
      .replace('#include <opaque_fragment>', 'outgoingLight = waterReflection(outgoingLight);\n#include <opaque_fragment>');
  };
}

function accessory(geometry, color) {
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .57 }));
}

function seatedProps(vrm, profile, unit, seatOrigin) {
  const headset = new THREE.Group();
  const ears = profile.headphones;
  const band = accessory(new THREE.TorusGeometry(ears.width * unit / 2, unit * .016, 12, 36, Math.PI), 0x3d6176);
  headset.add(band);
  for (const side of [-1, 1]) {
    const earcup = accessory(new THREE.SphereGeometry(unit * .083, 20, 12), 0x10283b);
    earcup.scale.set(.55, 1.24, .9);
    earcup.position.x = side * ears.width * unit / 2;
    headset.add(earcup);
  }
  headset.position.set(0, ears.height * unit, ears.depth * unit);
  vrm.humanoid.getRawBoneNode('head').add(headset);

  const bench = new THREE.Group();
  const top = accessory(new THREE.BoxGeometry(unit * 1.10, unit * .105, unit * .73), 0x284357);
  bench.add(top);
  for (const side of [-1, 1]) {
    const support = accessory(new THREE.BoxGeometry(unit * .045, unit * .89, unit * .45), 0x192a40);
    support.position.set(side * unit * .43, -unit * .46, 0);
    bench.add(support);
  }
  bench.position.copy(seatOrigin);
  const capsule = accessory(new THREE.CapsuleGeometry(unit * .049, unit * .137), 0xb7e4ea);
  capsule.rotation.z = Math.PI / 2;
  capsule.position.set(-unit * .42, unit * .105, unit * .06);
  const indicator = accessory(new THREE.SphereGeometry(unit * .012, 10, 8), 0x466775);
  indicator.position.set(-unit * .46, unit * .128, unit * .103);
  bench.add(capsule, indicator);
  return { headset, bench, indicator };
}

const angles = new THREE.Euler();
const point = new THREE.Vector3();

export function createCharacterScene(canvas, { preserve = false, onFrame } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.setClearColor(0, 0);
  const gl = renderer.getContext();
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debugInfo && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
  canvas.dataset.renderMode = software ? 'on-demand' : 'animated';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, .01, 100);
  scene.add(new THREE.HemisphereLight(0xecfaff, 0x8aa4c0, 2.10));
  const key = new THREE.DirectionalLight(0xfff8ee, 2.05);
  key.position.set(2, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x80c5ff, 1.15);
  rim.position.set(-1, 1, -3);
  scene.add(rim);

  const water = {
    waterResolution: { value: new THREE.Vector2(1, 1) },
    waterPhase: { value: 0 },
    waterAmount: { value: .33 },
    waterColor: { value: new THREE.Color('#9bdfff') },
  };
  const loader = new GLTFLoader().register(parser => new VRMLoaderPlugin(parser));
  let vrm;
  let profile;
  let props;
  let shot;
  let size = { width: 1, height: 1 };
  let last;
  let active = false;
  let disposed = false;
  let originals = new Map();
  let presentation = { route: 'home', paletteId: 'tide', playing: false };

  function releaseModel() {
    if (!vrm) return;
    scene.remove(vrm.scene, props.bench);
    VRMUtils.deepDispose(vrm.scene);
    VRMUtils.deepDispose(props.bench);
    props = null;
    vrm = null;
    originals.clear();
  }

  function draw(dt = 0, time = 0) {
    if (!vrm || disposed) return;
    vrm.humanoid.resetNormalizedPose();
    for (const [bone, rotation] of Object.entries(shot.pose)) {
      vrm.humanoid.getNormalizedBoneNode(bone)?.quaternion.setFromEuler(angles.set(...rotation));
    }
    if (active) {
      const head = vrm.humanoid.getNormalizedBoneNode('head');
      const [x, y, z] = shot.pose.head;
      head?.quaternion.setFromEuler(angles.set(x + Math.sin(time * .0015) * .025, y, z));
      if (time !== 0) water.waterPhase.value = time * .0008;
    }
    vrm.update(dt);
    vrm.scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
    onFrame?.();
  }

  function compose() {
    if (!vrm || disposed) return;
    shot = resolveShot(presentation.route, profile, size.width / size.height, presentation);
    vrm.humanoid.resetNormalizedPose();
    vrm.update(0);
    vrm.scene.updateMatrixWorld(true);
    const head = vrm.humanoid.getRawBoneNode('head').getWorldPosition(new THREE.Vector3());
    const hips = vrm.humanoid.getRawBoneNode('hips').getWorldPosition(point);
    const unit = head.distanceTo(hips);
    const target = head.clone().add(new THREE.Vector3(shot.target[0] * unit, shot.target[1] * unit, 0));
    const radius = shot.distance * unit;
    camera.position.set(
      target.x + Math.sin(shot.yaw) * radius,
      target.y + radius * shot.pitch,
      target.z + Math.cos(shot.yaw) * radius,
    );
    camera.aspect = size.width / size.height;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    canvas.dataset.shot = shot.id;
    props.headset.visible = shot.id === 'article';
    props.bench.visible = shot.id === 'article';
    props.indicator.material.color.set(presentation.playing ? '#fa977f' : '#466775');

    const palette = palettes[presentation.paletteId] ?? palettes.tide;
    water.waterColor.value.set(palette.water);
    water.waterAmount.value = presentation.tintOnly ? 0 : .33;
    water.waterPhase.value = presentation.phase ?? 0;
    for (const [material, original] of originals) {
      const color = palette[materialRole(profile, material.name)];
      material.color.copy(original);
      if (color) material.color.lerp(new THREE.Color(presentation.tone ?? color), .66);
    }
    draw();
  }

  function resize(width, height, dpr = devicePixelRatio) {
    if (disposed) return;
    size = { width: Math.max(1, width), height: Math.max(1, height) };
    renderer.setPixelRatio(Math.min(dpr, software ? 1 : 1.5));
    renderer.setSize(size.width, size.height, false);
    renderer.getDrawingBufferSize(water.waterResolution.value);
    compose();
  }

  async function load(avatarId, signal) {
    const response = await fetch(models[avatarId], { signal });
    if (!response.ok) throw new Error('Không tải được avatar');
    const data = await response.arrayBuffer();
    signal?.throwIfAborted();
    const gltf = await loader.parseAsync(data, '');
    const received = gltf.userData.vrm;
    if (!received) {
      VRMUtils.deepDispose(gltf.scene);
      throw new Error('Model thiếu VRM humanoid');
    }
    if (disposed || signal?.aborted) {
      VRMUtils.deepDispose(received.scene);
      return;
    }
    releaseModel();
    vrm = received;
    profile = avatars[avatarId];
    VRMUtils.rotateVRM0(vrm);
    vrm.scene.updateMatrixWorld(true);
    const hips = vrm.humanoid.getRawBoneNode('hips').getWorldPosition(new THREE.Vector3());
    const head = vrm.humanoid.getRawBoneNode('head').getWorldPosition(point);
    const unit = head.distanceTo(hips);
    props = seatedProps(vrm, profile, unit, hips.clone().add(new THREE.Vector3(0, -unit * .155, -unit * .055)));
    vrm.scene.traverse(object => {
      for (const material of [object.material].flat()) {
        if (!material?.color || originals.has(material)) continue;
        originals.set(material, material.color.clone());
        if (profile.water.includes(material.name)) maskWater(material, water);
      }
    });
    scene.add(vrm.scene, props.bench);
    compose();
  }

  return {
    load,
    resize,
    present(next) { presentation = { ...presentation, ...next }; compose(); },
    animate(animate) {
      animate = Boolean(animate && !software);
      if (animate === active || disposed) return;
      active = animate;
      last = undefined;
      renderer.setAnimationLoop(animate ? time => {
        draw(last === undefined ? 0 : Math.min((time - last) / 1000, .04), time);
        last = time;
      } : null);
      if (!animate) compose();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      releaseModel();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
