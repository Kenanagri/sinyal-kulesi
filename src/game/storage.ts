import { SaveData } from './types';

const STORAGE_KEY = 'sinyal_kulesi_scrap_os_v1';

export const DEFAULT_SAVE: SaveData = {
  bestFloor: 0,
  bestScore: 0,
  totalScrap: 40,
  totalRuns: 0,
  muted: false,
  workshop: {
    batteryCap: 0,
    coolingSink: 0,
    stormShield: 0,
    signalGain: 0,
  },
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestFloor: Number.isFinite(parsed.bestFloor) ? Number(parsed.bestFloor) : 0,
      bestScore: Number.isFinite(parsed.bestScore) ? Number(parsed.bestScore) : 0,
      totalScrap: Number.isFinite(parsed.totalScrap) ? Number(parsed.totalScrap) : 40,
      totalRuns: Number.isFinite(parsed.totalRuns) ? Number(parsed.totalRuns) : 0,
      muted: Boolean(parsed.muted),
      workshop: {
        batteryCap: clampLevel(parsed.workshop?.batteryCap),
        coolingSink: clampLevel(parsed.workshop?.coolingSink),
        stormShield: clampLevel(parsed.workshop?.stormShield),
        signalGain: clampLevel(parsed.workshop?.signalGain),
      },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function clampLevel(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(5, Math.floor(n)));
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or private mode fallback: ignore safely
  }
}
