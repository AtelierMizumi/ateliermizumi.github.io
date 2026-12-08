// Facts come only from src/content/pages/about.md and the git author name. `cv` stays unset until the author supplies the PDF.
export interface Portfolio { name: string; role: string; facts: string[]; links: { label: string; href: string }[]; cv?: string }
export const portfolio: Portfolio = {
  name: 'Minh Thuận Trần',
  role: '@AtelierMizumi (thuanc177)',
  facts: [
    'Sinh viên năm hai tại VKU (Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn).',
    'Thích chơi game thư giãn, gacha và osu!.',
  ],
  links: [
    { label: 'GitHub · AtelierMizumi', href: 'https://github.com/AtelierMizumi' },
    { label: 'osu! · thuanc177', href: 'https://osu.ppy.sh/u/thuanc177' },
    { label: 'Atelier6K / Atelier6K HE (3D Showcase)', href: '/atelier-keypad/' },
    { label: 'P3R Reload Menu (3D Lab)', href: 'https://p3r-menu.minhthuan.dev/' },
    { label: 'me@minhthuan.dev', href: 'mailto:me@minhthuan.dev' },
  ],
};
