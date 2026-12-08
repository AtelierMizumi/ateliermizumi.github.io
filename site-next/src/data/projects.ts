// The six featured projects (author-confirmed 2026-11-20). Descriptions are taken from each project's README / the author's project map.
// miraigo has no public repository, so it has no link.
export interface ProjectLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface Project {
  name: string;
  stack: string;
  blurb: string;
  href?: string;
  links?: ProjectLink[];
}

export const projects: Project[] = [
  { name: 'mizu-l2d', stack: 'C++ · Wayland · WebKit', blurb: 'Daemon hình nền Live2D cho Wayland/Niri, tương tác như trong game.', href: 'https://github.com/AtelierMizumi/mizu-l2d' },
  { name: 'KotobaFlow', stack: 'Next.js · Faster-Whisper · Docker', blurb: 'Học tiếng Nhật qua video: nhận dạng giọng nói và phân tích từ vựng.', href: 'https://github.com/AtelierMizumi/KotobaFlow' },
  { name: 'RiceBoot', stack: 'TypeScript · React 19 · Cloudflare Workers', blurb: 'Một desktop Arch Linux đã "rice" chạy ngay trong trình duyệt, cho người chưa dùng Linux.', href: 'https://github.com/AtelierMizumi/riceboot' },
  {
    name: 'Atelier6K / Atelier6K HE',
    stack: 'KiCad · ATmega32U4 / Hall Effect · QMK · 8 kHz',
    blurb: 'Keypad 6 phím cho osu! từ bản Rev 0 tự học KiCad tới Atelier6K HE cảm biến Hall Effect, kèm bản demo 3D & BOM.',
    links: [
      { label: '3D Demo & BOM', href: '/atelier-keypad/' },
      { label: '日本語デモ', href: '/atelier-keypad/?lang=ja#rev2' },
      { label: 'Devlog Series', href: '/journal/?series=atelier6k' },
      { label: 'GitHub', href: 'https://github.com/AtelierMizumi/atelier-keypad', external: true },
    ],
  },
  { name: 'mizu-fetch', stack: 'Rust', blurb: 'Công cụ system fetch trong terminal, bố cục hai màn hình kiểu Nintendo DS.', href: 'https://github.com/AtelierMizumi/mizu-fetch' },
  { name: 'miraigo', stack: 'Spring Boot · frontend', blurb: 'Lộ trình học JLPT.' },
];
