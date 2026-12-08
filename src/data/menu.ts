/** Clean-room 9-slot slanted arc menu matching P3R's 9 root slots
 *  (`[-28, -15, -22, -20, -1, -14, -8, -4, +10]` baseline, tuned for <= 20% box overlap across Be Vietnam Pro 900 italic).
 */
export interface MenuItem {
  id: string;
  label: string;
  w: number;
  rot: number;
  off: number;
  href: string | null;
  tempNote?: string;
  command: string;
  question: string;
}

export const MENU: MenuItem[] = [
  { id: 'journal',   label: 'JOURNAL',   w: 4.98, rot: -25.0, off: 0.48, href: '/journal/',   command: 'Xem Journal',   question: 'Bạn muốn đọc gì?' },
  { id: 'projects',  label: 'PROJECTS',  w: 5.42, rot: -18.0, off: 0.62, href: '/projects/',  command: 'Xem dự án',     question: 'Dự án nào?' },
  { id: 'portfolio', label: 'PORTFOLIO', w: 6.12, rot: -18.5, off: 0.16, href: '/portfolio/', command: 'Xem Portfolio', question: 'Mình là ai?' },
  { id: 'music',     label: 'MUSIC',     w: 3.68, rot: -19.5, off: 1.22, href: '/music/',     command: 'Mở máy MP3',    question: 'Bạn muốn nghe gì?' },
  { id: 'lounge',    label: 'LOUNGE',    w: 4.35, rot: -4.0,  off: 0.36, href: '/lounge/',    command: 'Vào Lounge',    question: 'Góc dừng chân nhỏ' },
  { id: 'about',     label: 'ABOUT',     w: 3.92, rot: -14.0, off: 0.88, href: '/about/',     command: 'Về mình',       question: 'Hồ sơ & công cụ' },
  { id: 'archive',   label: 'ARCHIVE',   w: 4.74, rot: -8.0,  off: 0.42, href: '/archives/',  command: 'Xem Archive',   question: 'Bạn muốn tìm gì?' },
  { id: 'contact',   label: 'CONTACT',   w: 5.12, rot: -3.5,  off: 0.72, href: '/contact/',   command: 'Liên hệ',       question: 'Bạn muốn gửi cho ai?' },
  { id: 'config',    label: 'CONFIG',    w: 4.32, rot: 9.5,   off: 0.10, href: '/config/',    command: 'Tùy chỉnh',     question: 'Giao diện & âm thanh' },
];

export const CYANS = ['#16CFFB', '#7DE6FD', '#77FEFC'];

/** The cursor wedge, in em relative to the top-left of the word's text box (text box height = 0.84em). */
export const wedgePoints = (w: number): [number, number][] => [[-.75, .55], [w + .25, -.20], [w + .10, .64], [w * .35, .78]];
const BOX = (w: number) => ({ left: -.75, top: -.22, width: w + 1.0, height: 1.05, textH: .84 });
const pct = (n: number) => `${+n.toFixed(2)}%`;

export function wedgeClip(w: number, sx = 1, sy = 1): string {
  const b = BOX(w), pts = wedgePoints(w), tip = pts[0];
  return 'polygon(' + pts.map(([x, y]) => {
    const px = tip[0] + (x - tip[0]) * sx, py = tip[1] + (y - tip[1]) * sy;
    return `${pct((px - b.left) / b.width * 100)} ${pct((py - b.top) / b.height * 100)}`;
  }).join(', ') + ')';
}

export function redClip(w: number, sx = 1, sy = 1): string {
  const b = BOX(w), pts = wedgePoints(w), tip = pts[0];
  return 'polygon(' + pts.map(([x, y]) => {
    const px = tip[0] + (x - tip[0]) * sx, py = tip[1] + (y - tip[1]) * sy;
    return `${pct(px / w * 100)} ${pct(py / b.textH * 100)}`;
  }).join(', ') + ')';
}

export const wedgeBox = (w: number) => BOX(w);
