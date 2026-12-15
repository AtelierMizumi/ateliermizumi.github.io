// Dev log: the site's own build history, read from git at build time and shown on the archive screen.
import { execFileSync } from 'node:child_process';

export interface DevLogEntry {
  hash: string;
  date: Date;
  /** Conventional-commit type (feat, fix, ...); null when the subject is not conventional. */
  type: string | null;
  scope: string | null;
  subject: string;
  body: string;
}

const FIELD_SEP = '\x1f';
const RECORD_SEP = '\x1e';
const CONVENTIONAL = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/;
const MILESTONE_TYPES = new Set(['feat', 'fix', 'refactor', 'perf']);

/** Pure: one git record (fields: hash, author date ISO, subject, body) into an entry. */
export function parseLogRecord(record: string): DevLogEntry | null {
  const [hash, iso, rawSubject = '', body = ''] = record.split(FIELD_SEP);
  if (!hash || !iso) return null;
  const m = CONVENTIONAL.exec(rawSubject.trim());
  return {
    hash,
    date: new Date(iso),
    type: m ? m[1].toLowerCase() : null,
    scope: m?.[2] ?? null,
    subject: m ? m[3] : rawSubject.trim(),
    body: body.trim(),
  };
}

/** Pure: the commits worth showing as milestones, in the order git gave them (newest first). */
export function toMilestones(entries: DevLogEntry[]): DevLogEntry[] {
  return entries.filter((e) => e.type !== null && MILESTONE_TYPES.has(e.type));
}

/** Reads the history since a date at build time. Returns [] when git or the history is unavailable. */
export function readDevLog(since: string): DevLogEntry[] {
  try {
    const out = execFileSync(
      'git',
      ['log', '--no-merges', `--since=${since}`, `--pretty=format:%h%x1f%aI%x1f%s%x1f%b%x1e`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return out
      .split(RECORD_SEP)
      .map((r) => parseLogRecord(r.replace(/^\n+/, '')))
      .filter((e): e is DevLogEntry => e !== null);
  } catch {
    return [];
  }
}
