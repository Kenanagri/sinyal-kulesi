export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'TUNING'
  | 'UPGRADE'
  | 'AD_REWARD'
  | 'PAUSED'
  | 'GAME_OVER';

// Direction bits: 0 = North, 1 = East, 2 = South, 3 = West
export type Direction = 0 | 1 | 2 | 3;

export type TileShape = 'straight' | 'corner' | 'tee' | 'cross' | 'end';

export type BonusModule = 'none' | 'battery' | 'cooler' | 'amp';

export interface TileData {
  id: number;
  row: number;
  col: number;
  shape: TileShape;
  rotation: number; // 0, 1, 2, 3 (90deg clockwise steps)
  visualAngle: number; // cumulative degrees so CSS always rotates clockwise smoothly
  locked: boolean; // source/output connectors or storm-frozen briefly
  bonus: BonusModule;
  sparkTimer: number; // > 0 means active storm interference hazard
  energized: boolean;
  bonusTriggered: boolean; // already granted its one-time surge bonus on this floor
}

export interface FloorState {
  floor: number;
  gridSize: number;
  tiles: TileData[];
  sourceCol: number;
  outputCol: number;
  isCompletePath: boolean;
  connectedBonusCount: number;
  activeBandwidth: number;
  timeInFloor: number;
}

export interface FloatingText {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
  tone: 'amber' | 'emerald' | 'sky' | 'red';
}

export interface InRunUpgrade {
  id: string;
  title: string;
  effect: string;
  icon: 'battery' | 'cooler' | 'antenna' | 'shield' | 'amp' | 'emp';
  rarity: 'Standart' | 'Nadir';
}

export interface RunModifiers {
  heatMult: number;
  batteryDrainMult: number;
  stormIntervalBonus: number;
  tuneToleranceBonus: number;
  scoreMult: number;
  coolPowerBonus: number;
  empFreeUses: number;
  shieldCharges: number;
}

export interface WorkshopLevels {
  batteryCap: number; // 0..5
  coolingSink: number; // 0..5
  stormShield: number; // 0..5
  signalGain: number; // 0..5
}

export interface SaveData {
  bestFloor: number;
  bestScore: number;
  totalScrap: number;
  totalRuns: number;
  muted: boolean;
  workshop: WorkshopLevels;
}

export type AdRewardKind = 'revive' | 'battery_drop' | 'double_scrap';

export interface TuningPuzzle {
  targetFreq: number; // 1.4 .. 4.4
  targetPhase: number; // 0 .. 100
  needsPhase: boolean;
  tolerance: number;
}

export interface FailReason {
  code: 'heat' | 'battery';
  title: string;
  detail: string;
}
