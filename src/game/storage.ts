import { SavedProgress } from './types';

const STORAGE_KEY = 'kromax_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  bestCampaignStage: 0,
  bestCampaignScore: 0,
  bestEndlessScore: 0,
  dailyCompletedDates: {},
  totalRuns: 0,
  muted: false,
};

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      bestCampaignStage: parsed.bestCampaignStage ?? 0,
      bestCampaignScore: parsed.bestCampaignScore ?? 0,
      bestEndlessScore: parsed.bestEndlessScore ?? 0,
      dailyCompletedDates: parsed.dailyCompletedDates ?? {},
      totalRuns: parsed.totalRuns ?? 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(next: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}
