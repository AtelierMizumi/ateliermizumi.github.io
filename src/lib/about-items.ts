export type AboutKind = 'hi' | 'school' | 'mail' | 'play' | 'note';
export type AboutPart = string | { text: string; href: string };
export interface AboutItem {
  kind: AboutKind;
  parts: AboutPart[];
}

const KIND_BY_EMOJI: Record<string, AboutKind> = { '👋': 'hi', '👀': 'school', '📫': 'mail', '🎮': 'play' };
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Splits "a [b](c) d" into ['a ', {text:'b', href:'c'}, ' d'] so pages can render links without raw HTML. */
function splitLinks(line: string): AboutPart[] {
  const parts: AboutPart[] = [];
  let last = 0;
  for (const m of line.matchAll(LINK)) {
    if (m.index! > last) parts.push(line.slice(last, m.index));
    parts.push({ text: m[1], href: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

/** The markdown bullets of the About page, each as one menu row. about.md stays the single source of the text. */
export function parseAboutItems(md: string): AboutItem[] {
  const items: AboutItem[] = [];
  for (const raw of md.split('\n')) {
    const m = raw.match(/^-\s+(.*)$/);
    if (!m) continue;
    const text = m[1].trim();
    const emoji = [...text][0] ?? '';
    const kind = KIND_BY_EMOJI[emoji] ?? 'note';
    const body = KIND_BY_EMOJI[emoji] ? text.slice(emoji.length).trim() : text;
    items.push({ kind, parts: splitLinks(body) });
  }
  return items;
}
