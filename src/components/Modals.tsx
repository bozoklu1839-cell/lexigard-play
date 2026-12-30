import { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, LogIn, RotateCcw, Send, TrendingUp, Trophy, X } from 'lucide-react';
import { sanitizePlayerName, signInWithGoogle, submitLeaderboardScore } from '../firebase';
import { audioEngine } from '../game/audio';
import { MARKET_TREND_GAMES, RELIC_MAP } from '../game/constants';
import { getTodayKey } from '../game/engine';
import { GameMode, RelicId, RunStats } from '../game/types';

export function TrendAnalysisModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
      <div className="max-h-[88vh] w-full max-w-[880px] overflow-y-auto rounded-2xl border border-white/12 bg-[#121822] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
              <TrendingUp className="h-4 w-4" />
              2025–2026 Küresel Bulmaca Pazarı Araştırması
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              En Çok Oynanan Bulmaca Oyunları ve KROMAX Evrimi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Mobil ve web listelerinin zirvesindeki en çok oynanan 5 bulmaca fenomenini analiz ettik ve
          her birinin kitle toplayan en güçlü kancasını tek bir derin strateji oyununda birleştirdik.
        </p>

        <div className="mt-6 space-y-4">
          {MARKET_TREND_GAMES.map((item) => (
            <div
              key={item.rank}
              className="rounded-xl border border-white/10 bg-[#161E2B] p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-white">
                  {item.rank}. {item.name}
                </h3>
                <span className="text-xs text-slate-400">
                  {item.studio} · {item.genre}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-semibold text-slate-400">
                    Neden Milyonları Topluyor?
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{item.whyViral}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#D4AF6A]">
                    KROMAX&apos;ta Nasıl Geliştirildi?
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-100">
                    {item.kromaxEvolution}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-bold text-[#0C1016] hover:bg-[#E5C484] cursor-pointer"
          >
            Anladım, Oyuna Dön
          </button>
        </div>
      </div>
    </div>
  );
}

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
      <div className="max-h-[88vh] w-full max-w-[740px] overflow-y-auto rounded-2xl border border-white/12 bg-[#121822] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 className="font-display text-2xl font-extrabold text-white">Nasıl Oynanır?</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-300">
          <div>
            <h3 className="font-display text-base font-bold text-white">
              01. Blok Yerleştirme ve Hat Kırımı
            </h3>
            <p className="mt-1">
              Alttaki 3 parçayı 8×8 tahtaya sürükleyip bırak veya parçaya tıklayıp ardından tahtadaki
              hedef kareye tıkla. Tamamlanan her yatay satır veya dikey sütun kırılır. Aynı anda hem
              satır hem sütun kırmak <strong>Çift Kesişim</strong> çarpanı kazandırır.
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-white">
              02. Renk Füzyonu ve Özel Çekirdek Taşları
            </h3>
            <p className="mt-1">
              Aynı renkten <strong>5 veya daha fazla</strong> taşı birbirine temas ettirdiğinde ya da
              tek hamlede 2+ hat kırdığında tahtada özel bir çekirdek doğar:
              <strong className="text-[#F4CB78]"> Bomba</strong> (3×3 alanı patlatır),
              <strong className="text-white"> Lazer</strong> (tüm satır/sütunu keser) veya
              <strong className="text-sky-300"> Prizma Kristali</strong> (tahtadaki en yoğun rengin
              tamamını zincirleme siler!).
            </p>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-white">
              03. Sinerji Atölyesi ve Tılsımlar
            </h3>
            <p className="mt-1">
              Sefer Modu&apos;nda her aşama hedef puanını sınırlı hamlede geçtiğinde Atölye açılır.
              En fazla 5 Tılsım biriktirerek puanını <code className="font-mono-num text-[#F4CB78]">Temel × Çarpan</code> formülüyle
              katlayabilirsin. Buzul kaplı taşlar normal kırılımda önce çatlar; Bomba/Lazer/Prizma
              ile tek seferde parçalanır.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#161E2B] p-4">
            <div className="text-xs font-semibold text-[#D4AF6A]">Klavye Kısayolları</div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-300 sm:grid-cols-4">
              <div><strong className="text-white">1 / 2 / 3</strong> — Parça Seç</div>
              <div><strong className="text-white">R</strong> — Parçayı Döndür</div>
              <div><strong className="text-white">H</strong> — Depoya Al/Değiştir</div>
              <div><strong className="text-white">Esc</strong> — Seçimi İptal Et</div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-bold text-[#0C1016] hover:bg-[#E5C484] cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}

interface EndRunModalProps {
  mode: GameMode;
  stage: number;
  isVictory: boolean;
  reason: string;
  stats: RunStats;
  relics: RelicId[];
  user: User | null;
  onOpenLeaderboard: (mode: GameMode) => void;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export function EndRunModal({
  mode,
  stage,
  isVictory,
  reason,
  stats,
  relics,
  user,
  onOpenLeaderboard,
  onPlayAgain,
  onGoHome,
}: EndRunModalProps) {
  const [copied, setCopied] = useState(false);
  const [playerName, setPlayerName] = useState<string>(() =>
    sanitizePlayerName(user?.displayName || localStorage.getItem('kromax_player_name') || 'Kromax Oyuncu')
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const modeTitle =
    mode === 'daily'
      ? `Günlük Meydan Okuma (${getTodayKey()})`
      : mode === 'endless'
      ? 'Sonsuz Arcade'
      : `Sefer Modu · Aşama ${stage}`;

  const shareGridRows: string[] = [];
  const symbols = stats.historySymbols.slice(-20);
  for (let i = 0; i < symbols.length; i += 5) {
    shareGridRows.push(symbols.slice(i, i + 5).join(''));
  }

  const shareText = [
    `KROMAX — ${modeTitle}`,
    `Skor: ${stats.totalScore.toLocaleString('tr-TR')} | En Büyük Hamle: ${stats.bestSingleMove.toLocaleString('tr-TR')} | Kombo: ${stats.maxCombo}×`,
    shareGridRows.length > 0 ? shareGridRows.join('\n') : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      audioEngine.playPick();
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveScore = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
      }
      const cleanName = sanitizePlayerName(playerName || currentUser.displayName || 'Kromax Oyuncu');
      setPlayerName(cleanName);
      localStorage.setItem('kromax_player_name', cleanName);

      const res = await submitLeaderboardScore({
        mode,
        playerName: cleanName,
        score: stats.totalScore,
        stage: Math.max(1, stage),
        maxCombo: stats.maxCombo,
        bestSingleMove: stats.bestSingleMove,
        linesCleared: stats.totalLinesCleared,
      });

      audioEngine.playBuy();
      if (res.status === 'kept_higher') {
        setSubmitStatus(
          `Önceki rekorun (${res.bestScore.toLocaleString('tr-TR')}) daha yüksek olduğu için korundu.`
        );
      } else {
        setSubmitStatus('Skorun Puanlar Tablosuna kaydedildi!');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setSubmitError('Giriş penceresi kapatıldı.');
      } else if (msg.includes('Quota exceeded')) {
        setSubmitError('Günlük veritabanı yazma kotası doldu.');
      } else {
        setSubmitError('Skor kaydedilemedi. Lütfen tekrar dene.');
      }
      audioEngine.playInvalid();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
      <div className="max-h-[92vh] w-full max-w-[580px] overflow-y-auto rounded-2xl border border-white/12 bg-[#121822] p-6 shadow-2xl sm:p-7">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold text-[#D4AF6A]">{modeTitle}</div>
          <Trophy className={`h-6 w-6 ${isVictory ? 'text-[#F4CB78]' : 'text-slate-400'}`} />
        </div>

        <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
          {mode === 'daily'
            ? 'Günlük Koşu Tamamlandı!'
            : isVictory
            ? 'Zirveye Ulaştın!'
            : 'Oyun Sona Erdi'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">{reason}</p>

        {/* Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#161E2B] p-3.5">
            <div className="text-[11px] text-slate-400">Toplam Skor</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F4CB78]">
              {stats.totalScore.toLocaleString('tr-TR')}
            </div>
          </div>
          <div className="rounded-xl bg-[#161E2B] p-3.5">
            <div className="text-[11px] text-slate-400">En İyi Hamle</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-white">
              {stats.bestSingleMove.toLocaleString('tr-TR')}
            </div>
          </div>
          <div className="rounded-xl bg-[#161E2B] p-3.5">
            <div className="text-[11px] text-slate-400">Maks Kombo</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-white">
              {stats.maxCombo}×
            </div>
          </div>
          <div className="rounded-xl bg-[#161E2B] p-3.5">
            <div className="text-[11px] text-slate-400">Kırılan Hat</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-white">
              {stats.totalLinesCleared}
            </div>
          </div>
        </div>

        {/* Global Leaderboard Submission */}
        <div className="mt-5 rounded-xl border border-[#D4AF6A]/30 bg-[#161E2B] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">Puanlar Tablosuna Kaydet</span>
            <button
              type="button"
              onClick={() => onOpenLeaderboard(mode)}
              className="text-xs font-semibold text-[#D4AF6A] hover:underline cursor-pointer"
            >
              Sıralamayı Gör →
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              maxLength={24}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Oyuncu adın (2-24 karakter)"
              className="flex-1 rounded-lg border border-white/12 bg-[#0E131B] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#D4AF6A] focus:outline-none"
            />
            <button
              type="button"
              disabled={submitting || Boolean(submitStatus)}
              onClick={handleSaveScore}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF6A] px-4 py-2 text-xs font-bold text-[#0C1016] hover:bg-[#E5C484] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? <Send className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
              {submitting
                ? 'Kaydediliyor...'
                : submitStatus
                ? 'Kaydedildi'
                : user
                ? 'Skoru Kaydet'
                : 'Google ile Kaydet'}
            </button>
          </div>

          {submitStatus ? (
            <p className="mt-2 text-xs font-medium text-emerald-400">{submitStatus}</p>
          ) : null}
          {submitError ? (
            <p className="mt-2 text-xs font-medium text-rose-400">{submitError}</p>
          ) : null}
        </div>

        {/* Shareable Emoji Grid Card */}
        <div className="mt-4 rounded-xl border border-white/10 bg-[#0E131B] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">Paylaşım Kartı</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#192230] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#D4AF6A]/60 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Kopyalandı' : 'Skor Kartını Kopyala'}
            </button>
          </div>
          <pre className="mt-2.5 whitespace-pre-wrap font-mono-num text-xs leading-relaxed text-slate-300">
            {shareText}
          </pre>
        </div>

        {relics.length > 0 ? (
          <div className="mt-4 text-xs text-slate-400">
            Kullanılan Tılsımlar:{' '}
            <span className="text-slate-200">
              {relics.map((id) => RELIC_MAP[id]?.name).join(' · ')}
            </span>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="rounded-lg border border-white/12 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ana Menü
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-bold text-[#0C1016] hover:bg-[#E5C484] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Tekrar Oyna
          </button>
        </div>
      </div>
    </div>
  );
}
