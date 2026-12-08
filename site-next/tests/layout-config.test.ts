import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_ATELIER_CONFIG,
  readAtelierConfig,
  writeAtelierConfig,
  resetAtelierConfig,
  toggleLayoutMode,
  sanitizeAtelierConfig,
  isReducedMotion,
} from '../src/scripts/layout-config';

describe('Atelier layout & user config store', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    };
  });

  it('returns safe defaults when storage is empty or malformed', () => {
    expect(DEFAULT_ATELIER_CONFIG.motionMode).toBe('auto');
    expect(readAtelierConfig()).toEqual(DEFAULT_ATELIER_CONFIG);
    (globalThis as any).localStorage.setItem('atelier.config.v1', '{broken-json');
    expect(readAtelierConfig()).toEqual(DEFAULT_ATELIER_CONFIG);
  });

  it('clamps volumes, validates enums, persists writes, and toggles layoutMode', () => {
    const saved = writeAtelierConfig({
      layoutMode: 'mp3-dock',
      sfxEnabled: true,
      sfxVolume: 1.8,
      musicVolume: -0.4,
      waterQuality: 'eco',
      mp3PropVisible: false,
      motionMode: 'reduced',
    });
    expect(saved.layoutMode).toBe('mp3-dock');
    expect(saved.sfxVolume).toBe(1);
    expect(saved.musicVolume).toBe(0);
    expect(saved.waterQuality).toBe('eco');
    expect(saved.mp3PropVisible).toBe(false);
    expect(saved.motionMode).toBe('reduced');
    expect(readAtelierConfig()).toEqual(saved);

    expect(sanitizeAtelierConfig({ motionMode: 'full' }).motionMode).toBe('full');
    expect(sanitizeAtelierConfig({ motionMode: 'bogus' }).motionMode).toBe('auto');

    const nextMode = toggleLayoutMode();
    expect(nextMode).toBe('classic');
    expect(readAtelierConfig().layoutMode).toBe('classic');

    expect(resetAtelierConfig()).toEqual(DEFAULT_ATELIER_CONFIG);
  });

  it('resolves 3-state motionMode (auto/full/reduced) against system prefers-reduced-motion', () => {
    const prevMatchMedia = (globalThis as any).matchMedia;
    try {
      (globalThis as any).matchMedia = () => ({ matches: false });
      expect(isReducedMotion({ motionMode: 'auto' })).toBe(false);
      expect(isReducedMotion({ motionMode: 'full' })).toBe(false);
      expect(isReducedMotion({ motionMode: 'reduced' })).toBe(true);

      (globalThis as any).matchMedia = () => ({ matches: true });
      expect(isReducedMotion({ motionMode: 'auto' })).toBe(true);
      expect(isReducedMotion({ motionMode: 'full' })).toBe(false);
      expect(isReducedMotion({ motionMode: 'reduced' })).toBe(true);
    } finally {
      (globalThis as any).matchMedia = prevMatchMedia;
    }
  });
});
