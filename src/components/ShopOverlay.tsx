import { ArrowRight, Coins, Hammer, Palette, RefreshCw, RotateCw, Trash2 } from 'lucide-react';
import { MAX_RELICS, RELIC_MAP, getStageConfig } from '../game/constants';
import { RelicId, ToolsInventory, ToolType } from '../game/types';

interface ShopOverlayProps {
  clearedStage: number;
  stageScore: number;
  stageRewardGold: number;
  movesBonusGold: number;
  gold: number;
  ownedRelics: RelicId[];
  shopRelics: RelicId[];
  tools: ToolsInventory;
  rerollCost: number;
  onBuyRelic: (id: RelicId) => void;
  onSellRelic: (id: RelicId) => void;
  onBuyTool: (tool: ToolType | 'rotate') => void;
  onRerollShop: () => void;
  onNextStage: () => void;
}

const RARITY_STYLE = {
  common: { label: 'Standart', border: 'border-white/15', accent: 'text-slate-300' },
  rare: { label: 'Nadir', border: 'border-sky-400/40', accent: 'text-sky-300' },
  epic: { label: 'Destansı', border: 'border-[#D4AF6A]/55', accent: 'text-[#F4CB78]' },
};

export function ShopOverlay({
  clearedStage,
  stageScore,
  stageRewardGold,
  movesBonusGold,
  gold,
  ownedRelics,
  shopRelics,
  tools,
  rerollCost,
  onBuyRelic,
  onSellRelic,
  onBuyTool,
  onRerollShop,
  onNextStage,
}: ShopOverlayProps) {
  const nextCfg = getStageConfig(clearedStage + 1);
  const slotsFull = ownedRelics.length >= MAX_RELICS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
      <div className="max-h-[92vh] w-full max-w-[980px] overflow-y-auto rounded-2xl border border-white/12 bg-[#121822] p-6 shadow-2xl sm:p-8">
        {/* Header & Reward Summary */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <div className="text-xs font-semibold text-emerald-400">
              Aşama {clearedStage} Tamamlandı · Skor {stageScore.toLocaleString('tr-TR')}
            </div>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
              Sinerji Atölyesi
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Aşama ödülü +{stageRewardGold} Altın · Kalan hamle bonusu +{movesBonusGold} Altın
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-slate-400">Mevcut Altın</div>
              <div className="flex items-center justify-end gap-1.5 font-mono-num text-2xl font-bold text-[#F4CB78]">
                <Coins className="h-5 w-5" />
                {gold}
              </div>
            </div>

            <button
              type="button"
              onClick={onNextStage}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-5 py-3 text-sm font-bold text-[#0C1016] transition-colors hover:bg-[#E5C484] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Aşama {nextCfg.stage}&apos;e Geç
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Next Stage Preview Line */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#18212E] px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-2 text-slate-200">
            <span className="font-semibold text-white">
              Sıradaki: Aşama {nextCfg.stage} — {nextCfg.title}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-mono-num text-[#F4CB78]">
              Hedef {nextCfg.targetScore.toLocaleString('tr-TR')}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-mono-num text-slate-300">{nextCfg.moves} Hamle</span>
          </div>
          {nextCfg.isBoss && nextCfg.bossDescription ? (
            <div className="text-xs font-semibold text-rose-300">
              {nextCfg.bossName}: {nextCfg.bossDescription}
            </div>
          ) : null}
        </div>

        {/* Relic Draft */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">Tılsım Vitrini</h3>
              <p className="text-xs text-slate-400">
                En fazla {MAX_RELICS} tılsım taşıyabilirsin ({ownedRelics.length}/{MAX_RELICS} dolu)
              </p>
            </div>
            <button
              type="button"
              disabled={gold < rerollCost}
              onClick={onRerollShop}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#1A2332] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#D4AF6A]/50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Vitrini Yenile ({rerollCost} Altın)
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {shopRelics.length === 0 ? (
              <div className="col-span-3 rounded-xl border border-white/10 bg-[#161E2B] p-6 text-center text-sm text-slate-400">
                Tüm mevcut tılsımlar vitrinden alındı. Vitrini yenileyebilir veya sonraki aşamaya geçebilirsin.
              </div>
            ) : (
              shopRelics.map((id) => {
                const def = RELIC_MAP[id];
                const style = RARITY_STYLE[def.rarity];
                const canAfford = gold >= def.cost && !slotsFull;
                return (
                  <div
                    key={id}
                    className={`flex flex-col justify-between rounded-xl border ${style.border} bg-[#161E2B] p-5`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${style.accent}`}>
                          {style.label} · {def.tag}
                        </span>
                        <span className="font-mono-num font-bold text-[#F4CB78]">
                          {def.cost} Altın
                        </span>
                      </div>
                      <h4 className="mt-2 font-display text-lg font-bold text-white">
                        {def.name}
                      </h4>
                      <p className="mt-1.5 text-sm font-medium text-slate-200">{def.summary}</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">{def.detail}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyRelic(id)}
                      className="mt-5 w-full rounded-lg bg-[#233045] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#D4AF6A] hover:text-[#0C1016] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      {slotsFull
                        ? 'Yuva Dolu (Önce Bir Tılsım Sat)'
                        : gold < def.cost
                        ? `Yetersiz Altın (${def.cost})`
                        : `Satın Al — ${def.cost} Altın`}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Tactical Tool Restock */}
        <div className="mt-6 border-t border-white/[0.08] pt-5">
          <h3 className="font-display text-base font-bold text-white">Taktik Alet İkmali</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              disabled={gold < 3}
              onClick={() => onBuyTool('hammer')}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-[#161E2B] p-3.5 text-left transition-colors hover:border-[#D4AF6A]/45 disabled:opacity-40 cursor-pointer"
            >
              <div className="flex w-full items-center justify-between">
                <Hammer className="h-4 w-4 text-rose-400" />
                <span className="font-mono-num text-xs font-bold text-[#F4CB78]">3 Altın</span>
              </div>
              <div className="mt-2 text-sm font-semibold text-white">Çekiç (+1)</div>
              <div className="text-xs text-slate-400">Mevcut: {tools.hammer}</div>
            </button>

            <button
              type="button"
              disabled={gold < 2}
              onClick={() => onBuyTool('reroll')}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-[#161E2B] p-3.5 text-left transition-colors hover:border-[#D4AF6A]/45 disabled:opacity-40 cursor-pointer"
            >
              <div className="flex w-full items-center justify-between">
                <RefreshCw className="h-4 w-4 text-sky-400" />
                <span className="font-mono-num text-xs font-bold text-[#F4CB78]">2 Altın</span>
              </div>
              <div className="mt-2 text-sm font-semibold text-white">El Yenile (+1)</div>
              <div className="text-xs text-slate-400">Mevcut: {tools.reroll}</div>
            </button>

            <button
              type="button"
              disabled={gold < 3}
              onClick={() => onBuyTool('prism_paint')}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-[#161E2B] p-3.5 text-left transition-colors hover:border-[#D4AF6A]/45 disabled:opacity-40 cursor-pointer"
            >
              <div className="flex w-full items-center justify-between">
                <Palette className="h-4 w-4 text-violet-400" />
                <span className="font-mono-num text-xs font-bold text-[#F4CB78]">3 Altın</span>
              </div>
              <div className="mt-2 text-sm font-semibold text-white">Renk Klonu (+1)</div>
              <div className="text-xs text-slate-400">Mevcut: {tools.prism_paint}</div>
            </button>

            <button
              type="button"
              disabled={gold < 2}
              onClick={() => onBuyTool('rotate')}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-[#161E2B] p-3.5 text-left transition-colors hover:border-[#D4AF6A]/45 disabled:opacity-40 cursor-pointer"
            >
              <div className="flex w-full items-center justify-between">
                <RotateCw className="h-4 w-4 text-emerald-400" />
                <span className="font-mono-num text-xs font-bold text-[#F4CB78]">2 Altın</span>
              </div>
              <div className="mt-2 text-sm font-semibold text-white">Döndürme (+3)</div>
              <div className="text-xs text-slate-400">Mevcut: {tools.rotateCharges}</div>
            </button>
          </div>
        </div>

        {/* Owned Relics Management (Sell to open slots) */}
        {ownedRelics.length > 0 ? (
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <h3 className="font-display text-sm font-bold text-slate-200">
              Aktif Tılsımların ({ownedRelics.length}/{MAX_RELICS})
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {ownedRelics.map((id) => {
                const def = RELIC_MAP[id];
                const refund = Math.max(2, Math.floor(def.cost / 2));
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#18212E] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{def.name}</div>
                      <div className="truncate text-[11px] text-slate-400">{def.summary}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSellRelic(id)}
                      title={`Sat (+${refund} Altın)`}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-300 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />+{refund}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
