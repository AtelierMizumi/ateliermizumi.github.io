import { describe, it, expect, beforeEach } from 'vitest';
import { createMusicPlayer } from '../src/scripts/music-player';

describe('Clean-room interactive MP3 + Synth MusicPlayer', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    };
  });

  it('starts paused (zero autoplay) with built-in Midnight Ambient procedural demo track', () => {
    const mp = createMusicPlayer();
    const st = mp.getState();
    expect(st.playing).toBe(false);
    expect(st.tracks.length).toBeGreaterThanOrEqual(1);
    expect(st.tracks[0].kind).toBe('procedural');
    expect(mp.sampleAudioEnergy()).toEqual({ level: 0, bass: 0, mid: 0, playing: false });
  });

  it('toggles play/pause on explicit user trigger and produces bounded audio energy when playing', async () => {
    const mp = createMusicPlayer();
    await mp.play();
    expect(mp.getState().playing).toBe(true);
    const e = mp.sampleAudioEnergy(0.5);
    expect(e.playing).toBe(true);
    expect(e.level).toBeGreaterThan(0);
    expect(e.bass).toBeGreaterThanOrEqual(0);
    expect(e.bass).toBeLessThanOrEqual(1);

    mp.pause();
    expect(mp.getState().playing).toBe(false);
    expect(mp.sampleAudioEnergy(0.6).playing).toBe(false);
  });

  it('adds local audio files cleanly and supports next/prev track switching', async () => {
    const mp = createMusicPlayer();
    const fakeFiles = [
      { name: 'midnight-loop.mp3', type: 'audio/mpeg' } as unknown as File,
      { name: 'velvet-chord.ogg', type: 'audio/ogg' } as unknown as File,
    ];
    mp.addLocalFiles(fakeFiles, (f) => `blob:test/${f.name}`);
    expect(mp.getState().tracks.length).toBe(3);
    mp.next();
    expect(mp.getState().currentIndex).toBe(1);
    expect(mp.getState().currentTrack?.title).toContain('midnight-loop');
    mp.prev();
    expect(mp.getState().currentIndex).toBe(0);
  });
});
