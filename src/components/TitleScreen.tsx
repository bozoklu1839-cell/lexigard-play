import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Infinity as InfinityIcon,
  Layers,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTodayKey } from '../game/engine';
import { GameMode, SavedProgress } from '../game/types';
import { LexigardShield } from './LexigardLogo';

const HERO_IMG = '/src/assets/images/kromax_hero_tabletop_1797704572752.jpg';
const EMBLEM_IMG = '/src/assets/images/kromax_emblem_prism_1797704573358.jpg';

interface TitleScreenProps {
  progress: SavedProgress;
  muted: boolean;
  onToggleMute: () => void;
  onStartMode: (mode: GameMode) => void;
  onOpenLeaderboard: (mode?: GameMode) => void;
  onOpenTrends: () => void;
  onOpenHowToPlay: () => void;
  onBackToStudio?: () => void;
}

export function TitleScreen({
  progress,
  muted,
  onToggleMute,
  onStartMode,
  onOpenLeaderboard,
  onOpenTrends,
  onOpenHowToPlay,
  onBackToStudio,
}: TitleScreenProps) {
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const todayKey = getTodayKey();
  const todayRecord = progress.dailyCompletedDates[todayKey];

  return (
    <div className="min-h-screen bg-[#0C1016] text-[#F1F5F9]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 border-b border-white/[0.07] px-6 py-4">
        <div className="flex items-center gap-4 shrink-0">
          {onBackToStudio ? (
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#131826] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#EC4899]/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <LexigardShield size={18} />
              Lexigard Play
            </button>
          ) : null}
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            KROMAX
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => onStartMode('campaign')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sefer Modu
          </button>
          <button
            type="button"
            onClick={() => onStartMode('daily')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Günlük Bulmaca
          </button>
          <button
            type="button"
            onClick={() => onOpenLeaderboard('campaign')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Puanlar Tablosu
          </button>
          <button
            type="button"
            onClick={onOpenTrends}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            2026 Trend Analizi
          </button>
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nasıl Oynanır
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onStartMode('campaign')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-4 py-2 text-sm font-semibold text-[#0C1016] transition-colors hover:bg-[#E5C484] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Oyuna Başla
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero Split — 1440px native presence, items-stretch */}
      <main id="top" className="mx-auto max-w-[1240px] px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Left Copy & Primary Action */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-[#D4AF6A]">
                8×8 Blok Stratejisi · Renk Füzyonu · Tılsım Sinerjisi
              </p>

              <h1
                className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
                style={{ textWrap: 'balance' }}
              >
                Blokları yerleştir, sinerjiyi kur, çarpanı patlat.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-300">
                Dünyanın en çok oynanan bulmaca mekaniklerini tek bir derin strateji motorunda
                birleştirdik. Satır ve sütunları kır, aynı renkleri birleştirerek Bomba ve Prizma
                Kristali üret, her aşamadan sonra Sinerji Atölyesi&apos;nde 14 kural büken Tılsım
                toplayarak imkansız skorlara ulaş.
              </p>

              {/* Primary + Secondary actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartMode('campaign')}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#D4AF6A] px-6 py-3 text-sm font-bold text-[#0C1016] transition-transform duration-150 hover:bg-[#E5C484] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sefer Modunu Başlat
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenLeaderboard('campaign')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#151C26] px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-[#D4AF6A]/50 hover:bg-[#1B2432] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trophy className="h-4 w-4 text-[#D4AF6A]" />
                  Puanlar Tablosu
                </button>

                <button
                  type="button"
                  onClick={onOpenTrends}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 text-[#D4AF6A]" />
                  Trend Analizi
                </button>

                <button
                  type="button"
                  onClick={onOpenHowToPlay}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" />
                  Kurallar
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

            {/* Clean unboxed personal telemetry row */}
            <div className="mt-10 border-t border-white/[0.08] pt-6">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <div className="text-xs text-slate-400">Sefer Rekoru</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-white">
                    {progress.bestCampaignScore.toLocaleString('tr-TR')}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Aşama {progress.bestCampaignStage || 1}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Sonsuz Rekor</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-white">
                    {progress.bestEndlessScore.toLocaleString('tr-TR')}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {progress.totalRuns} oyun
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Günlük Skor</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[#D4AF6A]">
                    {todayRecord ? todayRecord.score.toLocaleString('tr-TR') : 'Bekliyor'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{todayKey}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual Showcase */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#131A24] lg:col-span-6">
            {!heroError ? (
              <img
                src={HERO_IMG}
                alt="KROMAX bazalt taş tahtası ve seramik geometrik bloklar"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="h-full min-h-[320px] w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#16202E] to-[#0C1016] p-8 text-center">
                <Layers className="h-12 w-12 text-[#D4AF6A]" />
                <div className="mt-3 font-display text-2xl font-bold text-white">KROMAX 8×8</div>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C1016]/90 via-[#0C1016]/20 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
              <div className="flex items-center gap-4">
                {!emblemError ? (
                  <img
                    src={EMBLEM_IMG}
                    alt="KROMAX Prizma Amblemi"
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemError(true)}
                    className="h-14 w-14 rounded-xl border border-[#D4AF6A]/40 object-cover shadow-lg shrink-0"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#D4AF6A]/40 bg-[#161E2B] text-[#D4AF6A] shrink-0">
                    <Layers className="h-6 w-6" />
                  </div>
                )}
                <div>
                  <div className="font-display text-lg font-bold text-white">
                    Sinerji Tabanlı Bulmaca Motoru
                  </div>
                  <div className="text-xs text-slate-300">
                    14 Kural Büken Tılsım · 3 Özel Çekirdek · Boss Turları
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Game Modes Strip — Full Width Below Hero */}
        <section className="mt-12 border-t border-white/[0.08] pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">Oyun Modunu Seç</h2>
            <p className="text-sm text-slate-400">
              Sürükle-bırak, tıkla-yerleştir ve klavye kısayolları desteklenir
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Mode 1: Campaign */}
            <button
              type="button"
              onClick={() => onStartMode('campaign')}
              className="group flex flex-col justify-between rounded-xl border border-[#D4AF6A]/30 bg-[#141B26] p-6 text-left transition-all duration-150 hover:border-[#D4AF6A]/70 hover:bg-[#192230] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#D4AF6A]">
                    Ana Mod · Roguelike
                  </span>
                  <Layers className="h-5 w-5 text-[#D4AF6A]" />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  Sefer Modu
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Aşamalı skor hedeflerini sınırlı hamlede geç, Boss kurallarına meydan oku ve her
                  tur sonunda Sinerji Atölyesi&apos;nden Tılsım toplayarak kendi kombo düzenini kur.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-sm font-semibold text-[#D4AF6A]">
                <span>Sefere Çık</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Mode 2: Daily Challenge */}
            <button
              type="button"
              onClick={() => onStartMode('daily')}
              className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#141B26] p-6 text-left transition-all duration-150 hover:border-white/30 hover:bg-[#192230] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {todayKey} · Ortak Tohum
                  </span>
                  <Calendar className="h-5 w-5 text-sky-400" />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  Günlük Meydan Okuma
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Bugün tüm dünyada herkes aynı tahta, aynı 2 başlangıç Tılsımı ve aynı 20 hamlelik
                  blok dizisiyle yarışıyor. Bitirince paylaşılabilir skor kartını kopyala.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-sm font-semibold text-white">
                <span>
                  {todayRecord
                    ? `Tekrar Dene (En İyi: ${todayRecord.score.toLocaleString('tr-TR')})`
                    : 'Günün Bulmacasını Oyna'}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Mode 3: Endless Arcade */}
            <button
              type="button"
              onClick={() => onStartMode('endless')}
              className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#141B26] p-6 text-left transition-all duration-150 hover:border-white/30 hover:bg-[#192230] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    Hamle Sınırı Yok · Otomatik Sinerji
                  </span>
                  <InfinityIcon className="h-5 w-5 text-emerald-400" />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  Sonsuz Arcade
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Hamle baskısı olmadan saf Block Blast akışı. Skor eşiklerini geçtikçe yeni
                  Tılsımlar açılır ve tahtada yer kalmayana kadar kombo zincirini büyütürsün.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-sm font-semibold text-white">
                <span>Sonsuz Modu Başlat</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
