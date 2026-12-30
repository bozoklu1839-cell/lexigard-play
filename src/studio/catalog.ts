export type StudioCategory = 'Bulmaca' | 'Strateji' | 'Aksiyon' | 'Arcade' | 'Kart' | 'Diğer';

export type StudioAccent = 'amber' | 'pink' | 'indigo' | 'emerald' | 'sky';

export interface ImportedStudioGame {
  id: string;
  title: string;
  category: StudioCategory;
  description: string;
  url: string;
  accent: StudioAccent;
  addedAt: number;
}

const IMPORTED_GAMES_KEY = 'lexigard_studio_games_v1';
const PRISMA2048_BEST_KEY = 'lexigard_prisma2048_best_v1';

export function isValidSafeGameUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadImportedGames(): ImportedStudioGame[] {
  try {
    const raw = localStorage.getItem(IMPORTED_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is ImportedStudioGame =>
        Boolean(g && typeof g.id === 'string' && typeof g.title === 'string' && isValidSafeGameUrl(g.url))
    );
  } catch {
    return [];
  }
}

export function saveImportedGames(games: ImportedStudioGame[]): void {
  try {
    localStorage.setItem(IMPORTED_GAMES_KEY, JSON.stringify(games));
  } catch {
    // ignore storage quota
  }
}

export function loadPrisma2048Best(): number {
  try {
    const v = Number(localStorage.getItem(PRISMA2048_BEST_KEY));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export function savePrisma2048Best(score: number): void {
  try {
    const prev = loadPrisma2048Best();
    if (score > prev) {
      localStorage.setItem(PRISMA2048_BEST_KEY, String(Math.round(score)));
    }
  } catch {
    // ignore
  }
}

export const STUDIO_ACCENT_STYLES: Record<
  StudioAccent,
  { label: string; swatch: string; border: string; text: string; bgGrad: string }
> = {
  pink: {
    label: 'Lexigard Pembe',
    swatch: 'bg-gradient-to-br from-[#C850F2] to-[#EC4899]',
    border: 'border-[#EC4899]/35',
    text: 'text-[#F472B6]',
    bgGrad: 'from-[#EC4899]/20 via-[#6D4AFF]/10 to-transparent',
  },
  indigo: {
    label: 'İndigo Kalkan',
    swatch: 'bg-gradient-to-br from-[#818CF8] to-[#6D4AFF]',
    border: 'border-[#818CF8]/35',
    text: 'text-[#A5B4FC]',
    bgGrad: 'from-[#6D4AFF]/20 via-[#3B82F6]/10 to-transparent',
  },
  amber: {
    label: 'Pirinç Altın',
    swatch: 'bg-gradient-to-br from-[#F59E0B] to-[#C68E2E]',
    border: 'border-[#F59E0B]/35',
    text: 'text-[#FCD34D]',
    bgGrad: 'from-[#F59E0B]/20 via-[#D97706]/10 to-transparent',
  },
  emerald: {
    label: 'Zümrüt Yeşil',
    swatch: 'bg-gradient-to-br from-[#34D399] to-[#059669]',
    border: 'border-[#10B981]/35',
    text: 'text-[#6EE7B7]',
    bgGrad: 'from-[#10B981]/20 via-[#059669]/10 to-transparent',
  },
  sky: {
    label: 'Safir Mavi',
    swatch: 'bg-gradient-to-br from-[#38BDF8] to-[#2563EB]',
    border: 'border-[#38BDF8]/35',
    text: 'text-[#7DD3FC]',
    bgGrad: 'from-[#38BDF8]/20 via-[#2563EB]/10 to-transparent',
  },
};
