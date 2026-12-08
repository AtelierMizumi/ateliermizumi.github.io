import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(__dirname, '..');
const FORBIDDEN_PATTERNS = [/makoto/i, /mitsuru/i, /PC000/i, /Player\.7z/i, /models\/private/i, /\.xps\b/i, /\.pmx\b/i];
const PRIVATE_IP_PATTERNS = [
  /(?<![.\d])192\.168\.\d{1,3}\.\d{1,3}(?![.\d])/,
  /(?:https?|wss?):\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(?![.\d])/,
  /(?<![.\d])172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}(?![.\d])/,
];

function collectInitialEntryGraph(distDir: string): string[] {
  const indexHtml = join(distDir, 'index.html');
  if (!existsSync(indexHtml)) return [];
  const html = readFileSync(indexHtml, 'utf8');
  const queue: string[] = [];
  const scriptRe = /<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = scriptRe.exec(html)) !== null) {
    const src = m[1].replace(/^\//, '');
    queue.push(join(distDir, src));
  }
  const visited = new Set<string>();
  const staticImportRe = /(?:^|[;}\s])import\s*(?:[^"'();]*?\s+from\s*)?["'](\.[^"']+\.js)["']/g;
  while (queue.length > 0) {
    const cur = resolve(queue.shift()!);
    if (visited.has(cur) || !existsSync(cur)) continue;
    visited.add(cur);
    const code = readFileSync(cur, 'utf8');
    let im: RegExpExecArray | null;
    while ((im = staticImportRe.exec(code)) !== null) {
      queue.push(resolve(dirname(cur), im[1]));
    }
  }
  return [...visited];
}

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

function scanDirForForbidden(dir: string, extraPatterns: RegExp[] = []): string[] {
  const hits: string[] = [];
  const textExts = /\.(ts|tsx|js|mjs|cjs|astro|css|html|json|md|svg|txt)$/i;
  const patterns = [...FORBIDDEN_PATTERNS, ...extraPatterns];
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

describe('IP & Bundle Guard (P1-T5)', () => {
  it('src/, public/, and dist/ contain zero references to private Atlus assets, makoto, mitsuru, PC000, or Player.7z, and 0 private IPs', () => {
    expect(scanDirForForbidden(join(ROOT, 'src'), PRIVATE_IP_PATTERNS)).toEqual([]);
    expect(scanDirForForbidden(join(ROOT, 'public'), PRIVATE_IP_PATTERNS)).toEqual([]);
    if (existsSync(join(ROOT, 'dist'))) {
      expect(scanDirForForbidden(join(ROOT, 'dist'), PRIVATE_IP_PATTERNS)).toEqual([]);
    }
  });

  it('public/ and dist/ contain zero VRM models or sample.vrm references', () => {
    const publicVrms = walkFiles(join(ROOT, 'public')).filter((f) => /\.vrm$/i.test(f));
    expect(publicVrms).toEqual([]);
    expect(existsSync(join(ROOT, 'public', 'models', 'private'))).toBe(false);
    if (existsSync(join(ROOT, 'dist'))) {
      const distFiles = walkFiles(join(ROOT, 'dist'));
      expect(distFiles.filter((f) => /\.vrm$/i.test(f))).toEqual([]);
      expect(scanDirForForbidden(join(ROOT, 'dist'), [/sample\.vrm/i])).toEqual([]);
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

  it('default visitor entry in dist/ does not bundle studio chunk and stays <= 30720 gzip bytes (NFR-02)', () => {
    const distDir = join(ROOT, 'dist');
    const astroDir = join(distDir, '_astro');
    if (!existsSync(astroDir)) return;
    const entryFiles = collectInitialEntryGraph(distDir);
    expect(entryFiles.length).toBeGreaterThan(0);

    let initialVisitorGzipBytes = 0;
    let studioBytesInVisitorEntry = 0;
    for (const f of entryFiles) {
      const raw = readFileSync(f);
      const gz = gzipSync(raw).length;
      initialVisitorGzipBytes += gz;
      const text = raw.toString('utf8');
      if (f.toLowerCase().includes('studio') || text.includes('__ATELIER_STUDIO_MOUNTED__')) {
        studioBytesInVisitorEntry += gz;
      }
      expect(text).not.toContain('__ATELIER_STUDIO_MOUNTED__');
    }
    expect(studioBytesInVisitorEntry).toBe(0);
    expect(initialVisitorGzipBytes).toBeLessThanOrEqual(30720);
  });
});
