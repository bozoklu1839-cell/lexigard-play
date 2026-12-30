export type GunshipScreen = 'MENU' | 'TRAINING' | 'HANGAR' | 'COMBAT' | 'GAME_OVER';

export type UpgradeKey = 'vulcan' | 'missile' | 'armor' | 'flare';

export interface GunshipUpgrades {
  vulcan: number; // 1..5 — damage + fire rate + slower overheat
  missile: number; // 1..5 — capacity + faster lock-on + damage
  armor: number; // 1..5 — max hull HP + auto-repair between waves
  flare: number; // 1..5 — max flare count + faster recharge
}

export interface GunshipProgress {
  credits: number;
  bestScore: number;
  bestWave: number;
  totalKills: number;
  trainingCompleted: boolean;
  upgrades: GunshipUpgrades;
}

export interface UpgradeCatalogItem {
  key: UpgradeKey;
  title: string;
  subtitle: string;
  effectText: (level: number) => string;
  baseCost: number;
  costStep: number;
  maxLevel: number;
}

export const GUNSHIP_UPGRADE_CATALOG: UpgradeCatalogItem[] = [
  {
    key: 'vulcan',
    title: '30mm Vulcan Döner Top',
    subtitle: 'Mermi hasarı, atış hızı ve namlu soğutma kapasitesi',
    effectText: (lvl) => `Hasar ${16 + lvl * 4} · Soğutma +%${(lvl - 1) * 14}`,
    baseCost: 150,
    costStep: 140,
    maxLevel: 5,
  },
  {
    key: 'missile',
    title: 'Güdümlü Füze Sistemi',
    subtitle: 'Füze kapasitesi, radar kilitlenme hızı ve patlama gücü',
    effectText: (lvl) => `${4 + lvl * 2} Füze · Kilit ${(1.35 - (lvl - 1) * 0.17).toFixed(2)}sn`,
    baseCost: 180,
    costStep: 160,
    maxLevel: 5,
  },
  {
    key: 'armor',
    title: 'Kompozit Gövde Zırhı',
    subtitle: 'Maksimum dayanıklılık ve dalga arası gövde onarımı',
    effectText: (lvl) => `${100 + (lvl - 1) * 35} Zırh · +%${(lvl - 1) * 10} Onarım`,
    baseCost: 140,
    costStep: 130,
    maxLevel: 5,
  },
  {
    key: 'flare',
    title: 'Flare Karşı Tedbir',
    subtitle: 'Gelen güdümlü füzeleri şaşırtan ısı fişeği stokları',
    effectText: (lvl) => `${3 + lvl} Fişek · Dolum ${(8.5 - (lvl - 1) * 1.1).toFixed(1)}sn`,
    baseCost: 120,
    costStep: 120,
    maxLevel: 5,
  },
];

export function getUpgradeCost(item: UpgradeCatalogItem, currentLevel: number): number {
  return item.baseCost + (currentLevel - 1) * item.costStep;
}

export interface TargetReticleHud {
  id: number;
  x: number; // 0..100 viewport %
  y: number; // 0..100 viewport %
  distance: number;
  hpRatio: number;
  lockProgress: number; // 0..1
  isLocked: boolean;
  isPrimary: boolean;
  isAce: boolean;
}

export interface TrainingStageInfo {
  stepIndex: number; // 0..3
  title: string;
  instruction: string;
  progressLabel: string;
  completed: boolean;
}

export interface CombatHudState {
  hp: number;
  maxHp: number;
  vulcanHeat: number; // 0..100
  vulcanOverheated: boolean;
  missiles: number;
  maxMissiles: number;
  missileReloadPct: number; // 0..100
  flares: number;
  maxFlares: number;
  flareCooldownPct: number; // 0..100 (100 = ready)
  score: number;
  creditsEarned: number;
  wave: number;
  enemiesRemaining: number;
  kills: number;
  altitude: number;
  speedKts: number;
  incomingMissileWarning: boolean;
  incomingMissileDist: number;
  lockedTargetId: number | null;
  hitFlash: boolean;
  damageFlash: boolean;
  bannerText: string | null;
  reticles: TargetReticleHud[];
  training: TrainingStageInfo | null;
}

const STORAGE_KEY = 'lexigard_gunship_v1';

export const DEFAULT_GUNSHIP_PROGRESS: GunshipProgress = {
  credits: 250,
  bestScore: 0,
  bestWave: 0,
  totalKills: 0,
  trainingCompleted: false,
  upgrades: {
    vulcan: 1,
    missile: 1,
    armor: 1,
    flare: 1,
  },
};

export function loadGunshipProgress(): GunshipProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GUNSHIP_PROGRESS, upgrades: { ...DEFAULT_GUNSHIP_PROGRESS.upgrades } };
    const parsed = JSON.parse(raw) as Partial<GunshipProgress>;
    const clampLvl = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(1, Math.min(5, Math.round(n))) : 1;
    };
    return {
      credits: Number.isFinite(Number(parsed.credits)) ? Math.max(0, Math.round(Number(parsed.credits))) : 250,
      bestScore: Number.isFinite(Number(parsed.bestScore)) ? Math.max(0, Math.round(Number(parsed.bestScore))) : 0,
      bestWave: Number.isFinite(Number(parsed.bestWave)) ? Math.max(0, Math.round(Number(parsed.bestWave))) : 0,
      totalKills: Number.isFinite(Number(parsed.totalKills)) ? Math.max(0, Math.round(Number(parsed.totalKills))) : 0,
      trainingCompleted: Boolean(parsed.trainingCompleted),
      upgrades: {
        vulcan: clampLvl(parsed.upgrades?.vulcan),
        missile: clampLvl(parsed.upgrades?.missile),
        armor: clampLvl(parsed.upgrades?.armor),
        flare: clampLvl(parsed.upgrades?.flare),
      },
    };
  } catch {
    return { ...DEFAULT_GUNSHIP_PROGRESS, upgrades: { ...DEFAULT_GUNSHIP_PROGRESS.upgrades } };
  }
}

export function saveGunshipProgress(progress: GunshipProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota
  }
}

export function loadGunshipBestScore(): number {
  return loadGunshipProgress().bestScore;
}
