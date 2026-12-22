import { describe, it, expect } from 'vitest';
import { parseLogRecord, toMilestones, type DevLogEntry } from '../src/lib/devlog';

const FS = '\x1f';

describe('dev log: parsing one git record', () => {
  it('reads hash, author date, conventional type and scope, subject and body', () => {
    const e = parseLogRecord(['a1b2c3d', '2026-11-16T10:00:00+07:00', 'feat(site-next): scaffold the Astro site', 'Ports 14 posts.'].join(FS));
    expect(e).toMatchObject({ hash: 'a1b2c3d', type: 'feat', scope: 'site-next', subject: 'scaffold the Astro site', body: 'Ports 14 posts.' });
    expect(e!.date.toISOString()).toBe('2026-11-16T03:00:00.000Z');
  });

  it('keeps a non-conventional subject whole, with no type and no scope', () => {
    const e = parseLogRecord(['f00ba12', '2026-12-01T09:00:00+07:00', 'Publish the riceboot case study', ''].join(FS));
    expect(e).toMatchObject({ type: null, scope: null, subject: 'Publish the riceboot case study', body: '' });
  });

  it('treats the breaking-change mark as the same type', () => {
    const e = parseLogRecord(['b0a7d1e', '2026-11-20T10:00:00+07:00', 'fix!: drop legacy route', ''].join(FS));
    expect(e).toMatchObject({ type: 'fix', scope: null, subject: 'drop legacy route' });
  });

  it('returns null for an empty record', () => {
    expect(parseLogRecord('')).toBeNull();
  });
});

describe('dev log: milestones', () => {
  const entry = (hash: string, type: string | null): DevLogEntry => ({
    hash, date: new Date(0), type, scope: null, subject: hash, body: '',
  });

  it('keeps feat, fix, refactor and perf in git order and drops docs, chore, test and untyped history', () => {
    const list = [entry('1', 'chore'), entry('2', 'feat'), entry('3', null), entry('4', 'docs'), entry('5', 'fix'), entry('6', 'perf'), entry('7', 'refactor'), entry('8', 'test')];
    expect(toMilestones(list).map((e) => e.hash)).toEqual(['2', '5', '6', '7']);
  });
});
