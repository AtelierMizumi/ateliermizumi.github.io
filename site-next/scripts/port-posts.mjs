// Ports Chirpy posts (_posts/*.md) into the Astro content collection and copies the images they reference.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const slugFromFilename = (name) => name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');

const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const DROP_KEYS = /^(layout|comments|toc):/;

function portOne(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('post has no front matter');
  let lines = m[1].split('\n').filter((l) => !DROP_KEYS.test(l));
  const titleLine = lines.find((l) => l.startsWith('title:')) ?? '';
  const langIdx = lines.findIndex((l) => l.startsWith('lang:'));
  let lang;
  if (langIdx >= 0) lang = lines[langIdx].replace(/^lang:\s*/, '').replace(/['"]/g, '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
  else lang = VI.test(titleLine + m[2].slice(0, 2000)) ? 'vi' : 'en';
  if (langIdx >= 0) lines[langIdx] = `lang: ${lang}`; else lines.push(`lang: ${lang}`);
  const body = m[2]
    .replace(/^\{:\s*\.prompt-(\w+)\s*\}\s*$/gm, '<!-- prompt: $1 -->')
    .replace(/^\{:[^}\n]*\}\s*$/gm, '');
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
  const about = readFileSync(join(repo, '_tabs/about.md'), 'utf8').replace(/^(icon|order|toc|date):.*\n/gm, '');
  writeFileSync(join(site, 'src/content/pages/about.md'), about.replace(/^---\n/, '---\nlang: en\n'));
  console.log(`ported ${r.ported} posts, copied ${r.assets} images`);
}
