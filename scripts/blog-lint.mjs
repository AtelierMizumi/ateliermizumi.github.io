#!/usr/bin/env node
// Blog post linter. Usage: npm run blog:lint -- <post.md> [more.md ...]
// Output is one issue per line, written so a small model can fix it: "file:line level [rule] what is wrong. Fix: what to do."
import { readFileSync, existsSync } from 'node:fs';
import { basename, dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

export const STATUSES = ['brief', 'draft', 'review', 'published'];
export const LEAF = { // ::name{attrs}
  shot: ['id', 'alt', 'caption', 'ask'],
  video: ['alt', 'caption'],            // plus src or yt
  chart: ['data', 'alt', 'caption'],
  compare: ['before', 'after', 'alt', 'caption'],
};
export const CONTAINER = ['tldr', 'callout', 'steps', 'details', 'terminal']; // :::name{attrs} ... :::
const ANCHOR_LEAF = ['shot', 'video', 'chart', 'compare'], ANCHOR_CONTAINER = ['callout', 'terminal'];
const CALLOUTS = ['info', 'tip', 'warning', 'danger'];
export const MAX_GAP_WORDS = 400;
export const BANNED = ['tuyệt vời', 'đột phá', 'siêu nhanh', 'hoàn hảo', 'game-changer', 'game changer', 'cách mạng', 'tuyệt đỉnh', 'đỉnh cao',
  'không thể tin', 'bạn sẽ ngạc nhiên', 'đáng kinh ngạc', 'trong thế giới ngày nay', 'hãy cùng khám phá', 'hãy cùng nhau'];
export const HEDGES = ['có lẽ', 'chắc là', 'hình như', 'mình nghĩ là', 'mình đoán'];

const attrs = (s) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

/** @returns {{line:number, level:'error'|'warn', rule:string, msg:string}[]} */
export function lintPost(text, { slug, fileExists = () => true } = {}) {
  const out = [];
  const add = (line, level, rule, msg) => out.push({ line, level, rule, msg });

  // ---- front matter
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) { add(1, 'error', 'front-matter', 'No front matter. Fix: start the file with a --- block (see TEMPLATE.md).'); return out; }
  let fm = {};
  try { fm = YAML.parse(m[1]) ?? {}; } catch (e) { add(1, 'error', 'front-matter', `Front matter is not valid YAML (${e.message.split('\n')[0]}). Fix: quote titles that contain a colon.`); return out; }
  const bodyStart = m[0].split('\n').length - 1;
  for (const k of ['title', 'date', 'description', 'lang']) if (!fm[k]) add(1, 'error', 'front-matter', `Missing "${k}". Fix: add ${k}: ... to the front matter.`);
  for (const k of ['categories', 'tags']) if (!Array.isArray(fm[k]) || !fm[k].length) add(1, 'error', 'front-matter', `"${k}" must be a non-empty list. Fix: ${k}: [a, b].`);
  if (typeof fm.draft !== 'boolean') add(1, 'error', 'front-matter', 'Missing "draft: true|false". Fix: new posts use draft: true.');
  if (!STATUSES.includes(fm.editorial_status)) add(1, 'error', 'front-matter', `editorial_status must be one of ${STATUSES.join(', ')}. Fix: use "draft" while writing.`);
  else if (fm.draft === false && fm.editorial_status !== 'published') add(1, 'error', 'front-matter', 'draft: false but editorial_status is not "published". Fix: keep draft: true until the author publishes.');
  else if (fm.draft === true && fm.editorial_status === 'published') add(1, 'error', 'front-matter', 'editorial_status is "published" but draft: true. Fix: set draft: false, or lower the status.');
  const published = fm.draft === false;
  if ([].concat(fm.categories ?? []).some((c) => String(c).includes('case-study')) && !(fm.source_revision && fm.verified_on))
    add(1, 'error', 'evidence-missing', 'Case study without source_revision and verified_on. Fix: add the commit hash you read and the date you verified it, or ask the author.');

  // ---- body walk
  const lines = text.split('\n').slice(bodyStart);
  const at = (i) => bodyStart + i + 1;
  let fence = null, words = 0, tldrSeen = false, headingSeen = false, tldrChecked = false;
  const open = []; const anchors = []; const shots = [];
  let hedges = 0, todo = 0, lowered = '';
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    const f = line.match(/^```(\w*)/);
    if (f) {
      if (fence === null) { fence = f[1] || ''; if (fence === 'mermaid') anchors.push({ at: words, line: at(i) }); }
      else fence = null;
      return;
    }
    if (fence !== null) { if (/TODO\(author\)/.test(line)) todo++; return; }
    if (/TODO\(author\)/.test(line)) todo++;
    // directives
    if (/^:::\s*$/.test(line)) { if (!open.length) add(at(i), 'error', 'directive-unclosed', 'A closing ::: with nothing open. Fix: delete it or add the opening :::name line.'); else open.pop(); return; }
    let d = line.match(/^:::([a-z]+)(\{.*\})?$/);
    if (d) {
      if (!CONTAINER.includes(d[1])) add(at(i), 'error', 'directive-unknown', `Unknown block ":::${d[1]}". Fix: use one of ${CONTAINER.join(', ')}.`);
      else {
        open.push({ name: d[1], line: at(i) });
        if (d[1] === 'tldr' && !headingSeen) tldrSeen = true;
        if (d[1] === 'callout' && !CALLOUTS.includes(attrs(d[2] ?? '').type)) add(at(i), 'error', 'directive-attrs', `callout needs type="${CALLOUTS.join('|')}". Fix: :::callout{type="info"}.`);
        if (ANCHOR_CONTAINER.includes(d[1])) anchors.push({ at: words, line: at(i) });
      }
      return;
    }
    d = line.match(/^::([a-z]+)\{(.*)\}$/);
    if (d) {
      const need = LEAF[d[1]];
      if (!need) { add(at(i), 'error', 'directive-unknown', `Unknown block "::${d[1]}". Fix: use one of ${Object.keys(LEAF).join(', ')}.`); return; }
      const a = attrs(d[2]);
      const miss = need.filter((k) => !a[k]);
      if (d[1] === 'video' && !a.src && !a.yt) miss.push('src or yt');
      if (miss.length) add(at(i), 'error', d[1] === 'shot' ? 'shot-attrs' : 'directive-attrs', `::${d[1]} is missing ${miss.join(', ')}. Fix: add ${miss.map((k) => k + '="..."').join(' ')}.`);
      if (d[1] === 'shot' && a.id) shots.push({ id: a.id, line: at(i) });
      if (ANCHOR_LEAF.includes(d[1])) anchors.push({ at: words, line: at(i) });
      return;
    }
    if (/^::/.test(line)) { add(at(i), 'error', 'directive-unknown', 'Malformed block line. Fix: ::name{key="value"} on one line, or :::name ... :::.'); return; }
    // headings, images, prose
    if (/^# /.test(line)) add(at(i), 'error', 'heading-h1', 'An h1 in the body. Fix: the title comes from front matter; start body headings at ##.');
    if (/^## /.test(line)) { headingSeen = true; if (!tldrChecked) { tldrChecked = true; if (!tldrSeen) add(at(i), 'error', 'tldr-missing', 'No :::tldr before the first ## heading. Fix: open with :::tldr (2-3 sentences) ::: .'); } }
    if (/!\[\]\(/.test(line)) add(at(i), 'error', 'image-alt', 'Image with empty alt text. Fix: describe the picture in the brackets.');
    words += line.split(/\s+/).filter(Boolean).length;
    lowered += line.toLowerCase() + '\n';
    const l = line.toLowerCase();
    for (const b of BANNED) if (l.includes(b)) add(at(i), 'error', 'voice-banned', `Banned phrase "${b}". Fix: say what happened in plain words; no hype.`);
    for (const h of HEDGES) hedges += l.split(h).length - 1;
  });
  open.forEach((o) => add(o.line, 'error', 'directive-unclosed', `:::${o.name} is never closed. Fix: add a line with just ::: after its content.`));
  if (!tldrChecked && !tldrSeen) add(bodyStart + 1, 'error', 'tldr-missing', 'No :::tldr in the post. Fix: open with :::tldr (2-3 sentences) ::: .');
  if (hedges > 2) add(bodyStart + 1, 'warn', 'voice-hedge', `${hedges} hedges ("có lẽ", "chắc là", "hình như", ...). Fix: keep at most 2 per post; state things plainly or leave them out.`);
  if (fm.lang === 'vi' && !lowered.includes('mình')) add(bodyStart + 1, 'warn', 'voice-mình', 'No first person ("mình"). Fix: write as the author, "mình" for I and "bạn" for the reader.');
  if (todo) add(1, published ? 'error' : 'warn', 'todo-author', `${todo} TODO(author) left. Fix: ${published ? 'resolve all before publishing' : 'the author fills these in; do not invent the answer'}.`);
  for (const s of shots) if (!fileExists(`img/posts/${slug}/${s.id}`)) add(s.line, published ? 'error' : 'warn', 'shot-file', `No image file for shot "${s.id}". Fix: the author adds public/img/posts/${slug}/${s.id}.png (or .jpg/.webp/.svg).`);
  // anchor spacing
  const pts = [{ at: 0, line: bodyStart + 1 }, ...anchors, { at: words, line: bodyStart + lines.length }];
  for (let k = 1; k < pts.length; k++) if (pts[k].at - pts[k - 1].at > MAX_GAP_WORDS)
    add(pts[k].line, 'warn', 'anchor-gap', `${pts[k].at - pts[k - 1].at} words with no visual block (limit ${MAX_GAP_WORDS}). Fix: add a ::shot, mermaid diagram, :::terminal, :::callout, ::chart or ::compare before this line.`);
  return out.sort((x, y) => x.line - y.line);
}

// ---- CLI
const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('Usage: npm run blog:lint -- <post.md> [...]'); process.exit(2); }
  let errors = 0, warns = 0;
  for (const f of files) {
    const slug = basename(f).replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.(md|mdx)$/, '');
    const exists = (p) => ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].some((e) => existsSync(join(here, '..', 'public', `${p}.${e}`)));
    const issues = lintPost(readFileSync(f, 'utf8'), { slug, fileExists: exists });
    for (const i of issues) { console.log(`${f}:${i.line} ${i.level} [${i.rule}] ${i.msg}`); i.level === 'error' ? errors++ : warns++; }
  }
  console.log(`${errors} error(s), ${warns} warning(s)`);
  process.exit(errors ? 1 : 0);
}
