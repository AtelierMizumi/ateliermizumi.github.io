import { describe, expect, it } from 'vitest';
import { projects } from '../src/data/projects';
import { PROJECTS_I18N, SUPPORTED_LOCALES } from '../src/lib/i18n';

describe('pinned projects', () => {
  it('pins 4 featured and 5 compact personal projects in a fixed order', () => {
    expect(projects.filter((p) => p.tier === 'featured').map((p) => p.name)).toEqual([
      'p3r-reload-menu',
      'mizu-l2d',
      'dotfiles',
      'Atelier6K / Atelier6K HE',
    ]);
    expect(projects.filter((p) => p.tier === 'compact').map((p) => p.name)).toEqual([
      'p3r-linux-rice',
      'nixos-kde-config',
      'osu-farm-downloader',
      'clawd-kitchen',
      'azurlane-daily-tools',
    ]);
  });

  it('leaves out coursework and unfinished work', () => {
    const names = projects.map((p) => p.name);
    for (const out of ['TravelAI', 'AbleAI', 'miraigo', 'KotobaFlow', 'RiceBoot', 'mizu-fetch']) {
      expect(names).not.toContain(out);
    }
  });

  it('gives every project a primary link and keeps external links safe', () => {
    for (const p of projects) {
      expect(p.links.length, p.name).toBeGreaterThan(0);
      for (const l of p.links) {
        if (l.external) expect(l.href.startsWith('https://'), `${p.name} ${l.label}`).toBe(true);
        else expect(l.href.startsWith('/'), `${p.name} ${l.label}`).toBe(true);
      }
    }
  });

  it('has a blurb in every language for every project', () => {
    for (const lang of SUPPORTED_LOCALES) {
      for (const p of projects) {
        expect(PROJECTS_I18N[lang][p.name]?.blurb.trim(), `${lang}.${p.name}`).toBeTruthy();
      }
    }
  });
});
