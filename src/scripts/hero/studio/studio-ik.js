const CHAINS = {
  head: ['head', 'neck', 'chest'],
  leftArm: ['leftHand', 'leftLowerArm', 'leftUpperArm'],
  rightArm: ['rightHand', 'rightLowerArm', 'rightUpperArm'],
  leftLeg: ['leftFoot', 'leftLowerLeg', 'leftUpperLeg'],
  rightLeg: ['rightFoot', 'rightLowerLeg', 'rightUpperLeg'],
};

// Local Euler limits in normalized humanoid space.
const LIMITS = {
  head: [[-.85, .85], [-1.1, 1.1], [-.65, .65]],
  neck: [[-.7, .7], [-.85, .85], [-.5, .5]],
  chest: [[-.65, .65], [-.65, .65], [-.5, .5]],
  UpperArm: [[-2.5, 2.5], [-2.5, 2.5], [-2.8, 2.8]],
  LowerArm: [[-.6, .6], [-2.65, 2.65], [-.6, .6]],
  UpperLeg: [[-2, 1.4], [-1.1, 1.1], [-1, 1]],
  LowerLeg: [[-.15, 2.6], [-.35, .35], [-.3, .3]],
  Hand: [[-1.3, 1.3], [-1.3, 1.3], [-1.3, 1.3]],
  Foot: [[-1.2, 1.1], [-.6, .6], [-.65, .65]],
};
const LIMIT = 64;
const bounds = name => LIMITS[name] ?? LIMITS[name.replace(/^(left|right)/, '')];

export function clampBoneEuler(name, values) {
  return values.map((value, axis) => {
    const [min, max] = bounds(name)?.[axis] ?? [-Math.PI, Math.PI];
    return Math.max(min, Math.min(max, value));
  });
}

export function buildIkChainsSpec(rig) {
  return Object.fromEntries(Object.entries(CHAINS).flatMap(([name, [end, ...links]]) => {
    const effector = rig.getBoneNode(end);
    if (!effector) return [];
    // Some exports insert twist/helper bones or omit an optional humanoid joint.
    const ordered = [];
    for (let node = effector.parent; node && ordered.length < links.length; node = node.parent) {
      const joint = links.find(link => rig.getBoneNode(link) === node);
      if (joint) ordered.push({ name: joint, node });
    }
    return ordered.length ? [[name, { end, effector, links: ordered }]] : [];
  }));
}

export function createIkController(THREE, TransformControls, CCDIKSolver, rig, camera, domEl) {
  const specs = buildIkChainsSpec(rig);
  const names = [...new Set(Object.values(CHAINS).flat())];
  const current = () => Object.fromEntries(names.flatMap(name => {
    const node = rig.getBoneNode(name);
    return node ? [[name, [node.rotation.x, node.rotation.y, node.rotation.z]]] : [];
  }));
  const controls = new TransformControls(camera, domEl);
  const overlay = new THREE.Scene();
  const target = new THREE.Object3D();
  overlay.add(target, controls.getHelper());
  const history = [current()];
  let index = 0, active = null, solver = null, mode = 'translate';
  const listeners = new Set();

  function publish() {
    const snapshot = current();
    for (const listener of listeners) listener(snapshot);
  }
  function record() {
    const pose = current();
    if (JSON.stringify(history[index]) === JSON.stringify(pose)) return;
    history.splice(index + 1, history.length, pose);
    if (history.length > LIMIT + 1) history.shift();
    index = history.length - 1;
  }
  function restore(snapshot) {
    for (const [name, angles] of Object.entries(snapshot)) {
      rig.getBoneNode(name)?.rotation.set(...angles, 'XYZ');
    }
    rig.root?.updateMatrixWorld(true);
  }
  function detach() {
    controls.detach();
    active = null;
    solver = null;
  }
  function attachChain(name) {
    detach();
    active = specs[name] ?? null;
    if (!active) return false;
    const { effector, links } = active;
    effector.getWorldPosition(target.position);
    target.updateMatrixWorld(true);
    const bones = [target, effector, ...links.map(link => link.node)];
    const ik = {
      target: 0, effector: 1, iteration: 10, maxAngle: .35,
      links: links.map(({ name }, i) => ({
        index: i + 2,
        rotationMin: new THREE.Vector3(...bounds(name).map(range => range[0])),
        rotationMax: new THREE.Vector3(...bounds(name).map(range => range[1])),
      })),
    };
    solver = new CCDIKSolver({ skeleton: { bones } }, [ik]);
    controls.setMode(mode);
    controls.attach(mode === 'rotate' ? effector : target);
    return true;
  }
  controls.addEventListener('objectChange', () => {
    if (!active) return;
    target.updateMatrixWorld(true);
    if (mode === 'translate') solver.update();
    else active.effector.rotation.set(...clampBoneEuler(active.end, [
      active.effector.rotation.x, active.effector.rotation.y, active.effector.rotation.z,
    ]), 'XYZ');
    rig.root?.updateMatrixWorld(true);
    publish();
  });
  controls.addEventListener('mouseUp', () => { record(); publish(); });

  return {
    chains: Object.keys(specs), overlay, attachChain, detach,
    setMode(next) {
      mode = next;
      const name = Object.keys(specs).find(key => specs[key] === active);
      if (name) attachChain(name);
    },
    undo() { if (!index) return false; detach(); restore(history[--index]); publish(); return true; },
    redo() { if (index === history.length - 1) return false; detach(); restore(history[++index]); publish(); return true; },
    canUndo: () => index > 0,
    canRedo: () => index < history.length - 1,
    historyLength: () => history.length,
    snapshotBones: current,
    applySnapshot(snapshot) { detach(); restore(snapshot); record(); publish(); },
    resetHistory() { detach(); history.splice(0, history.length, current()); index = 0; },
    update() {
      if (active && mode === 'translate' && !controls.dragging) {
        active.effector.getWorldPosition(target.position);
        target.updateMatrixWorld(true);
      }
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    dispose() { detach(); controls.dispose(); overlay.clear(); listeners.clear(); },
  };
}
