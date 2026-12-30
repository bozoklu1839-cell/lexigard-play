import { Coins, Sparkles, Trophy, X } from 'lucide-react';
import { MarsReflexStats } from './marsStorage';
import { SOLAR_PLANETS } from './planetData';

export type GezegenModalKind = 'planets' | 'vault' | 'rules' | 'scores' | null;

interface GezegenModalsProps {
  activeModal: GezegenModalKind;
  stats: MarsReflexStats;
  onAddCredits: (amount: number) => void;
  onClose: () => void;
}

export function GezegenModals({
  activeModal,
  stats,
  onAddCredits,
  onClose,
}: GezegenModalsProps) {
  if (!activeModal) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[86vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F1424] p-6 shadow-2xl"
      >
        {/* 9 GEZEGENİ İNCELE */}
        {activeModal === 'planets' ? (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-amber-400">Güneş Sistemi Rehberi</div>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                  9 Gezegeni İncele
                </h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {SOLAR_PLANETS.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-[#151C32] p-3.5"
                >
                  <div
                    className="mt-0.5 h-9 w-9 shrink-0 rounded-full border border-white/25 shadow-inner"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${p.colors[0]}, ${p.colors[1]} 55%, ${p.colors[2]})`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-white">
                        {p.label}
                      </span>
                      <span className="text-[11px] font-medium text-amber-300">{p.subtitle}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{p.fact}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {/* KREDİ & KASA */}
        {activeModal === 'vault' ? (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-emerald-400">Oyun İçi Ekonomi</div>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                  Kredi &amp; Kasa
                </h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
                <div className="text-xs text-slate-300">Kozmik Kredi</div>
                <div className="mt-1 font-mono-num text-2xl font-black text-emerald-400">
                  {stats.credits} K
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-4">
                <div className="text-xs text-slate-300">Kasa Payımız</div>
                <div className="mt-1 font-mono-num text-2xl font-black text-amber-400">
                  {stats.vaultEuros.toFixed(2)} €
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-300">
              Kozmik Kredi ile 100€ Ödüllü Bilet alabilir, oyun içinde <strong className="text-white">+1 Can</strong>,{' '}
              <strong className="text-white">+10 sn</strong> süre uzatma veya görev sonunda{' '}
              <strong className="text-white">Hemen Kurtar &amp; Tur Atla</strong> özelliklerini
              kullanabilirsin.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onAddCredits(30)}
                className="flex items-center justify-between rounded-xl border border-emerald-400/40 bg-[#142429] px-4 py-3 text-left text-xs font-bold text-emerald-200 hover:bg-emerald-900/40 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Coins className="h-4 w-4 text-emerald-400" />
                  Hızlı Takviye
                </span>
                <span className="font-mono-num text-emerald-300">+30 Kredi</span>
              </button>

              <button
                type="button"
                onClick={() => onAddCredits(60)}
                className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-[#251E14] px-4 py-3 text-left text-xs font-bold text-amber-200 hover:bg-amber-900/40 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  Kozmik Paket
                </span>
                <span className="font-mono-num text-amber-300">+60 Kredi</span>
              </button>
            </div>
          </>
        ) : null}

        {/* OYUN KURALLARI */}
        {activeModal === 'rules' ? (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-amber-400">Gezegen Avı · 100€</div>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                  Oyun Kuralları
                </h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate-300">
              <p>
                <strong className="text-white">1. Basitten Zora Akış:</strong> 1. turda{' '}
                <span className="text-emerald-400">“Venüs’e Bas”</span> gibi tek gezegenle başlar,
                2. turda sırayla iki gezegen istenir, 3. turda{' '}
                <span className="text-sky-400">“4’e Bas”, “7’ye 3 Kere Bas”</span> gibi sayı ve
                çoklu tık komutlarına geçilir.
              </p>
              <p>
                <strong className="text-white">2. Matematik, Sahte Gezegen &amp; BASMA! Tuzakları:</strong>{' '}
                4. turdan itibaren şaşırtmacalı matematik işlemleri, yörüngede beliren{' '}
                <span className="text-rose-400">sahte gezegenler</span>,{' '}
                <span className="text-rose-400">“BASMA!”</span> tuzakları ve kolaydan zora kozmik
                sorular devreye girer.
              </p>
              <p>
                <strong className="text-white">3. 5. Tur Ara Boss &amp; 10. Tur Final Boss:</strong>{' '}
                5. Tur Ara Boss’u geçerek <strong className="text-amber-300">+15 Kozmik Kredi</strong>{' '}
                kazan, 10. Tur Final Boss’unu tamamlayarak{' '}
                <strong className="text-emerald-400">100€ Büyük Ödülü</strong> kasana ekle!
              </p>
              <p>
                <strong className="text-white">4. Market ve Kurtarma:</strong> Oyun içi puan (
                <strong className="text-amber-300">P</strong>) ile yazıyı tekrar açabilir, +5 sn
                süre ekleyebilir, yörüngeyi yavaşlatabilir veya kalkan alabilirsin. Süre biterse{' '}
                <strong className="text-emerald-300">Kozmik Kredi</strong> ile hemen kurtarıp devam
                edebilirsin.
              </p>
            </div>
          </>
        ) : null}

        {/* SKOR TABLOSU */}
        {activeModal === 'scores' ? (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-amber-400">Kişisel Rekorlar</div>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                  Skor Tablosu
                </h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-white/10 bg-[#151C32] p-3">
                <div className="text-[11px] text-slate-400">En Yüksek Skor</div>
                <div className="mt-0.5 font-mono-num text-lg font-extrabold text-amber-400">
                  {stats.bestScore.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#151C32] p-3">
                <div className="text-[11px] text-slate-400">En Uzun Combo</div>
                <div className="mt-0.5 font-mono-num text-lg font-extrabold text-orange-400">
                  {stats.bestCombo}x
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#151C32] p-3">
                <div className="text-[11px] text-slate-400">100€ Zaferi</div>
                <div className="mt-0.5 font-mono-num text-lg font-extrabold text-emerald-400">
                  {stats.completed100Count}
                </div>
              </div>
            </div>

            {stats.history.length === 0 ? (
              <div className="mt-5 rounded-xl border border-white/10 bg-[#13192C] p-6 text-center text-xs text-slate-400">
                Henüz kayıtlı bir koşun yok. İlk oyununu tamamlayarak rekorunu kaydet!
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {stats.history.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#151C32] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num font-bold text-slate-400">#{idx + 1}</span>
                      <div>
                        <div className="font-semibold text-white">
                          Tur {entry.round}{' '}
                          {entry.won100 ? (
                            <span className="ml-1 text-emerald-400">· 100€ KAZANDI</span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {entry.combo}x Combo · {entry.avgMs ? `${entry.avgMs}ms` : '—'} ·{' '}
                          {entry.dateStr}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono-num text-sm font-extrabold text-amber-400">
                      {entry.won100 ? <Trophy className="h-3.5 w-3.5 text-emerald-400" /> : null}
                      {entry.score.toLocaleString('tr-TR')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-[#090D18] hover:bg-amber-400 cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
