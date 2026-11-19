import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avatars, materialRole, palettes, resolveShot } from '../shots.js';

const views = ['home', 'projects', 'archive', 'article', 'about'];
const profiles = ['twist', 'alicia'];

test('five route shots share a rig vocabulary while adapting to avatar and aspect', () => {
  for (const view of views) {
    for (const avatar of profiles) {
      const narrow = resolveShot(view, avatars[avatar], 390 / 800);
      const wide = resolveShot(view, avatars[avatar], 1280 / 800);
      assert.equal(narrow.id, view);
      assert.ok(narrow.distance > wide.distance, `${avatar} / ${view} protects its portrait crop`);
      assert.equal(narrow.pose.head.length, 3);
      assert.equal(narrow.target.length, 2);
      assert.equal(narrow.is3D, view === 'home' || view === 'projects');
    }
    assert.notDeepEqual(resolveShot(view, avatars.twist, 1).target, resolveShot(view, avatars.alicia, 1).target);
  }
  const shots = views.map(view => resolveShot(view, avatars.twist, 1));
  assert.equal(new Set(shots.map(shot => JSON.stringify([shot.pose, shot.target, shot.yaw]))).size, views.length);
});

test('the resting and listening poses use the same seated legs and differ above the hips', () => {
  const rest = resolveShot('article', avatars.twist, 1);
  const playing = resolveShot('article', avatars.twist, 1, { playing: true });
  assert.deepEqual(rest.pose.leftUpperLeg, playing.pose.leftUpperLeg);
  assert.notDeepEqual(rest.pose.head, playing.pose.head);
  assert.notDeepEqual(rest.pose.rightLowerArm, playing.pose.rightLowerArm);
  assert.deepEqual(rest.target, playing.target);
});

test('untagged materials keep original pigment and water never crosses the face or eyes', () => {
  assert.equal(materialRole(avatars.twist, 'Face_00_SKIN'), 'skin');
  assert.equal(materialRole(avatars.alicia, 'Alicia_hair'), 'hair');
  assert.equal(materialRole(avatars.alicia, 'Alicia_eye'), 'ink');
  assert.equal(materialRole(avatars.alicia, 'optional-headset-material'), null);
  assert.equal(avatars.alicia.water.includes('Alicia_face'), false);
  assert.equal(avatars.twist.water.includes('EyeIris_00_EYE'), false);
  assert.notEqual(palettes.tide.cloth, palettes.dusk.cloth);
});
