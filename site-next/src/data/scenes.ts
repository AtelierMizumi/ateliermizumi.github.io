// E4: one recipe per menu item (docs/rebuild/site/2026-11-19-roadmap-for-approval.md section B). Adding a scene = adding an entry; nothing else is per-scene code.
export type Shape = 'page' | 'gear' | 'shard' | 'note' | 'tag' | 'card';
export type CharMode = 'seated' | 'inverted' | 'mirror' | 'small' | 'floating' | 'card';
export interface Scene {
  id: string; word: string;
  water: { tint: string; light: string; caustic: string };   // water palette (sRGB hex)
  accent: string;                                            // the section's tint from the plan
  particles: { shape: Shape; count: number; dir: [number, number]; speed: number; size: [number, number]; spin: number; hue: string };
  zone: { x: number; y: number; w: number; h: number; mode: CharMode };   // character slot, fractions of the stage (placeholder until the author's model)
}
export const SCENES: Scene[] = [
  { id: 'journal', word: 'JOURNAL', water: { tint: '#0096E6', light: '#00FCF2', caustic: '#54EDEA' }, accent: '#FFFFFF',
    particles: { shape: 'page', count: 16, dir: [.15, 1], speed: 34, size: [14, 30], spin: 40, hue: '#F4FBFF' }, zone: { x: .08, y: .12, w: .40, h: .72, mode: 'seated' } },
  { id: 'projects', word: 'PROJECTS', water: { tint: '#00B2F0', light: '#7CFFF8', caustic: '#8FF4FF' }, accent: '#8FF4FF',
    particles: { shape: 'gear', count: 14, dir: [0, -1], speed: 46, size: [12, 34], spin: 70, hue: '#CFFAFF' }, zone: { x: .04, y: .02, w: .50, h: .96, mode: 'inverted' } },
  { id: 'portfolio', word: 'PORTFOLIO', water: { tint: '#0072DC', light: '#8FE9FF', caustic: '#6FE0FF' }, accent: '#6FE0FF',
    particles: { shape: 'shard', count: 18, dir: [.5, .5], speed: 28, size: [18, 54], spin: 20, hue: '#FFFFFF' }, zone: { x: .10, y: .00, w: .46, h: 1.0, mode: 'mirror' } },
  { id: 'lounge', word: 'LOUNGE', water: { tint: '#1A8CFF', light: '#B5E6FF', caustic: '#9FD8FF' }, accent: '#9FD8FF',
    particles: { shape: 'note', count: 20, dir: [0, -1], speed: 40, size: [8, 22], spin: 12, hue: '#E6F6FF' }, zone: { x: .16, y: .38, w: .22, h: .42, mode: 'small' } },
  { id: 'archive', word: 'ARCHIVE', water: { tint: '#3D3FD6', light: '#9AA6FF', caustic: '#B9C2FF' }, accent: '#B9C2FF',
    particles: { shape: 'tag', count: 22, dir: [0, 1], speed: 14, size: [10, 24], spin: 10, hue: '#D9DEFF' }, zone: { x: .30, y: .74, w: .18, h: .22, mode: 'floating' } },
  { id: 'contact', word: 'CONTACT', water: { tint: '#5A52E8', light: '#B7B2FF', caustic: '#A3B4FF' }, accent: '#A3B4FF',
    particles: { shape: 'card', count: 16, dir: [-.2, 1], speed: 48, size: [16, 36], spin: 50, hue: '#EDEFFF' }, zone: { x: .08, y: .04, w: .46, h: .92, mode: 'card' } },
];
