import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  Calendar,
  Crosshair,
  Gamepad2,
  Globe,
  GraduationCap,
  Grid2x2,
  Infinity as InfinityIcon,
  Layers,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { signInWithGoogle, signOutPlayer } from '../firebase';
import { audioEngine } from '../game/audio';
import { GameMode, SavedProgress } from '../game/types';
import {
  ImportedStudioGame,
  STUDIO_ACCENT_STYLES,
} from '../studio/catalog';
import { MarsOrbitalEmblem } from '../games/MarsReflexGame';
import { LexigardShield, LexigardWordmark } from './LexigardLogo';

const KROMAX_HERO_IMG = '/src/assets/images/kromax_hero_tabletop_1797704572752.jpg';

type CatalogFilter = 'all' | 'Bulmaca' | 'Strateji' | 'Aksiyon' | 'Arcade' | 'imported';

interface StudioPortalProps {
  user: User | null;
  progress: SavedProgress;
  gunshipBest: number;
  marsBestEuros: number;
  prisma2048Best: number;
  importedGames: ImportedStudioGame[];
  muted: boolean;
  onToggleMute: () => void;
  onLaunchKromax: (mode?: GameMode) => void;
  onLaunchGunship: (initialScreen?: 'MENU' | 'TRAINING' | 'COMBAT') => void;
  onLaunchMarsReflex: () => void;
  onLaunchPrisma2048: () => void;
  onLaunchImported: (game: ImportedStudioGame) => void;
  onRemoveImported: (id: string) => void;
  onOpenImportModal: () => void;
  onOpenLeaderboard: (mode?: GameMode) => void;
  onOpenTrends: () => void;
}

