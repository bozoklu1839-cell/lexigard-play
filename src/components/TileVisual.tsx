import { Flame, MoveHorizontal, MoveVertical, Sparkles } from 'lucide-react';
import { TILE_PALETTE } from '../game/constants';
import { Piece, SpecialType, TileColor } from '../game/types';

function ColorGlyph({ color }: { color: TileColor }) {
  // Subtle geometric inlay so color is never the sole differentiator
  switch (color) {
    case 'ruby':
      return (
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 opacity-35" fill="currentColor" aria-hidden="true">
          <path d="M8 2L14 8L8 14L2 8Z" />
        </svg>
      );
    case 'sapphire':
      return (
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 opacity-35" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <circle cx="8" cy="8" r="4.5" />
        </svg>
      );
    case 'emerald':
      return (
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 opacity-35" fill="currentColor" aria-hidden="true">
          <path d="M8 2.5L14 13H2Z" />
        </svg>
      );
    case 'amber':
      return (
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 opacity-35" fill="currentColor" aria-hidden="true">
          <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />
        </svg>
      );
    case 'amethyst':
      return (
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 opacity-35" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5L13.5 4.75V11.25L8 14.5L2.5 11.25V4.75Z" />
        </svg>
      );
  }
}

export function SpecialOverlay({ special, compact = false }: { special: SpecialType; compact?: boolean }) {
  const iconCls = compact ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-5 sm:w-5';
  if (special === 'bomb') {
    return (
      <div className="flex items-center justify-center rounded-md bg-black/45 p-1 text-[#FFE082] shadow-sm ring-1 ring-[#FFE082]/60">
        <Flame className={iconCls} strokeWidth={2.5} />
      </div>
    );
  }
  if (special === 'laser_h') {
    return (
      <div className="flex items-center justify-center rounded-md bg-black/45 p-1 text-white shadow-sm ring-1 ring-white/60">
        <MoveHorizontal className={iconCls} strokeWidth={2.6} />
      </div>
    );
  }
  if (special === 'laser_v') {
    return (
      <div className="flex items-center justify-center rounded-md bg-black/45 p-1 text-white shadow-sm ring-1 ring-white/60">
        <MoveVertical className={iconCls} strokeWidth={2.6} />
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center rounded-md bg-white/25 p-1 text-white shadow-sm ring-1 ring-white/80">
      <Sparkles className={iconCls} strokeWidth={2.5} />
    </div>
  );
}

interface TileVisualProps {
  color: TileColor;
  special?: SpecialType;
  ice?: number;
  justPlaced?: boolean;
  willClear?: boolean;
  ghost?: boolean;
  invalidGhost?: boolean;
  compact?: boolean;
}

export function TileVisual({
  color,
  special,
  ice,
  justPlaced,
  willClear,
  ghost,
  invalidGhost,
  compact,
}: TileVisualProps) {
  const pal = TILE_PALETTE[color];

  if (invalidGhost) {
    return (
      <div className="h-full w-full rounded-[7px] border border-red-400/70 bg-red-500/30" />
    );
  }

  return (
    <div
      className={[
        'relative flex h-full w-full items-center justify-center overflow-hidden rounded-[7px] border transition-transform duration-150',
        pal.bg,
        pal.border,
        ghost ? 'opacity-65 ring-1 ring-white/50' : 'tile-bevel',
        justPlaced ? 'animate-tile-pop' : '',
        willClear ? 'animate-preview-pulse ring-2 ring-[#F4CB78] brightness-125' : '',
        special === 'prism' ? 'ring-1 ring-white/75' : '',
      ].join(' ')}
    >
      {/* Top specular facet */}
      <div
        className="pointer-events-none absolute inset-x-1 top-0.5 h-[28%] rounded-t-[4px] bg-gradient-to-b from-white/30 to-transparent"
        aria-hidden="true"
      />

      {/* Inner icon: special or subtle colorblind glyph */}
      <div className="relative z-10 text-white">
        {special ? <SpecialOverlay special={special} compact={compact} /> : <ColorGlyph color={color} />}
      </div>

      {/* Frost / Ice layer */}
      {ice && ice > 0 ? (
        <div
          className="pointer-events-none absolute inset-0 z-20 rounded-[7px] border-2 border-sky-200/80 bg-sky-100/25"
          title="Buzul katmanı: Kırmak için 2 kez temizle veya patlat"
        >
          <svg
            viewBox="0 0 32 32"
            className="h-full w-full opacity-70"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <path d="M2 8L12 14L8 28" />
            <path d="M30 6L19 15L25 29" />
            <path d="M12 14L19 15" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}

interface PieceMiniViewProps {
  piece: Piece;
  cellSize?: number;
  dimmed?: boolean;
}

export function PieceMiniView({ piece, cellSize = 22, dimmed = false }: PieceMiniViewProps) {
  const rows = piece.matrix.length;
  const cols = piece.matrix[0].length;
  let firstCellMarked = false;

  return (
    <div
      className={`grid gap-[3px] transition-opacity duration-150 ${dimmed ? 'opacity-35 grayscale-[40%]' : 'opacity-100'}`}
      style={{
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
      }}
    >
      {piece.matrix.map((row, r) =>
        row.map((val, c) => {
          if (!val) return <div key={`${r}-${c}`} />;
          const showSpecial = piece.special && !firstCellMarked ? piece.special : undefined;
          if (showSpecial) firstCellMarked = true;
          return (
            <div key={`${r}-${c}`} style={{ width: cellSize, height: cellSize }}>
              <TileVisual color={piece.color} special={showSpecial} compact />
            </div>
          );
        })
      )}
    </div>
  );
}
