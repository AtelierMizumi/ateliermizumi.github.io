import * as THREE from 'three';
import { CCDIKSolver } from 'three/addons/animation/CCDIKSolver.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { createIkController } from './studio-ik.js';
import { createOnionSkin } from './onion-skin.js';
import { PROFILES } from '../shader/profiles.js';
import { mountLayerInspector } from './layer-inspector';

const PROFILE_LABELS = ['P3R Close-Up Soft', 'P3R Graphic Flat', 'Soft Toon', 'Flat', 'Solid'];
const GROUPS = [
  ['MODEL & SCENE', []],
  ['SHADER PROFILE', []],
  ['FACE & LIPS', [
    ['face', 'sdfThreshold', 'SDF threshold', 0, 1, .01],
    ['face', 'jawRimThreshold', 'Jaw rim threshold', .5, .98, .01],
    ['face', 'blushStrength', 'Blush strength', 0, 1, .01],
    ['lips', 'lipSoft', 'Lip softness', 0, 1, .01],
    ['lips', 'washAlpha', 'Lip wash', 0, .75, .01],
    ['lips', 'glossCut', 'Gloss cutoff', .65, .99, .01],
    ['lips', 'glossPower', 'Gloss power', 0, 1, .01],
  ]],
  ['HAIR & DEPTH SHADOW', [
    ['hair', 'outerWaterMix', 'Outer water mix', 0, 1, .01],
    ['hair', 'accentAmount', 'Accent amount', 0, 1, .01],
    ['hair', 'depthShadowOffset', 'Shadow offset X', -.15, .15, .001, 0],
    ['hair', 'depthShadowOffset', 'Shadow offset Y', -.15, .15, .001, 1],
    ['hair', 'depthShadowBias', 'Shadow bias', .0005, .02, .0005],
    ['hair', 'eyeThroughAlpha', 'Eyes through fringe', 0, .85, .01],
  ]],
  ['OUTLINES & SILHOUETTE', [
    ['outlines', 'baseWidthPx', 'Outline width', .6, 2.5, .05],
    ['silhouetteShadow', 'offsetViewport', 'Silhouette X', -.15, .15, .001, 0],
    ['silhouetteShadow', 'offsetViewport', 'Silhouette Y', -.15, .15, .001, 1],
  ]],
  ['POSE & IK', []],
  ['CAMERA', [
    ['camera', 'distInHeadUnits', 'Distance', .2, 12, .01],
    ['camera', 'fovDeg', 'Field of view', 16, 45, .1],
    ['camera', 'shiftViewport', 'Horizontal shift', -.6, .6, .005, 0],
    ['camera', 'shiftViewport', 'Vertical shift', -.6, .6, .005, 1],
    ['camera', 'yawDeg', 'Yaw', -180, 180, 1],
    ['camera', 'pitchDeg', 'Pitch', -90, 90, 1],
    ['camera', 'rollDeg', 'Roll', -180, 180, 1],
  ]],
  ['ONION-SKIN REF', []],
];

