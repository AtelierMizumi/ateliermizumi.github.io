import { describe, expect, it } from 'vitest';
import {
  BLOB_MS,
  DROP_MS,
  blobPolygon,
  getTransitionState,
} from '../src/scripts/transitions';
import {
  createProceduralAudio,
  generateConfettiPolygons,
} from '../src/scripts/procedural-fx';

describe('PR-T2: Procedural FX & Audio Seam', () => {
  it('generates deterministic 3-4 vertex polygon specs without external assets', () => {
    const a = generateConfettiPolygons(42, 16);
    const b = generateConfettiPolygons(42, 16);
    expect(a).toHaveLength(16);
    expect(a).toEqual(b);
    for (const p of a) {
      expect([3, 4]).toContain(p.vertices.length);
      expect(p.blend).toBe('lighter');
    }
  });

  it('keeps procedural audio muted by default and safe in non-DOM environments', () => {
    const audio = createProceduralAudio();
    expect(audio.muted).toBe(true);
    expect(() => audio.play('select')).not.toThrow();
    expect(audio.toggle()).toBe(false);
    expect(audio.muted).toBe(false);
    for (const cue of ['select', 'cursor', 'confirm', 'back', 'wipe', 'page', 'error', 'toggle', 'mp3Click', 'layoutSwitch'] as const) {
      expect(() => audio.play(cue)).not.toThrow();
    }
    expect(audio.setMuted(true)).toBe(true);
  });
});

describe('PR-T2: Calibrated P3R Transition Constants & State', () => {
  it('uses calibrated 250ms forward blot and 250ms reverse 2-bubble timing', () => {
    expect(BLOB_MS).toBe(250);
    expect(DROP_MS).toBe(250);
  });

  it('produces 72-vertex organic blob polygons and valid initial FSM state', () => {
    const poly = blobPolygon(200, 200, 120, 0.5, 72);
    const matches = poly.match(/[\d.-]+px\s+[\d.-]+px/g) ?? [];
    expect(matches).toHaveLength(72);
    expect(getTransitionState()).toBe('IDLE');
  });
});
