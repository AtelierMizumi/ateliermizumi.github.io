export const CALLOUT_META = {
  tldr: { cls: 'ds-callout ds-callout--tip', label: 'TL;DR' },
  info: { cls: 'ds-callout', label: 'Ghi chú' },
  tip: { cls: 'ds-callout ds-callout--tip', label: 'Mẹo' },
  warning: { cls: 'ds-callout ds-callout--warn', label: 'Lưu ý' },
  danger: { cls: 'ds-callout ds-callout--danger', label: 'Cảnh báo' },
};

const OPEN_RE = /^:::(tldr|callout)(?:\{([^\n]*)\})?(?:\r?\n([\s\S]*))?$/;
const STANDALONE_OPEN_RE = /^:::(tldr|callout)(?:\{([^\n]*)\})?\s*$/;
const CLOSE_LINE_RE = /\r?\n:::\s*$/;
const STANDALONE_CLOSE_RE = /^:::\s*$/;

function resolveMeta(kind, rawAttrs = '') {
  if (kind === 'tldr') return CALLOUT_META.tldr;
  const normalized = rawAttrs.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  const typeMatch = normalized.match(/type=["']([^"']+)["']/);
  const variant = typeMatch && CALLOUT_META[typeMatch[1]] ? typeMatch[1] : 'info';
  return CALLOUT_META[variant] ?? CALLOUT_META.info;
}

function openAsideNode(meta) {
  return { type: 'html', value: `<aside class="${meta.cls}" data-label="${meta.label}">` };
}

/**
 * Sätteri MDAST plugin converting `:::tldr` and `:::callout{type="..."}` blocks
 * into `.ds-callout` `<aside>` wrappers without enabling global `:directive`
 * syntax (which would strip colons from times like `13:52`).
 */
export function atelierDirectivesPlugin() {
  const openDepthByDoc = new WeakMap();

  return {
    name: 'atelier-directives',
    paragraph(node, ctx) {
      const children = node.children;
      if (!Array.isArray(children) || children.length === 0) return;

      const first = children[0];
      const last = children[children.length - 1];
      if (first?.type !== 'text') return;

      const docKey = ctx.data ?? node;
      const openDepth = openDepthByDoc.get(docKey) ?? 0;

      // Case 1: Standalone closing `:::` paragraph for a multi-block callout.
      if (children.length === 1 && STANDALONE_CLOSE_RE.test(first.value.trim())) {
        if (openDepth > 0) {
          openDepthByDoc.set(docKey, openDepth - 1);
          ctx.replaceNode(node, { type: 'html', value: '</aside>' });
        }
        return;
      }

      // Case 2: Standalone opening `:::tldr` or `:::callout{type="..."}` paragraph.
      if (children.length === 1) {
        const standalone = first.value.trim().match(STANDALONE_OPEN_RE);
        if (standalone) {
          const meta = resolveMeta(standalone[1], standalone[2] ?? '');
          openDepthByDoc.set(docKey, openDepth + 1);
          ctx.replaceNode(node, openAsideNode(meta));
          return;
        }
      }

      // Case 3: Single-paragraph container (`:::tldr\nbody\n:::`).
      const openMatch = first.value.match(OPEN_RE);
      if (!openMatch) return;
      if (last?.type !== 'text' || !CLOSE_LINE_RE.test(last.value)) return;

      const meta = resolveMeta(openMatch[1], openMatch[2] ?? '');
      const nextChildren = children.map((child) => ({ ...child }));
      nextChildren[0].value = openMatch[3] ?? '';
      if (nextChildren.length === 1) {
        nextChildren[0].value = nextChildren[0].value.replace(CLOSE_LINE_RE, '').trimEnd();
      } else {
        const lastIdx = nextChildren.length - 1;
        nextChildren[lastIdx].value = nextChildren[lastIdx].value.replace(CLOSE_LINE_RE, '').trimEnd();
      }

      const filtered = nextChildren.filter((c) => !(c.type === 'text' && c.value === ''));
      const replacement = [openAsideNode(meta)];
      if (filtered.length > 0) {
        replacement.push({ type: 'paragraph', children: filtered });
      }
      replacement.push({ type: 'html', value: '</aside>' });
      ctx.replaceNode(node, replacement);
    },
  };
}