export function mountStudio(container, stage, codec) {
  const doc = container.ownerDocument;
  const abort = new AbortController();
  const listen = (node, event, handler, options) =>
    node.addEventListener(event, handler, { ...options, signal: abort.signal });
  let state = codec.parsePreset(stage.getPreset()).value;
  const make = (tag, parent, text, attrs = {}) => {
    const node = Object.assign(doc.createElement(tag), attrs);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  };
  const stylesheet = make('link', doc.head, null, {
    rel: 'stylesheet', href: new URL('./studio.css', import.meta.url).href,
  });
  const dock = make('aside', container, null, { className: 'studio-dock' });
  dock.dataset.studioDock = '';
  dock.setAttribute('aria-label', 'Pose and lookdev studio');
  make('h1', dock, 'Pose & Lookdev');
  const onion = createOnionSkin(container);
  const ik = createIkController(THREE, TransformControls, CCDIKSolver, stage.rig, stage.camera, stage.canvas);
  const status = make('p', dock, '', { className: 'studio-status' });
  status.setAttribute('role', 'status');
  const sections = new Map();
  const refreshers = [];
  let destroyed = false;
  const button = (parent, label, run) => {
    const node = make('button', parent, label, { type: 'button' });
    listen(node, 'click', run);
    return node;
  };
  function field(parent, title, control) {
    const label = make('label', parent, '', { className: 'studio-field' });
    make('span', label, title);
    label.append(control);
    return label;
  }
  function range(parent, title, min, max, step, read, write, id) {
    const input = Object.assign(doc.createElement('input'), { type: 'range', min, max, step });
    if (id) input.dataset.control = id;
    const label = field(parent, title, input);
    const output = make('output', label);
    const update = () => { input.value = read(); output.value = Number(read()).toFixed(step >= 1 ? 0 : step >= .01 ? 2 : 4); };
    listen(input, 'input', () => { write(input.valueAsNumber); update(); });
    refreshers.push(update);
    return input;
  }
  function select(parent, title, options, current, change) {
    const input = doc.createElement('select');
    for (const [value, label] of options) make('option', input, label, { value });
    field(parent, title, input);
    listen(input, 'change', () => change(input.value));
    if (current) refreshers.push(() => { input.value = current(); });
    return input;
  }
  function file(parent, title, accept, receive) {
    const input = Object.assign(doc.createElement('input'), { type: 'file', accept });
    const label = field(parent, title, input);
    label.classList.add('studio-drop');
    listen(input, 'change', () => {
      if (input.files[0]) receive(input.files[0]);
      input.value = '';
    });
    listen(label, 'dragover', event => { event.preventDefault(); });
    listen(label, 'drop', event => {
      event.preventDefault();
      if (event.dataTransfer.files[0]) receive(event.dataTransfer.files[0]);
    });
  }
  function refresh() { for (const update of refreshers) update(); inspector?.refresh(); }
  function applyJsonText(text) {
    const parsed = codec.parsePreset(text);
    if (!parsed.ok) { status.textContent = parsed.error; return parsed; }
    state = parsed.value;
    stage.applyPreset(state);
    ik.resetHistory();
    refresh();
    status.textContent = 'Preset applied';
    return parsed;
  }
  for (const [name, sliders] of GROUPS) {
    const details = make('details', dock);
    details.open = name === 'FACE & LIPS' || name === 'ONION-SKIN REF';
    make('summary', details, name);
    const body = make('div', details, '', { className: 'studio-section' });
    sections.set(name, details);
    for (const [group, key, title, min, max, step, axis] of sliders) {
      const data = () => group === 'camera' ? state.camera : state.lookdev[group];
      range(body, title, min, max, step,
        () => axis === undefined ? data()[key] : data()[key][axis], value => {
          if (axis === undefined) data()[key] = value;
          else data()[key][axis] = value;
          if (group === 'camera') stage.applyCamera(state.camera);
          else stage.applyLookdev(state.shaderProfile, state.lookdev);
        }, group === 'lips' && key === 'washAlpha' ? 'lipWashAlpha' : undefined);
    }
  }
  const bodyOf = name => sections.get(name).lastElementChild;
  const model = bodyOf('MODEL & SCENE');
  select(model, 'Model', stage.models, () => stage.model, key => stage.selectModel(key));
  select(model, 'Scene', stage.scenes, () => state.sceneId, key => {
    ik.detach();
    state = codec.parsePreset(stage.selectScene(key)).value;
    ik.resetHistory();
    refresh();
  });
  const profiles = bodyOf('SHADER PROFILE');
  Object.keys(PROFILES).forEach((id, index) => {
    const choice = button(profiles, PROFILE_LABELS[index], () => {
      state.shaderProfile = id;
      for (const group of Object.values(state.lookdev)) {
        for (const key of Object.keys(group)) {
          if (Object.hasOwn(PROFILES[id], key)) group[key] = structuredClone(PROFILES[id][key]);
        }
      }
      stage.applyLookdev(id, state.lookdev);
      refresh();
    });
    refreshers.push(() => choice.setAttribute('aria-pressed', String(id === state.shaderProfile)));
  });
  const shadow = Object.assign(doc.createElement('input'), { type: 'checkbox' });
  field(bodyOf('OUTLINES & SILHOUETTE'), 'Silhouette shadow', shadow);
  refreshers.push(() => { shadow.checked = state.lookdev.silhouetteShadow.enabled; });
  listen(shadow, 'change', () => {
    state.lookdev.silhouetteShadow.enabled = shadow.checked;
    stage.applyLookdev(state.shaderProfile, state.lookdev);
  });

  const pose = bodyOf('POSE & IK');
  const labels = { head: 'Head', leftArm: 'Left arm', rightArm: 'Right arm', leftLeg: 'Left leg', rightLeg: 'Right leg' };
  for (const chain of ik.chains) button(pose, labels[chain], () => ik.attachChain(chain));
  button(pose, 'Translate (W)', () => ik.setMode('translate'));
  button(pose, 'Rotate (E)', () => ik.setMode('rotate'));
  button(pose, 'Detach (Space)', () => ik.detach());
  const undo = button(pose, 'Undo', () => ik.undo());
  const redo = button(pose, 'Redo', () => ik.redo());
  refreshers.push(() => { undo.disabled = !ik.canUndo(); redo.disabled = !ik.canRedo(); });
  ik.subscribe(snapshot => {
    state.pose.boneOffsetsRad = { ...state.pose.boneOffsetsRad, ...snapshot };
    stage.updatePose(state.pose);
    refresh();
  });
  let clipRequest = 0;
  file(pose, 'Drop or choose .vrma', '.vrma', async clip => {
    if (!/\.vrma$/i.test(clip.name)) { status.textContent = 'Choose a .vrma file'; return; }
    const request = ++clipRequest;
    try {
      const data = await clip.arrayBuffer();
      if (destroyed || request !== clipRequest) return;
      const action = await stage.rig.playVrma(data);
      if (destroyed || request !== clipRequest) return;
      if (!action) { status.textContent = 'Could not play this VRMA clip'; return; }
      state.pose.vrmaClipKey = clip.name;
      status.textContent = `Playing ${clip.name}`;
    } catch {
      status.textContent = 'Could not read this VRMA file';
    }
  });
  button(pose, 'Stop clip', () => {
    clipRequest++;
    stage.rig.playVrma(null, { fadeSec: 0 });
    state.pose.vrmaClipKey = null;
    status.textContent = '';
  });
  select(bodyOf('CAMERA'), 'Anchor', [['head', 'Head'], ['chest', 'Chest'], ['hips', 'Hips']],
    () => state.camera.anchorBone, anchor => { state.camera.anchorBone = anchor; stage.applyCamera(state.camera); });
  const inspector = mountLayerInspector(doc, dock, listen);
  const onionBody = bodyOf('ONION-SKIN REF');
  file(onionBody, 'Drop or choose reference', 'image/*', image => {
    if (image.type.startsWith('image/')) onion.setImage(image);
    else status.textContent = 'Choose an image file';
  });
  let opacity = .5, wipe = 1;
  range(onionBody, 'Opacity', 0, 1, .01, () => opacity, value => { opacity = value; onion.setOpacity(value); });
  range(onionBody, 'Split wipe', 0, 1, .01, () => wipe, value => { wipe = value; onion.setWipe(value); });
  select(onionBody, 'Blend', [['normal', 'Normal'], ['difference', 'Difference']], null, mode => onion.setBlend(mode));
  button(onionBody, 'Clear reference', () => onion.setImage(null));

  const jsonTools = make('div', dock, '', { className: 'studio-section' });
  const json = Object.assign(doc.createElement('textarea'), { rows: 3, spellcheck: false });
  field(jsonTools, 'ScenePresetV2 JSON', json);
  button(jsonTools, 'Copy JSON', async () => {
    json.value = codec.serializePreset(state);
    try {
      await navigator.clipboard.writeText(json.value);
      status.textContent = 'Preset copied';
    } catch {
      json.select();
      status.textContent = doc.execCommand('copy') ? 'Preset copied' : 'Preset selected for copying';
    }
  });
  button(jsonTools, 'Import JSON', () => applyJsonText(json.value));
  listen(doc.defaultView, 'keydown', event => {
    if (event.target.closest?.('input, textarea, select, [contenteditable]') || event.metaKey || event.ctrlKey || event.altKey) return;
    const action = { w: () => ik.setMode('translate'), e: () => ik.setMode('rotate'), ' ': ik.detach }[event.key.toLowerCase()];
    if (!action || (event.key === ' ' && event.target.closest?.('button, summary'))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    action();
  }, { capture: true });
  stage.applyPreset(state);
  ik.resetHistory();
  refresh();

  return {
    overlay: ik.overlay, update: ik.update, applyJsonText,
    getState: () => structuredClone(state),
    setSectionOpen(id, open) { const section = sections.get(id); if (section) section.open = open; },
    destroy() {
      destroyed = true;
      stage.rig.playVrma(null, { fadeSec: 0 });
      abort.abort(); ik.dispose(); onion.dispose(); stylesheet.remove(); dock.remove();
    },
  };
}
