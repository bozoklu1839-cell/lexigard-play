import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LogIn, LogOut, Medal, RefreshCw, Trophy, X } from 'lucide-react';
import {
  LeaderboardRecord,
  fetchLeaderboard,
  signInWithGoogle,
  signOutPlayer,
} from '../firebase';
import { audioEngine } from '../game/audio';
import { getTodayKey } from '../game/engine';
import { GameMode, SavedProgress } from '../game/types';

interface LeaderboardModalProps {
  initialMode?: GameMode;
  user: User | null;
  progress: SavedProgress;
  onClose: () => void;
}

const MODE_TABS: { id: GameMode; label: string }[] = [
  { id: 'campaign', label: 'Sefer Modu' },
  { id: 'daily', label: 'Günlük Bulmaca' },
  { id: 'endless', label: 'Sonsuz Arcade' },
];

export function LeaderboardModal({
  initialMode = 'campaign',
  user,
  progress,
  onClose,
}: LeaderboardModalProps) {
  const [activeMode, setActiveMode] = useState<GameMode>(initialMode);
  const [onlyToday, setOnlyToday] = useState(true);
  const [records, setRecords] = useState<LeaderboardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchLeaderboard(activeMode, {
        onlyTodayDaily: activeMode === 'daily' && onlyToday,
      });
      setRecords(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Quota exceeded')) {
        setErrorMsg('Günlük veritabanı okuma kotası doldu. Kota yarın sıfırlanacaktır.');
      } else {
        setErrorMsg('Puanlar tablosu yüklenirken bir hata oluştu. Lütfen tekrar dene.');
      }
    } finally {
      setLoading(false);
    }
  }, [activeMode, onlyToday]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      audioEngine.playBuy();
    } catch {
      // popup closed or blocked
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

  const todayKey = getTodayKey();
  const localBest =
    activeMode === 'campaign'
      ? progress.bestCampaignScore
      : activeMode === 'endless'
      ? progress.bestEndlessScore
      : progress.dailyCompletedDates[todayKey]?.score ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-[820px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#121822] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
              <Trophy className="h-4 w-4" />
              Küresel Sıralama · Canlı Veritabanı
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              Puanlar Tablosu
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

        {/* Mode Tabs & Account Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0F141D] px-6 py-3.5">
          <div className="flex items-center gap-1 rounded-lg bg-[#161E2B] p-1">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setActiveMode(tab.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeMode === tab.id
                    ? 'bg-[#D4AF6A] text-[#0C1016]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeMode === 'daily' ? (
              <button
                type="button"
                onClick={() => setOnlyToday((v) => !v)}
                className="rounded-lg border border-white/12 bg-[#161E2B] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#D4AF6A]/50 whitespace-nowrap cursor-pointer"
              >
                {onlyToday ? `Bugün (${todayKey})` : 'Tüm Günler'}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                loadData();
              }}
              aria-label="Listeyi Yenile"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {user ? (
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="max-w-[140px] truncate font-medium text-white">
                  {user.displayName || 'Oyuncu'}
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F2B3D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A3A52] whitespace-nowrap cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 text-[#D4AF6A]" />
                Google ile Giriş Yap
              </button>
            )}
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Personal Local Best Summary */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#161E2B] px-4 py-3 text-xs">
            <div className="text-slate-300">
              Cihazdaki En İyi Skorun:{' '}
              <strong className="font-mono-num text-sm text-[#F4CB78]">
                {localBest.toLocaleString('tr-TR')}
              </strong>
            </div>
            <div className="text-slate-400">
              Oyun sonunda skorunu Google hesabınla küresel listeye kaydedebilirsin
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5 py-6">
              {[0, 1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-12 animate-pulse rounded-lg bg-[#161E2B]"
                />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-6 text-center text-sm text-rose-200">
              {errorMsg}
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#161E2B] p-10 text-center">
              <Trophy className="mx-auto h-10 w-10 text-[#D4AF6A]/60" />
              <div className="mt-3 font-display text-lg font-bold text-white">
                Henüz kayıtlı skor yok
              </div>
              <p className="mt-1 text-sm text-slate-400">
                Bu modda bir koşu tamamlayıp puanını kaydederek zirvenin ilk sahibi ol!
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                    <th className="py-2.5 pr-3 font-medium">Sıra</th>
                    <th className="py-2.5 px-3 font-medium">Oyuncu</th>
                    <th className="py-2.5 px-3 text-right font-medium">Skor</th>
                    <th className="py-2.5 px-3 text-right font-medium">
                      {activeMode === 'campaign' ? 'Aşama' : activeMode === 'daily' ? 'Tarih' : 'Hat'}
                    </th>
                    <th className="py-2.5 px-3 text-right font-medium">En İyi Hamle</th>
                    <th className="py-2.5 pl-3 text-right font-medium">Kombo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {records.map((rec, index) => {
                    const rank = index + 1;
                    const isMe = user && rec.uid === user.uid;
                    const rankColor =
                      rank === 1
                        ? 'text-[#F4CB78]'
                        : rank === 2
                        ? 'text-slate-200'
                        : rank === 3
                        ? 'text-amber-500'
                        : 'text-slate-400';

                    return (
                      <tr
                        key={rec.id}
                        className={isMe ? 'bg-[#D4AF6A]/10' : 'hover:bg-white/[0.02]'}
                      >
                        <td className={`py-3 pr-3 font-mono-num font-bold ${rankColor}`}>
                          <div className="flex items-center gap-1.5">
                            {rank <= 3 ? <Medal className="h-4 w-4 shrink-0" /> : null}
                            <span>#{rank}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">{rec.playerName}</span>
                            {isMe ? (
                              <span className="text-[11px] font-semibold text-[#D4AF6A]">· Sen</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold text-[#F4CB78]">
                          {rec.score.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-xs text-slate-300">
                          {activeMode === 'campaign'
                            ? `Aşama ${rec.stage}`
                            : activeMode === 'daily'
                            ? rec.dateKey
                            : rec.linesCleared}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-xs text-slate-300">
                          {rec.bestSingleMove.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono-num text-xs font-semibold text-white">
                          {rec.maxCombo}×
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
