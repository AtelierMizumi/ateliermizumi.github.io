// The six featured projects (author-confirmed 2026-11-20). Descriptions are taken from each project's README / the author's project map.
// miraigo has no public repository, so it has no link.
export interface Project { name: string; stack: string; blurb: string; href?: string }
export const projects: Project[] = [
  { name: 'mizu-l2d', stack: 'C++ · Wayland · WebKit', blurb: 'Daemon hình nền Live2D cho Wayland/Niri, tương tác như trong game.', href: 'https://github.com/AtelierMizumi/mizu-l2d' },
  { name: 'KotobaFlow', stack: 'Next.js · Faster-Whisper · Docker', blurb: 'Học tiếng Nhật qua video: nhận dạng giọng nói và phân tích từ vựng.', href: 'https://github.com/AtelierMizumi/KotobaFlow' },
  { name: 'RiceBoot', stack: 'TypeScript · React 19 · Cloudflare Workers', blurb: 'Một desktop Arch Linux đã "rice" chạy ngay trong trình duyệt, cho người chưa dùng Linux.', href: 'https://github.com/AtelierMizumi/riceboot' },
  { name: 'Atelier6K', stack: 'KiCad · ATmega32U4 · QMK', blurb: 'Keypad 6 phím cho osu!, tự vẽ PCB và case. Có bản demo 3D.', href: 'https://github.com/AtelierMizumi/atelier-keypad' },
  { name: 'mizu-fetch', stack: 'Rust', blurb: 'Công cụ system fetch trong terminal, bố cục hai màn hình kiểu Nintendo DS.', href: 'https://github.com/AtelierMizumi/mizu-fetch' },
  { name: 'miraigo', stack: 'Spring Boot · frontend', blurb: 'Lộ trình học JLPT.' },
];
