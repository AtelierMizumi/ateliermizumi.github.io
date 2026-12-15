import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SAMPLE_BASE,
  SAMPLE_FOR_CUE,
  sampleGain,
} from '../src/scripts/procedural-fx';

const ROOT = resolve(__dirname, '..');
const SFX_DIR = resolve(ROOT, 'public/sfx/p3r');

// Independent empirical K_50ms (ITU-R BS.1770-4 short 50ms window) measured directly on decoded 48 kHz .ogg files
const EMPIRICAL_RAW_K50_LUFS: Record<string, number> = {
  '0000_Sys_Cursor.ogg': -11.9,
  '0001_ok_1.ogg': -14.2,
  '0002_cancel.ogg': -9.5,
  '0005_page.ogg': -9.8,
  '0008_error.ogg': -7.5,
  '0028_Sys_Configue_Switch.ogg': -11.9,
};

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

describe('P3R sample psychoacoustic short-transient loudness (K_50ms)', () => {
  const effK50 = (cue: keyof typeof SAMPLE_FOR_CUE): number => {
    const f = SAMPLE_FOR_CUE[cue]!;
    return EMPIRICAL_RAW_K50_LUFS[f] + 20 * Math.log10(sampleGain(f, cue));
  };

  it('keeps hover/cursor Ting strictly quieter (>= 2.0 dB below confirm & back) and inside [-27.0, -25.0] LUFS', () => {
    const cursorOut = effK50('cursor');
    const confirmOut = effK50('confirm');
    const backOut = effK50('back');
    expect(cursorOut).toBeGreaterThanOrEqual(-27.0);
    expect(cursorOut).toBeLessThanOrEqual(-25.0);
    expect(cursorOut).toBeLessThanOrEqual(Math.min(confirmOut, backOut) - 2.0);
  });

  it('keeps action/alert cues (confirm, back, page, toggle, error) balanced inside [-24.5, -21.0] LUFS', () => {
    for (const cue of ['confirm', 'back', 'page', 'toggle', 'error'] as const) {
      const out = effK50(cue);
      expect(out, `${cue} K_50ms`).toBeGreaterThanOrEqual(-24.5);
      expect(out, `${cue} K_50ms`).toBeLessThanOrEqual(-21.0);
    }
  });

  it.skipIf(!existsSync(SFX_DIR))('passes real-file ffmpeg/DSP audit on public/sfx/p3r/*.ogg', () => {
    const out = execFileSync('python3', [resolve(ROOT, 'scripts/audit-sfx-loudness.py')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(out).toContain('AUDIO DSP AUDIT PASS');
  });
});
