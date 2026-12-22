import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseAboutItems } from '../src/lib/about-items';

describe('about items', () => {
  it('turns each bullet into a row with a kind picked from its emoji', () => {
    const items = parseAboutItems('## About Me\n\n- 👋 Hi there\n- 📫 Mail: [me@x.dev](mailto:me@x.dev)\n- 🎮 Play [osu!](https://osu.ppy.sh/u/x)\n');
    expect(items.map((i) => i.kind)).toEqual(['hi', 'mail', 'play']);
    expect(items[0].parts).toEqual(['Hi there']);
  });

  it('splits inline links out of the text instead of keeping markdown', () => {
    const [item] = parseAboutItems('- 📫 Email: [me@x.dev](mailto:me@x.dev)');
    expect(item.parts).toEqual(['Email: ', { text: 'me@x.dev', href: 'mailto:me@x.dev' }]);
  });

  it('ignores headings, blanks and non-bullet lines, and falls back to a generic kind', () => {
    const items = parseAboutItems('## Title\n\nplain\n- no emoji here\n');
    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe('note');
  });

  it('reads the real about.md as the four bullets the author wrote', () => {
    const md = readFileSync('src/content/pages/about.md', 'utf8');
    expect(parseAboutItems(md).map((i) => i.kind)).toEqual(['hi', 'school', 'mail', 'play']);
  });
});
