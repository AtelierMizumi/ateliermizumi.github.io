// Pinned personal projects (author-confirmed 2026-12-10). Coursework and unfinished work are deliberately left out.
// Blurbs live in PROJECTS_I18N (src/lib/i18n.ts), keyed by `name`.
export interface ProjectLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface Project {
  name: string;
  tier: 'featured' | 'compact';
  stack: string;
  tag: string;
  blurb: string;
  links: ProjectLink[];
}

const gh = (repo: string): ProjectLink => ({ label: 'GitHub', href: `https://github.com/AtelierMizumi/${repo}`, external: true });

export const projects: Project[] = [
  {
    name: 'p3r-reload-menu',
    tier: 'featured',
    stack: 'TypeScript · WebGL2',
    tag: 'LIVE DEMO',
    blurb: 'Dựng lại menu Camp 3D của Persona 3 Reload bằng WebGL2, chạy 60 FPS ngay trong trình duyệt.',
    links: [{ label: 'Live Demo', href: 'https://p3r-menu.minhthuan.dev/', external: true }, gh('p3r-reload-menu')],
  },
  {
    name: 'mizu-l2d',
    tier: 'featured',
    stack: 'C++ · Wayland · WebKit',
    tag: 'RELEASE',
    blurb: 'Daemon hình nền Live2D cho Wayland/Niri, tương tác như trong game và tạm dừng khi rảnh.',
    links: [{ label: 'Showcase', href: 'https://ateliermizumi.github.io/mizu-l2d/', external: true }, gh('mizu-l2d')],
  },
  {
    name: 'dotfiles',
    tier: 'featured',
    stack: 'niri · Quickshell · QML',
    tag: 'OPEN SOURCE',
    blurb: 'Rice Wayland cuộn-tiling cho Arch Linux trên niri, có shell Mizu và Noctalia dự phòng.',
    links: [gh('dotfiles')],
  },
  {
    name: 'Atelier6K / Atelier6K HE',
    tier: 'featured',
    stack: 'KiCad · ATmega32U4 / Hall Effect · QMK · 8 kHz',
    tag: 'HARDWARE',
    blurb: 'Keypad 6 phím cho osu! từ bản Rev 0 tự học KiCad tới Atelier6K HE cảm biến Hall Effect, kèm bản demo 3D & BOM.',
    links: [
      { label: '3D Demo & BOM', href: '/atelier-keypad/' },
      { label: '日本語デモ', href: '/atelier-keypad/?lang=ja#rev2' },
      { label: 'Devlog Series', href: '/journal/?series=atelier6k' },
      gh('atelier-keypad'),
    ],
  },
  {
    name: 'p3r-linux-rice',
    tier: 'compact',
    stack: 'Rust · Vulkan · niri',
    tag: 'OPEN SOURCE',
    blurb: 'Desktop Linux phong cách Persona 3 Reload dựng từ dữ liệu game, không chứa asset game.',
    links: [gh('p3r-linux-rice')],
  },
  {
    name: 'nixos-kde-config',
    tier: 'compact',
    stack: 'Nix · Home-Manager · Plasma 6',
    tag: 'OPEN SOURCE',
    blurb: 'Cấu hình NixOS + KDE Plasma 6 theo flakes.',
    links: [gh('nixos-kde-config')],
  },
  {
    name: 'osu-farm-downloader',
    tier: 'compact',
    stack: 'Python · PySide6',
    tag: 'RELEASE v1.3.0',
    blurb: 'Lọc và tải beatmap ranked "farm" cho osu! stable trên Linux.',
    links: [gh('osu-farm-downloader')],
  },
  {
    name: 'clawd-kitchen',
    tier: 'compact',
    stack: 'TypeScript · Python · TUI',
    tag: 'OPEN SOURCE',
    blurb: 'Căn bếp pixel-art nhỏ phía trên prompt của Claude Code.',
    links: [gh('clawd-kitchen')],
  },
  {
    name: 'azurlane-daily-tools',
    tier: 'compact',
    stack: 'Python · Waydroid · ALAS',
    tag: 'OPEN SOURCE',
    blurb: 'Tự động hoá daily Azur Lane trên Waydroid.',
    links: [gh('azurlane-daily-tools')],
  },
];
