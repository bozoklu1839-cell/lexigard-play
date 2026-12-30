export type TileColor = 'ruby' | 'sapphire' | 'emerald' | 'amber' | 'amethyst';

export type SpecialType = 'bomb' | 'laser_h' | 'laser_v' | 'prism';

export interface CellData {
  id: string;
  color: TileColor;
  special?: SpecialType;
  ice?: number; // 0 = none, 1 = frosted (takes 1 extra hit to shatter unless exploded)
  justPlaced?: boolean;
  justUpgraded?: boolean;
}

export type BoardGrid = (CellData | null)[][];

export type ShapeMatrix = number[][]; // 1 = filled, 0 = empty

export interface Piece {
  id: string;
  shapeKey: string;
  matrix: ShapeMatrix;
  color: TileColor;
  special?: SpecialType;
  rotated?: boolean;
  lockedRotation?: boolean;
}

export type GameMode = 'campaign' | 'daily' | 'endless';

export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'SHOP' | 'GAME_OVER' | 'VICTORY';

export type RelicRarity = 'common' | 'rare' | 'epic';

export type RelicId =
  | 'cross_lens'
  | 'ruby_furnace'
  | 'sapphire_tide'
  | 'emerald_bloom'
  | 'combo_reactor'
  | 'bomb_engineer'
  | 'monochrome_master'
  | 'architect_compass'
  | 'ice_breaker'
  | 'minimalist'
  | 'titan_appetite'
  | 'last_breath'
  | 'prism_resonance'
  | 'chain_amplifier';

export interface RelicDef {
  id: RelicId;
  name: string;
  rarity: RelicRarity;
  cost: number;
  summary: string;
  detail: string;
  tag: string;
}

export type BossModifierId = 'NONE' | 'FROST_PULSE' | 'LOCKED_SLOT_ONE' | 'HEAVY_WEIGHT';

export interface StageConfig {
  stage: number;
  title: string;
  targetScore: number;
  moves: number;
  iceCount: number;
  starterSpecials: SpecialType[];
  isBoss: boolean;
  bossModifier: BossModifierId;
  bossName?: string;
  bossDescription?: string;
  rewardGold: number;
}

export type ToolType = 'hammer' | 'reroll' | 'prism_paint';

export interface ToolsInventory {
  hammer: number;
  reroll: number;
  prism_paint: number;
  rotateCharges: number;
}

export interface RelicTriggerEvent {
  relicId: RelicId;
  relicName: string;
  effectText: string;
}

export interface ClearedCellVisual {
  r: number;
  c: number;
  color: TileColor;
  special?: SpecialType;
  wasIceCrack?: boolean;
}

export interface MoveBreakdown {
  placedCells: number;
  linesCleared: number;
  rowsCleared: number[];
  colsCleared: number[];
  cellsCleared: number;
  specialTriggered: SpecialType[];
  colorSurgeSpawned?: { r: number; c: number; special: SpecialType };
  dominantColor?: TileColor;
  basePoints: number;
  multiplier: number;
  totalPoints: number;
  goldEarned: number;
  comboStreak: number;
  relicTriggers: RelicTriggerEvent[];
  clearedVisuals: ClearedCellVisual[];
  callout: string;
  historySymbol: string;
}

export interface PlacementPreview {
  valid: boolean;
  cells: { r: number; c: number }[];
  willClearRows: number[];
  willClearCols: number[];
  willTriggerSpecials: { r: number; c: number; special: SpecialType }[];
}

export interface RunStats {
  totalScore: number;
  bestSingleMove: number;
  maxCombo: number;
  totalLinesCleared: number;
  totalSpecialsTriggered: number;
  stagesCleared: number;
  movesPlayed: number;
  historySymbols: string[];
}

export interface SavedProgress {
  bestCampaignStage: number;
  bestCampaignScore: number;
  bestEndlessScore: number;
  dailyCompletedDates: Record<string, { score: number; maxCombo: number; symbols: string[] }>;
  totalRuns: number;
  muted: boolean;
}
