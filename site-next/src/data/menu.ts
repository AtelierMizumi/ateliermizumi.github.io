/** Menu of the home. Widths are Barlow Condensed italic 900 in em (measured, see docs/rebuild/site/2026-11-19-e0-layout-decisions.md).
 *  Rotation and offset follow the reference root menu (frames 3.8 s and 117.2 s): the words are NOT tilted the same way.
 *  Measured: SKILL about -28 deg; STATS about +2 and SYSTEM about +7 (the opposite way); the others rise by roughly -9 to -22 (+/- 6).
 *  Offsets alternate left and right by up to half a word height. Assigned here in order to the first six game words. Offsets were then tuned with scripts/menu-overlap.mjs so that no two adjacent words overlap by more than 22% of the smaller one in any selection state (before: 43%). */
export interface MenuItem {
  id: string; label: string; w: number; rot: number; off: number;
  href: string | null;       // null = page not built yet
  tempNote?: string;         // set when href points at a stand-in page
  command: string; question: string;
}
export const MENU: MenuItem[] = [
  { id: 'journal',   label: 'JOURNAL',   w: 3.33, rot: -27, off: 0.35,   href: '/journal/', tempNote: 'tạm: màn mẫu cho chuyển cảnh',  command: 'Xem Journal',   question: 'Bạn muốn đọc gì?' },
  { id: 'projects',  label: 'PROJECTS',  w: 3.69, rot: -15, off: 0.55,  href: '/projects/', tempNote: 'tạm: màn mẫu',  command: 'Xem dự án',     question: 'Dự án nào?' },
  { id: 'portfolio', label: 'PORTFOLIO', w: 3.92, rot: -20, off: 0.4,  href: '/portfolio/', tempNote: 'tạm: màn mẫu',    command: 'Xem Portfolio', question: 'Mình là ai' },
  { id: 'lounge',    label: 'LOUNGE',    w: 2.77, rot: -17, off: 0.86,  href: '/lounge/', tempNote: 'tạm: màn mẫu',  command: 'Vào Lounge',    question: 'Bạn muốn nghe gì?' },
  { id: 'archive',   label: 'ARCHIVE',   w: 3.09, rot: 2, off: 0.66,  href: '/archives/', command: 'Xem Archive',   question: 'Bạn muốn tìm gì?' },
  { id: 'contact',   label: 'CONTACT',   w: 3.29, rot: -8, off: 0,  href: '/contact/', tempNote: 'tạm: màn mẫu',    command: 'Liên hệ',       question: 'Bạn muốn gửi cho ai?' },
];
export const CYANS = ['#16CFFB', '#7DE6FD', '#77FEFC'];   // the three cyans cycled by unselected words (teardown section 4)

/** The cursor wedge, in em relative to the top-left of the word's text box (text box height = 0.84em).
 *  Read from the reference frames: a flat, long wedge with a spike pointing left, about one word tall at its right end. */
export const wedgePoints = (w: number): [number, number][] => [[-.75, .55], [w + .25, -.20], [w + .10, .64], [w * .35, .78]];
const BOX = (w: number) => ({ left: -.75, top: -.22, width: w + 1.0, height: 1.05, textH: .84 });
const pct = (n: number) => `${+n.toFixed(2)}%`;
/** Wedge polygon in percent of the wedge's own box; optional scale about the tip (growth animation). */
export function wedgeClip(w: number, sx = 1, sy = 1): string {
  const b = BOX(w), pts = wedgePoints(w), tip = pts[0];
  return 'polygon(' + pts.map(([x, y]) => {
    const px = tip[0] + (x - tip[0]) * sx, py = tip[1] + (y - tip[1]) * sy;
    return `${pct((px - b.left) / b.width * 100)} ${pct((py - b.top) / b.height * 100)}`;
  }).join(', ') + ')';
}
/** The same polygon in percent of the TEXT box: the red copy of the word is clipped to the wedge. */
export function redClip(w: number, sx = 1, sy = 1): string {
  const b = BOX(w), pts = wedgePoints(w), tip = pts[0];
  return 'polygon(' + pts.map(([x, y]) => {
    const px = tip[0] + (x - tip[0]) * sx, py = tip[1] + (y - tip[1]) * sy;
    return `${pct(px / w * 100)} ${pct(py / b.textH * 100)}`;
  }).join(', ') + ')';
}
export const wedgeBox = (w: number) => BOX(w);