export function StudioPortal({
  user,
  progress,
  gunshipBest,
  marsBestEuros,
  prisma2048Best,
  importedGames,
  muted,
  onToggleMute,
  onLaunchKromax,
  onLaunchGunship,
  onLaunchMarsReflex,
  onLaunchPrisma2048,
  onLaunchImported,
  onRemoveImported,
  onOpenImportModal,
  onOpenLeaderboard,
  onOpenTrends,
}: StudioPortalProps) {
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [heroImgError, setHeroImgError] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      audioEngine.playBuy();
    } catch {
      // popup cancelled
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutPlayer();
      audioEngine.playPick();
    } finally {
      setAuthBusy(false);
    }
  };

  const showKromax = filter === 'all' || filter === 'Bulmaca' || filter === 'Strateji';
  const showGunship = filter === 'all' || filter === 'Aksiyon';
  const showMars = filter === 'all' || filter === 'Arcade';
  const showPrisma = filter === 'all' || filter === 'Bulmaca';
  const visibleImported = importedGames.filter((g) => {
    if (filter === 'all' || filter === 'imported') return true;
    return g.category === filter;
  });

  const totalCatalogCount = 4 + importedGames.length;

  return (
    <div className="min-h-screen bg-[#0A0C14] text-[#F1F5F9]">
      {/* Top Bar Contract: Exactly 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0A0C14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#studio-top"
            onClick={(e) => e.preventDefault()}
            className="whitespace-nowrap shrink-0"
          >
            <LexigardWordmark iconSize={32} textSizeClass="text-xl" />
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#katalog"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Oyun Kataloğu
            </a>
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                onOpenLeaderboard('campaign');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Puanlar Tablosu
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                onOpenImportModal();
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Oyun Aktar
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                onOpenTrends();
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Piyasa Analizi
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLaunchKromax()}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6D4AFF] via-[#EC4899] to-[#F59E0B] px-4 py-2 text-sm font-bold text-white shadow-sm transition-all hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
            >
              KROMAX Oyna
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="studio-top" className="mx-auto max-w-[1280px] px-6 py-10 lg:py-14">
        {/* Studio Hero Split */}
        <section className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-semibold text-[#F472B6]">
                Bağımsız Web Oyun Stüdyosu · {totalCatalogCount} Oyun Yayında
              </p>

              <h1
                className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
                style={{ textWrap: 'balance' }}
              >
                Tüm oyunlarımız tek bir stüdyo çatısında.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-300">
                Lexigard Play, yüksek tempolu bulmaca ve strateji oyunlarını tek bir platformda
                buluşturur. Yerleşik stüdyo oyunlarımızı canlı puan tablosuyla hemen oyna veya kendi
                geliştirdiğin web oyunlarını saniyeler içinde kataloğa aktar.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchKromax('campaign')}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#6D4AFF] via-[#EC4899] to-[#F59E0B] px-6 py-3 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  KROMAX&apos;ı Başlat
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    onOpenImportModal();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#131726] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#EC4899]/55 hover:bg-[#191F33] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4 text-[#F472B6]" />
                  Stüdyoya Oyun Aktar
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    onOpenLeaderboard('campaign');
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trophy className="h-4 w-4 text-[#F59E0B]" />
                  Sıralama
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:border-white/25 hover:text-white shrink-0 cursor-pointer"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Player Account & Studio Metrics Bar */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-white/[0.08] pt-6">
              <div className="flex items-center gap-8">
                <div>
                  <div className="text-xs text-slate-400">KROMAX Rekoru</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-white">
                    {Math.max(progress.bestCampaignScore, progress.bestEndlessScore).toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Massive Gunship</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-amber-400">
                    {gunshipBest.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Prizma 2048</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-white">
                    {prisma2048Best.toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>

              <div>
                {user ? (
                  <div className="flex items-center gap-3 text-xs">
                    <span className="max-w-[140px] truncate font-semibold text-white">
                      {user.displayName || 'Oyuncu'}
                    </span>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-slate-300 hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Çıkış
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleSignIn}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#131726] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#818CF8]/60 hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#818CF8]" />
                    Oyuncu Girişi
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Brand & Flagship Showcase Card */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111422] lg:col-span-6">
            {!heroImgError ? (
              <img
                src={KROMAX_HERO_IMG}
                alt="Lexigard Play amiral gemisi oyunu KROMAX tahtası"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full min-h-[320px] w-full object-cover opacity-85"
              />
            ) : (
              <div className="flex h-full min-h-[320px] items-center justify-center bg-gradient-to-br from-[#191D33] to-[#0A0C14]">
                <LexigardShield size={84} />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0C14] via-[#0A0C14]/35 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-[#0F121F]/90 shadow-lg backdrop-blur-sm shrink-0">
                  <LexigardShield size={38} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#F472B6]">
                    Amiral Gemisi · Yayında
                  </div>
                  <div className="font-display text-2xl font-extrabold text-white">KROMAX</div>
                  <div className="text-xs text-slate-300">
                    8×8 Blok Stratejisi · 14 Tılsım · Canlı Puanlar Tablosu
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onLaunchKromax()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0A0C14] hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Detay ve Oyna
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Studio Game Catalog Section */}
        <section id="katalog" className="mt-14 border-t border-white/[0.08] pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                Lexigard Play Oyun Kataloğu
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Stüdyo yapımlarını oyna veya kendi web oyunlarını buraya aktararak tek merkezden yönet
              </p>
            </div>

            {/* Interactive Category Filter Segmented Control */}
            <div className="flex items-center gap-1 rounded-lg bg-[#131726] p-1">
              {(
                [
                  { id: 'all', label: `Tümü (${totalCatalogCount})` },
                  { id: 'Aksiyon', label: 'Aksiyon 3D' },
                  { id: 'Arcade', label: 'Refleks & Arcade' },
                  { id: 'Bulmaca', label: 'Bulmaca' },
                  { id: 'Strateji', label: 'Strateji' },
                  { id: 'imported', label: `Aktarılanlar (${importedGames.length})` },
                ] as { id: CatalogFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setFilter(tab.id);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#232A42] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Asymmetric Bento Game Grid */}
          <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Flagship Card: KROMAX (Spans 2 columns on desktop) */}
            {showKromax ? (
              <article className="flex flex-col justify-between rounded-2xl border border-[#EC4899]/30 bg-gradient-to-br from-[#171A2E] via-[#121624] to-[#111422] p-6 lg:col-span-2">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F472B6]">
                      01 · Amiral Gemisi · Bulmaca / Strateji
                    </span>
                    <span className="font-mono-num text-slate-400">
                      Rekor: {Math.max(progress.bestCampaignScore, progress.bestEndlessScore).toLocaleString('tr-TR')}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl font-extrabold text-white">KROMAX</h3>
                      <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-slate-300">
                        Block Blast&apos;ın 8×8 blok yerleştirme akışı, Royal Match&apos;in renk füzyonu
                        patlayıcıları ve Balatro&apos;nun 14 tılsımlı roguelike çarpan motoru tek bir
                        oyunda. Canlı küresel Puanlar Tablosu ve salon yankılı ses efektleriyle.
                      </p>
                    </div>
                  </div>

                  {/* Quick Mode Launchers */}
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => onLaunchKromax('campaign')}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0D101B] px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:border-[#F59E0B]/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-[#F59E0B]" />
                        Sefer Modu
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onLaunchKromax('daily')}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0D101B] px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:border-sky-400/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-sky-400" />
                        Günlük Bulmaca
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onLaunchKromax('endless')}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0D101B] px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:border-emerald-400/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <InfinityIcon className="h-3.5 w-3.5 text-emerald-400" />
                        Sonsuz Arcade
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <div className="text-xs text-slate-400">
                    Canlı Firestore Sıralaması · 3 Oyun Modu · Klavye &amp; Dokunmatik
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenLeaderboard('campaign')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />
                      Puanlar Tablosu
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchKromax()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF6A] px-4 py-2 text-xs font-bold text-[#0A0C14] hover:bg-[#E5C484] whitespace-nowrap cursor-pointer"
                    >
                      Hemen Oyna
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ) : null}

            {/* Second Built-in Playable Studio Game: MASSIVE GUNSHIP 3D */}
            {showGunship ? (
              <article className="flex flex-col justify-between rounded-2xl border border-amber-500/35 bg-gradient-to-br from-[#21191a] via-[#131826] to-[#101522] p-6">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-400">02 · 3D Aksiyon Simülatörü</span>
                    <span className="font-mono-num text-slate-400">
                      Rekor: {gunshipBest.toLocaleString('tr-TR')}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shrink-0">
                      <Crosshair className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-white">
                        Massive Gunship 3D
                      </h3>
                      <div className="text-xs text-slate-400">Hava Muharebesi · 30mm Vulcan &amp; Füze</div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    Kanyon vadilerinde düşman taarruz helikopterleriyle 3D it dalaşına girin. Döner
                    top, akıllı füze kilidi, flare savunması, uçuş eğitimi ve hangar yükseltmeleriyle.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={() => onLaunchGunship('TRAINING')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/60 whitespace-nowrap cursor-pointer"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Uçuş Eğitimi
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchGunship('MENU')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                  >
                    Hemen Oyna
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ) : null}

            {/* Third Built-in Playable Studio Game: MARS'A BAS — 100€ KOZMİK REFLEKS */}
            {showMars ? (
              <article className="flex flex-col justify-between rounded-2xl border border-orange-500/35 bg-gradient-to-br from-[#1f161b] via-[#131727] to-[#0e1220] p-6">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-orange-400">03 · Kozmik Refleks</span>
                    <span className="font-mono-num text-slate-400">
                      Rekor: {marsBestEuros.toFixed(2)}€
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <MarsOrbitalEmblem size={44} />
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-white">
                        Gezegen Avı · Mars&apos;a Bas
                      </h3>
                      <div className="text-xs text-slate-400">9 Gezegen · 100€ Kozmik Refleks &amp; Hafıza</div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    Güneş etrafında dönen 9 gezegende kaybolan komutları sırayla aklında tut,
                    kozmik soruları çöz ve 10. Tur Boss&apos;unu geçerek 100€ büyük ödüle ulaş.
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <span className="text-xs text-slate-400">100€ Bilet · Ücretsiz Pratik</span>
                  <button
                    type="button"
                    onClick={onLaunchMarsReflex}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-[#0A0D18] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                  >
                    Hemen Oyna
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ) : null}

            {/* Fourth Built-in Playable Studio Game: PRİZMA 2048 */}
            {showPrisma ? (
              <article className="flex flex-col justify-between rounded-2xl border border-[#818CF8]/30 bg-[#121624] p-6">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#A5B4FC]">04 · Bulmaca</span>
                    <span className="font-mono-num text-slate-400">
                      Rekor: {prisma2048Best.toLocaleString('tr-TR')}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#EC4899] text-white shrink-0">
                      <Grid2x2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-white">Prizma 2048</h3>
                      <div className="text-xs text-slate-400">4×4 Sayı Füzyonu · Güç Kartlı</div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    Klasik 2048 akışına 3 Geri Al hakkı, istenilen taşı silen Taş Kırıcı gücü ve
                    Lexigard stüdyo ses efektleri eklendi.
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <span className="text-xs text-slate-400">Ok Tuşları · Kaydırma</span>
                  <button
                    type="button"
                    onClick={onLaunchPrisma2048}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#232A42] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D4AFF] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Hemen Oyna
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ) : null}

            {/* User-Imported / Transferred Studio Games */}
            {visibleImported.map((game) => {
              const style = STUDIO_ACCENT_STYLES[game.accent] ?? STUDIO_ACCENT_STYLES.pink;
              return (
                <article
                  key={game.id}
                  className={`flex flex-col justify-between rounded-2xl border ${style.border} bg-gradient-to-br ${style.bgGrad} bg-[#121624] p-6`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-semibold ${style.text}`}>
                        Aktarılan · {game.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveImported(game.id)}
                        aria-label={`${game.title} oyununu kaldır`}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.swatch} text-white shrink-0`}
                      >
                        <Gamepad2 className="h-5 w-5" />
                      </div>
                      <h3 className="truncate font-display text-xl font-extrabold text-white">
                        {game.title}
                      </h3>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      {game.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                    <span className="max-w-[150px] truncate text-[11px] text-slate-400">
                      {game.url.replace(/^https?:\/\//, '')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchImported(game)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#232A42] px-4 py-2 text-xs font-bold text-white hover:bg-[#EC4899] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Oyna
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Add / Transfer New Game Card */}
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                onOpenImportModal();
              }}
              className="group flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0F121E] p-6 text-center transition-colors hover:border-[#EC4899]/60 hover:bg-[#141829] cursor-pointer"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/12 bg-[#171C30] text-[#F472B6] transition-transform group-hover:scale-105">
                <Plus className="h-6 w-6" />
              </div>
              <div className="mt-4 font-display text-lg font-bold text-white">
                Yeni Oyun Aktar
              </div>
              <p className="mt-1.5 max-w-[28ch] text-xs leading-relaxed text-slate-400">
                Diğer web oyunlarını URL bağlantısıyla Lexigard Play kataloğuna ekle ve stüdyo içinden
                oynat.
              </p>
            </button>
          </div>
        </section>

        {/* Studio Capabilities / Architecture Strip */}
        <section className="mt-14 border-t border-white/[0.08] pt-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="text-xs font-semibold text-[#A5B4FC]">01. Ortak Stüdyo Altyapısı</div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                Tek Hesap ve Canlı Sıralama
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Google oyuncu profilin tüm Lexigard Play oyunlarında geçerlidir. Rekorların canlı
                Firestore puan tablosunda anında güncellenir.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#F472B6]">02. Dokunsal Ses Motoru</div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                Özel Web Audio Tasarımı
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Salon yankısı, dinamik kompresör ve yükselen pentatonik kombo akorlarıyla her oyun
                gecikmesiz ve zengin ses tepkisi verir.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#FCD34D]">03. Genişleyen Katalog</div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                Diğer Oyunlarını Anında Aktar
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Kendi geliştirdiğin HTML5 veya web tabanlı tüm oyunları stüdyo kataloğuna ekleyip
                doğrudan Lexigard Play oynatıcısında yayınlayabilirsin.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Studio Footer */}
      <footer className="mt-12 border-t border-white/[0.07] bg-[#080A11]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <LexigardWordmark iconSize={22} textSizeClass="text-sm" />
            <span>· Bağımsız Oyun Stüdyosu</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onOpenLeaderboard('campaign')}
              className="hover:text-white cursor-pointer"
            >
              Puanlar Tablosu
            </button>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="hover:text-white cursor-pointer"
            >
              Oyun Aktar
            </button>
            <button
              type="button"
              onClick={onOpenTrends}
              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              2026 Piyasa Analizi
            </button>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Globe className="h-3.5 w-3.5" />
              Lexigard Play
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
