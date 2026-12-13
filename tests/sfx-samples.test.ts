import { describe, expect, it } from 'vitest';
import {
  SAMPLE_BASE,
  SAMPLE_FOR_CUE,
  SAMPLE_MEASURED_LUFS,
  SAMPLE_SE_SCALE,
  SAMPLE_TARGET_LUFS,
  sampleGain,
} from '../src/scripts/procedural-fx';

// Mapping verified against footage 4d6x1CIgLSc (docs/rebuild/site/2026-12-13-sfx-cue-mapping.md)
describe('P3R sample cue mapping', () => {
  it('maps UI cues to the verified game cue files', () => {
    expect(SAMPLE_BASE).toBe('/sfx/p3r/');
    expect(SAMPLE_FOR_CUE.cursor).toBe('0000_Sys_Cursor.ogg');
    expect(SAMPLE_FOR_CUE.select).toBe('0000_Sys_Cursor.ogg');
    expect(SAMPLE_FOR_CUE.confirm).toBe('0001_ok_1.ogg');
    expect(SAMPLE_FOR_CUE.back).toBe('0002_cancel.ogg');
    expect(SAMPLE_FOR_CUE.page).toBe('0005_page.ogg');
    expect(SAMPLE_FOR_CUE.error).toBe('0008_error.ogg');
    expect(SAMPLE_FOR_CUE.toggle).toBe('0028_Sys_Configue_Switch.ogg');
  });
  it('keeps the wipe cue silent (no game counterpart)', () => {
    expect(SAMPLE_FOR_CUE.wipe).toBeNull();
  });
});

// Loudness: every mapped cue is normalized to -25 LUFS, then scaled to 60% of the SFX level.
// Measured offline with ffmpeg ebur128 on the file looped 16x (short clips are below the gate alone).
describe('P3R sample loudness normalization', () => {
  const files = [...new Set(Object.values(SAMPLE_FOR_CUE).filter((f): f is string => f !== null))];

  it('uses the agreed target and SFX scale', () => {
    expect(SAMPLE_TARGET_LUFS).toBe(-25);
    expect(SAMPLE_SE_SCALE).toBe(0.6);
  });

  it('has a measured loudness for every mapped sample', () => {
    for (const f of files) expect(Number.isFinite(SAMPLE_MEASURED_LUFS[f])).toBe(true);
  });

  it('brings every cue to -25 LUFS before the 60% scale', () => {
    // effective output loudness = measured + 20*log10(gain) must be -25 + 20*log10(0.6)
    const expected = SAMPLE_TARGET_LUFS + 20 * Math.log10(SAMPLE_SE_SCALE);
    for (const f of files) {
      const out = SAMPLE_MEASURED_LUFS[f] + 20 * Math.log10(sampleGain(f));
      expect(out).toBeCloseTo(expected, 6);
    }
  });
});
