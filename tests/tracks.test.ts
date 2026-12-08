import { describe, it, expect } from 'vitest';
import { tracks } from '../src/data/tracks';
describe('tracks', () => {
  it('every entry names its title, artist, source and license', () => {
    for (const t of tracks) for (const k of ['title', 'artist', 'src', 'license'] as const) expect(t[k].trim()).not.toBe('');
  });
});
