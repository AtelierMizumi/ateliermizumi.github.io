import { describe, expect, it } from 'vitest';
import { SAMPLE_BASE, SAMPLE_FOR_CUE } from '../src/scripts/procedural-fx';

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
