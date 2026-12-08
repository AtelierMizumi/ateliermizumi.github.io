/**
 * Persistent user customization store (layout mode, audio mix, water quality, 3D MP3 prop).
 */

export type LayoutMode = 'classic' | 'mp3-dock';
export type WaterQuality = 'high' | 'eco';
export type MotionMode = 'auto' | 'full' | 'reduced';

export interface AtelierConfig {
  layoutMode: LayoutMode;
  sfxEnabled: boolean;
  sfxVolume: number;
  musicVolume: number;
  waterQuality: WaterQuality;
  mp3PropVisible: boolean;
  motionMode: MotionMode;
}

export const CONFIG_STORAGE_KEY = 'atelier.config.v1';

export const DEFAULT_ATELIER_CONFIG: AtelierConfig = {
  layoutMode: 'classic',
  sfxEnabled: false,
  sfxVolume: 0.7,
  musicVolume: 0.65,
  waterQuality: 'high',
  mp3PropVisible: true,
  motionMode: 'auto',
};

const clamp01 = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;

const sanitizeMotionMode = (v: unknown): MotionMode =>
  v === 'full' || v === 'reduced' || v === 'auto' ? v : DEFAULT_ATELIER_CONFIG.motionMode;

export function sanitizeAtelierConfig(raw: unknown): AtelierConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    layoutMode: obj.layoutMode === 'mp3-dock' ? 'mp3-dock' : 'classic',
    sfxEnabled: typeof obj.sfxEnabled === 'boolean' ? obj.sfxEnabled : DEFAULT_ATELIER_CONFIG.sfxEnabled,
    sfxVolume: clamp01(obj.sfxVolume, DEFAULT_ATELIER_CONFIG.sfxVolume),
    musicVolume: clamp01(obj.musicVolume, DEFAULT_ATELIER_CONFIG.musicVolume),
    waterQuality: obj.waterQuality === 'eco' ? 'eco' : 'high',
    mp3PropVisible: typeof obj.mp3PropVisible === 'boolean' ? obj.mp3PropVisible : DEFAULT_ATELIER_CONFIG.mp3PropVisible,
    motionMode: sanitizeMotionMode(obj.motionMode),
  };
}

export function prefersSystemReducedMotion(): boolean {
  if (typeof matchMedia !== 'function') return false;
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isReducedMotion(
  cfg?: Pick<AtelierConfig, 'motionMode'>,
  systemMatches?: boolean,
): boolean {
  const mode = cfg?.motionMode ?? readAtelierConfig().motionMode;
  if (mode === 'reduced') return true;
  if (mode === 'full') return false;
  return systemMatches ?? prefersSystemReducedMotion();
}

export function applyConfigToDocument(cfg: AtelierConfig): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.layoutMode = cfg.layoutMode;
  document.documentElement.dataset.waterQuality = cfg.waterQuality;
  document.documentElement.dataset.motionMode = cfg.motionMode;
}

export function readAtelierConfig(): AtelierConfig {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_ATELIER_CONFIG };
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ATELIER_CONFIG };
    return sanitizeAtelierConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ATELIER_CONFIG };
  }
}

export function writeAtelierConfig(patch: Partial<AtelierConfig>): AtelierConfig {
  const next = sanitizeAtelierConfig({ ...readAtelierConfig(), ...patch });
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    /* ignore quota errors */
  }
  applyConfigToDocument(next);
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('atelier:config-change', { detail: next }));
  }
  return next;
}

export function resetAtelierConfig(): AtelierConfig {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CONFIG_STORAGE_KEY);
    }
  } catch {
    /* ignore */
  }
  const fresh = { ...DEFAULT_ATELIER_CONFIG };
  applyConfigToDocument(fresh);
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('atelier:config-change', { detail: fresh }));
  }
  return fresh;
}

export function toggleLayoutMode(): LayoutMode {
  const cur = readAtelierConfig();
  const nextMode: LayoutMode = cur.layoutMode === 'classic' ? 'mp3-dock' : 'classic';
  writeAtelierConfig({ layoutMode: nextMode });
  return nextMode;
}
