export interface MarsScoreEntry {
  id: string;
  score: number;
  round: number;
  combo: number;
  avgMs: number | null;
  ticketMode: boolean;
  won100: boolean;
  dateStr: string;
}

export interface MarsReflexStats {
  credits: number;
  vaultEuros: number;
  bestScore: number;
  bestEuros: number;
  bestReactionMs: number | null;
  bestCombo: number;
  completed100Count: number;
  history: MarsScoreEntry[];
}

const STORAGE_KEY = 'lexigard_gezegen_avi_v2';

export const DEFAULT_MARS_STATS: MarsReflexStats = {
  credits: 60,
  vaultEuros: 0,
  bestScore: 0,
  bestEuros: 0,
  bestReactionMs: null,
  bestCombo: 0,
  completed100Count: 0,
  history: [],
};

export function loadMarsStats(): MarsReflexStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MARS_STATS, history: [] };
    const p = JSON.parse(raw) as Partial<MarsReflexStats>;
    return {
      credits: Number.isFinite(Number(p.credits)) ? Math.max(0, Math.round(Number(p.credits))) : 60,
      vaultEuros: Number.isFinite(Number(p.vaultEuros)) ? Math.max(0, Number(p.vaultEuros)) : 0,
      bestScore: Number.isFinite(Number(p.bestScore)) ? Math.max(0, Math.round(Number(p.bestScore))) : 0,
      bestEuros: Number.isFinite(Number(p.bestEuros)) ? Math.max(0, Number(p.bestEuros)) : 0,
      bestReactionMs:
        typeof p.bestReactionMs === 'number' && Number.isFinite(p.bestReactionMs) && p.bestReactionMs > 0
          ? Math.round(p.bestReactionMs)
          : null,
      bestCombo: Number.isFinite(Number(p.bestCombo)) ? Math.max(0, Math.round(Number(p.bestCombo))) : 0,
      completed100Count: Number.isFinite(Number(p.completed100Count))
        ? Math.max(0, Math.round(Number(p.completed100Count)))
        : 0,
      history: Array.isArray(p.history) ? p.history.slice(0, 12) : [],
    };
  } catch {
    return { ...DEFAULT_MARS_STATS, history: [] };
  }
}

export function saveMarsStats(stats: MarsReflexStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota
  }
}
