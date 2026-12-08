// Ports Chirpy posts (_posts/*.md) into the Astro content collection and copies the images they reference.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const slugFromFilename = (name) => name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');

const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const DROP_KEYS = /^(layout|comments|toc):/;

const CALLOUT_META = {
  tldr: { cls: 'ds-callout ds-callout--tip', label: 'TL;DR' },
  info: { cls: 'ds-callout', label: 'Ghi chú' },
  tip: { cls: 'ds-callout ds-callout--tip', label: 'Mẹo' },
  warning: { cls: 'ds-callout ds-callout--warn', label: 'Lưu ý' },
  danger: { cls: 'ds-callout ds-callout--danger', label: 'Cảnh báo' },
};

export function transformDirectives(body) {
  const lines = body.split('\n');
  const out = [];
  let inFence = false;
  let openType = null;

  for (const raw of lines) {
    if (/^```/.test(raw.trimStart())) {
      inFence = !inFence;
      out.push(raw);
      continue;
    }
    if (inFence) {
      out.push(raw);
      continue;
    }
    const trimmed = raw.trim();
    if (openType && /^:::\s*$/.test(trimmed)) {
      out.push('', '</aside>');
      openType = null;
      continue;
    }
    const m = trimmed.match(/^:::(tldr|callout)(?:\{(.*)\})?$/);
    if (m && !openType) {
      const kind = m[1];
      let variant = kind;
      if (kind === 'callout') {
        const typeMatch = (m[2] ?? '').match(/type="([^"]+)"/);
        variant = typeMatch && CALLOUT_META[typeMatch[1]] ? typeMatch[1] : 'info';
      }
      const meta = CALLOUT_META[variant] ?? CALLOUT_META.info;
      openType = variant;
      out.push(`<aside class="${meta.cls}" data-label="${meta.label}">`, '');
      continue;
    }
    out.push(raw);
  }
  return out.join('\n');
}

function portOne(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('post has no front matter');
  let lines = m[1].split('\n').filter((l) => !DROP_KEYS.test(l));
  const titleLine = lines.find((l) => l.startsWith('title:')) ?? '';
  const langIdx = lines.findIndex((l) => l.startsWith('lang:'));
  let lang;
  if (langIdx >= 0) {
    const rawLang = lines[langIdx].replace(/^lang:\s*/, '').replace(/['"]/g, '').trim().toLowerCase();
    lang = rawLang.startsWith('vi') ? 'vi' : rawLang.startsWith('ja') ? 'ja' : 'en';
  } else {
    lang = VI.test(titleLine + m[2].slice(0, 2000)) ? 'vi' : 'en';
  }
  if (langIdx >= 0) lines[langIdx] = `lang: ${lang}`; else lines.push(`lang: ${lang}`);
  const body = transformDirectives(
    m[2]
      .replace(/^\{:\s*\.prompt-(\w+)\s*\}\s*$/gm, '<!-- prompt: $1 -->')
      .replace(/^\{:[^}\n]*\}\s*$/gm, ''),
  );
  return { out: `---\n${lines.join('\n')}\n---\n${body}`, body };
}

export function portPosts({ srcDir, destDir, assetsSrc, assetsDest }) {
  mkdirSync(destDir, { recursive: true });
  const used = new Set();
  let ported = 0;
  for (const f of readdirSync(srcDir).filter((n) => n.endsWith('.md')).sort()) {
    const { out, body } = portOne(readFileSync(join(srcDir, f), 'utf8'));
    writeFileSync(join(destDir, `${slugFromFilename(f)}.md`), out);
    for (const m of body.matchAll(/\/assets\/img\/posts\/([^/\s)]+)\//g)) used.add(m[1]);
    ported++;
  }
  let assets = 0;
  mkdirSync(assetsDest, { recursive: true });
  for (const dir of used) {
    const from = join(assetsSrc, dir);
    if (!existsSync(from)) throw new Error(`referenced image folder missing: ${from}`);
    cpSync(from, join(assetsDest, dir), { recursive: true });
    assets += readdirSync(from).length;
  }
  return { ported, assets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const repo = resolve(site, '..');
  rmSync(join(site, 'src/content/posts'), { recursive: true, force: true });
  const r = portPosts({ srcDir: join(repo, '_posts'), destDir: join(site, 'src/content/posts'),
    assetsSrc: join(repo, 'assets/img/posts'), assetsDest: join(site, 'public/assets/img/posts') });
  // /about/ (Chirpy tab): keep the URL; the page itself moves into Portfolio in S4
  mkdirSync(join(site, 'src/content/pages'), { recursive: true });
  // Drop external stat badges / remote images (vercel-hosted flaky 503s, imgur, bmc); the source tab stays untouched.
  const about = readFileSync(join(repo, '_tabs/about.md'), 'utf8')
    .replace(/^(icon|order|toc|date):.*\n/gm, '')
    .replace(/!\[header\]\(https:\/\/capsule-render\.vercel\.app[^\n]*\n*/g, '')
    .replace(/## GitHub Activity[\s\S]*?(?=## Support My Work|$)/, '')
    .replace(/## Support My Work[\s\S]*$/m, '')
    .trimEnd() + '\n';
  writeFileSync(join(site, 'src/content/pages/about.md'), about.replace(/^---\n/, '---\nlang: en\n'));
  console.log(`ported ${r.ported} posts, copied ${r.assets} images`);
}
