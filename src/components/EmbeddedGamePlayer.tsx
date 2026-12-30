import { useState } from 'react';
import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react';
import { ImportedStudioGame } from '../studio/catalog';
import { LexigardWordmark } from './LexigardLogo';

interface EmbeddedGamePlayerProps {
  game: ImportedStudioGame;
  onBackToStudio: () => void;
}

export function EmbeddedGamePlayer({ game, onBackToStudio }: EmbeddedGamePlayerProps) {
  const [frameKey, setFrameKey] = useState(0);

  return (
    <div className="flex h-screen flex-col bg-[#0A0C14] text-white">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0F121E] px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <LexigardWordmark iconSize={24} textSizeClass="text-base" />
          </button>
          <span className="text-slate-600">·</span>
          <span className="truncate text-sm font-bold text-white">{game.title}</span>
          <span className="hidden md:inline text-xs text-slate-400">· {game.category}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFrameKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Yenile
          </button>
          <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#EC4899]/50 hover:text-white whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Yeni Sekmede Aç
          </a>
        </div>
      </header>

      <div className="relative flex-1 bg-[#07080F]">
        <iframe
          key={frameKey}
          src={game.url}
          title={game.title}
          className="h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
          allow="fullscreen; autoplay; gamepad"
        />
      </div>
    </div>
  );
}
