import { describe, expect, it } from 'vitest';
import { parsePlayerLink } from '../src/lib/player-links';

describe('parsePlayerLink', () => {
  it('maps Spotify links of every kind to the embed URL', () => {
    expect(parsePlayerLink('https://open.spotify.com/album/5DFy4n6tGVadO1bqkEQw1I?si=abc')).toEqual({
      source: 'spotify',
      embedUrl: 'https://open.spotify.com/embed/album/5DFy4n6tGVadO1bqkEQw1I?theme=0',
    });
    expect(parsePlayerLink('https://open.spotify.com/intl-ja/playlist/37i9dQZF1DX5RIoBpXsHyD')?.embedUrl).toBe(
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX5RIoBpXsHyD?theme=0',
    );
    expect(parsePlayerLink('spotify:track:4uLU6hMCjMI75M1A2tKUQC')?.source).toBe('spotify');
  });

  it('maps YouTube and YouTube Music links to the privacy-friendly embed host', () => {
    expect(parsePlayerLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s')).toEqual({
      source: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    });
    expect(parsePlayerLink('https://music.youtube.com/watch?v=dQw4w9WgXcQ')?.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(parsePlayerLink('https://youtu.be/dQw4w9WgXcQ')?.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(parsePlayerLink('https://music.youtube.com/playlist?list=OLAK5uy_abcDEF123')?.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/videoseries?list=OLAK5uy_abcDEF123',
    );
    expect(parsePlayerLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabc123')?.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?list=PLabc123',
    );
  });

  it('rejects anything else, including look-alike hosts and unsafe ids', () => {
    expect(parsePlayerLink('')).toBeNull();
    expect(parsePlayerLink('hello')).toBeNull();
    expect(parsePlayerLink('https://evil.example/open.spotify.com/album/abc')).toBeNull();
    expect(parsePlayerLink('https://open.spotify.com.evil.example/album/abc')).toBeNull();
    expect(parsePlayerLink('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parsePlayerLink('https://www.youtube.com/watch?v="><script>')).toBeNull();
    expect(parsePlayerLink('javascript:alert(1)')).toBeNull();
  });
});
