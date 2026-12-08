import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module
import { lintPost } from '../scripts/blog-lint.mjs';

type Issue = { line: number; level: 'error' | 'warn'; rule: string; msg: string };
const fm = (extra = '', draft = true) => `---
title: "Một bài thử"
date: 2026-11-20
description: "Mô tả ngắn của bài thử."
lang: vi
categories: [Projects]
tags: [thu]
draft: ${draft}
editorial_status: ${draft ? 'draft' : 'published'}
${extra}---
`;
const shot = (id = 'a', alt = 'Ảnh thử') => `::shot{id="${id}" alt="${alt}" caption="Chú thích" ask="Chụp màn hình thử"}`;
const body = (extra = '') => `:::tldr
Mình thử một thứ nhỏ và ghi lại kết quả.
:::

${shot()}

## Phần một

Mình làm thử một việc. ${extra}
`;
const good = (opts: { extra?: string; draft?: boolean; body?: string } = {}) => fm(opts.extra, opts.draft) + (opts.body ?? body());
const run = (t: string, exists = () => true): Issue[] => lintPost(t, { slug: 'thu', fileExists: exists });
const rules = (t: string, exists?: () => boolean) => run(t, exists).map((i) => `${i.level}:${i.rule}`);
const words = (n: number) => Array.from({ length: n }, (_, i) => `chu${i}`).join(' ');

describe('blog-lint', () => {
  it('accepts a well-formed draft', () => { expect(run(good()).filter((i) => i.level === 'error')).toEqual([]); });
  it('requires front matter fields', () => { expect(rules(good().replace(/description:.*\n/, ''))).toContain('error:front-matter'); });
  it('rejects an unknown editorial_status', () => { expect(rules(good().replace('editorial_status: draft', 'editorial_status: ready'))).toContain('error:front-matter'); });
  it('rejects unknown directives', () => { expect(rules(good({ body: body() + '\n::foo{a="b"}\n' }))).toContain('error:directive-unknown'); });
  it('rejects a container directive that is never closed', () => { expect(rules(good({ body: body() + '\n:::callout{type="info"}\nChữ\n' }))).toContain('error:directive-unclosed'); });
  it('requires id, alt, caption and ask on a shot', () => { expect(rules(good({ body: body() + '\n::shot{id="b"}\n' }))).toContain('error:shot-attrs'); });
  it('flags banned marketing words', () => { expect(rules(good({ body: body('Kết quả thật tuyệt vời.') }))).toContain('error:voice-banned'); });
  it('flags more than two hedges', () => { expect(rules(good({ body: body('Có lẽ vậy, chắc là thế, hình như đúng.') }))).toContain('warn:voice-hedge'); });
  it('flags a stretch of text with no visual anchor', () => { expect(rules(good({ body: body(words(500)) }))).toContain('warn:anchor-gap'); });
  it('counts a mermaid fence as an anchor', () => {
    const t = good({ body: `:::tldr\nMình thử.\n:::\n\n## A\n\n${words(300)}\n\n\`\`\`mermaid\ngraph LR; A-->B\n\`\`\`\n\n${words(300)}\n` });
    expect(rules(t)).not.toContain('warn:anchor-gap');
  });
  it('requires a tldr before the first heading', () => { expect(rules(good({ body: '## A\n\nMình thử.\n\n' + shot() + '\n' }))).toContain('error:tldr-missing'); });
  it('warns on TODO(author) in a draft and errors when published', () => {
    const t = (draft: boolean) => good({ draft, body: body('TODO(author): điền chỗ này') });
    expect(rules(t(true))).toContain('warn:todo-author');
    expect(rules(t(false))).toContain('error:todo-author');
  });
  it('reports a shot without its image file', () => {
    expect(rules(good(), () => false)).toContain('warn:shot-file');
    expect(rules(good({ draft: false }), () => false)).toContain('error:shot-file');
  });
  it('requires evidence fields for case studies', () => {
    expect(rules(good({ extra: 'categories_extra: x\n' }).replace('[Projects]', '[case-study]'))).toContain('error:evidence-missing');
    expect(rules(good({ extra: 'source_revision: abc1234\nverified_on: 2026-11-09\n' }).replace('[Projects]', '[case-study]'))).not.toContain('error:evidence-missing');
  });
  it('forbids an h1 in the body', () => { expect(rules(good({ body: body() + '\n# Tiêu đề\n' }))).toContain('error:heading-h1'); });
  it('requires alt text on markdown images', () => { expect(rules(good({ body: body() + '\n![](/x.png)\n' }))).toContain('error:image-alt'); });
  it('requires the author voice ("mình") in vi posts', () => { expect(rules(good({ body: body().replaceAll('Mình', 'Tôi').replaceAll('mình', 'tôi') }))).toContain('warn:voice-mình'); });
});
