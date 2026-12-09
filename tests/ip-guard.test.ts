import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const PRIVATE_IP_PATTERNS = [
  /(?<![.\d])192\.168\.\d{1,3}\.\d{1,3}(?![.\d])/,
  /(?:https?|wss?):\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(?![.\d])/,
  /(?<![.\d])172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}(?![.\d])/,
];

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function scanDirForPatterns(dir: string, patterns: RegExp[]): string[] {
  const hits: string[] = [];
  const textExts = /\.(ts|tsx|js|mjs|cjs|astro|css|html|json|md|svg|txt)$/i;
  for (const file of walkFiles(dir)) {
    if (file.endsWith('ip-guard.test.ts')) continue;
    if (!textExts.test(file)) continue;
    const content = readFileSync(file, 'utf8');
    for (const pat of patterns) {
      if (pat.test(content)) hits.push(`${file}: matched ${pat}`);
    }
  }
  return hits;
}

describe('Site Security & Integrity', () => {
  it('src/, public/, and dist/ contain zero private LAN IPs', () => {
    expect(scanDirForPatterns(join(ROOT, 'src'), PRIVATE_IP_PATTERNS)).toEqual([]);
    expect(scanDirForPatterns(join(ROOT, 'public'), PRIVATE_IP_PATTERNS)).toEqual([]);
    if (existsSync(join(ROOT, 'dist'))) {
      expect(scanDirForPatterns(join(ROOT, 'dist'), PRIVATE_IP_PATTERNS)).toEqual([]);
    }
  });

  it('self-hosted Be Vietnam Pro woff2 fonts exist in public/fonts/', () => {
    const fontsDir = join(ROOT, 'public', 'fonts');
    expect(existsSync(fontsDir)).toBe(true);
    const files = readdirSync(fontsDir).filter((f) => f.endsWith('.woff2'));
    expect(files.some((f) => /be-vietnam-pro.*900.*italic/i.test(f))).toBe(true);
    expect(files.some((f) => /be-vietnam-pro.*400/i.test(f))).toBe(true);
  });

  it('MAIN preset conforms strictly to ScenePresetV2 schema with p3r-closeup-soft profile', () => {
    const presetPath = join(ROOT, 'src', 'data', 'presets', 'main.json');
    expect(existsSync(presetPath)).toBe(true);
    const preset = JSON.parse(readFileSync(presetPath, 'utf8'));
    expect(preset.version).toBe(2);
    expect(preset.sceneId).toBe('main');
    expect(preset.shaderProfile).toBe('p3r-closeup-soft');
    expect(preset.characterMode).toBe('hero');
    expect(preset.lookdev?.face).toBeDefined();
    expect(preset.lookdev?.hair).toBeDefined();
    expect(preset.lookdev?.outlines).toBeDefined();
    expect(preset.camera?.anchorBone).toBe('head');
    expect(typeof preset.camera?.fovDeg).toBe('number');
    expect(preset.pose?.boneOffsetsRad).toBeDefined();
    expect(preset.props?.active).toEqual([]);
  });
});
