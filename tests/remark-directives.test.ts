import { describe, it, expect } from 'vitest';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
// @ts-expect-error plain .mjs plugin
import { atelierDirectivesPlugin, CALLOUT_META } from '../src/lib/remark-directives.mjs';

async function renderMd(markdown: string) {
  const processor = await createSatteriMarkdownProcessor({
    mdastPlugins: [atelierDirectivesPlugin()],
  });
  const res = await processor.render(markdown);
  return res.code;
}

describe('atelierDirectivesPlugin (Satteri mdastPlugin)', () => {
  it('transforms :::tldr into a tip aside with inline formatting and strips syntax', async () => {
    const html = await renderMd(':::tldr\nTóm tắt **đậm** và [liên kết](/a).\n:::');
    expect(html).toContain('<aside class="ds-callout ds-callout--tip" data-label="TL;DR">');
    expect(html).toContain('<strong>đậm</strong>');
    expect(html).toContain('<a href="/a">liên kết</a>');
    expect(html).toContain('</aside>');
    expect(html).not.toContain(':::tldr');
  });

  it('maps callout variants (info, tip, warning, danger) and defaults unknown variant to info', async () => {
    for (const [variant, meta] of Object.entries(CALLOUT_META)) {
      if (variant === 'tldr') continue;
      const html = await renderMd(`:::callout{type="${variant}"}\nNội dung ${variant}.\n:::`);
      expect(html, variant).toContain(`<aside class="${meta.cls}" data-label="${meta.label}">`);
      expect(html, variant).toContain(`Nội dung ${variant}.`);
      expect(html, variant).toContain('</aside>');
    }
    const fallback = await renderMd(':::callout{type="unknown"}\nFallback body.\n:::');
    expect(fallback).toContain('<aside class="ds-callout" data-label="Ghi chú">');
  });

  it('supports multi-block callouts containing paragraphs and lists', async () => {
    const html = await renderMd(':::callout{type="warning"}\n\nĐoạn một.\n\n- Mục 1\n- Mục 2\n\n:::');
    expect(html).toContain('<aside class="ds-callout ds-callout--warn" data-label="Lưu ý">');
    expect(html).toContain('<p>Đoạn một.</p>');
    expect(html).toContain('<li>Mục 1</li>');
    expect(html).toContain('</aside>');
  });

  it('leaves fenced code blocks and colons in prose (e.g. 13:52, std::vector) untouched', async () => {
    const html = await renderMd('Giờ họp 13:52 dùng `std::vector`.\n\n```md\n:::tldr\nInside fence.\n:::\n```\n');
    expect(html).toContain('13:52');
    expect(html).toContain('std::vector');
    expect(html).toContain(':::tldr');
    expect(html).not.toContain('<aside');
  });
});
