import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Hammer,
  HelpCircle,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LexigardWordmark } from '../components/LexigardLogo';
import { audioEngine } from '../game/audio';
import { loadPrisma2048Best, savePrisma2048Best } from '../studio/catalog';

interface Prisma2048GameProps {
  muted: boolean;
  onToggleMute: () => void;
  onBackToStudio: () => void;
  onScoreChanged?: (best: number) => void;
}

type Grid4 = number[][];
type Dir = 'up' | 'down' | 'left' | 'right';

const GRID_SIZE = 4;

const TILE_STYLES: Record<number, string> = {
  2: 'bg-[#1D2436] text-slate-100 border-white/10',
  4: 'bg-[#25304A] text-white border-white/15',
  8: 'bg-gradient-to-br from-[#6D4AFF] to-[#4F46E5] text-white border-[#818CF8]/40',
  16: 'bg-gradient-to-br from-[#9333EA] to-[#6D28D9] text-white border-[#C084FC]/40',
  32: 'bg-gradient-to-br from-[#DB2777] to-[#9D174D] text-white border-[#F472B6]/45',
  64: 'bg-gradient-to-br from-[#E11D48] to-[#9F1239] text-white border-[#FB7185]/45',
  128: 'bg-gradient-to-br from-[#EA580C] to-[#B45309] text-white border-[#FDBA74]/45',
  256: 'bg-gradient-to-br from-[#D97706] to-[#92400E] text-white border-[#FCD34D]/50',
  512: 'bg-gradient-to-br from-[#059669] to-[#065F46] text-white border-[#6EE7B7]/45',
  1024: 'bg-gradient-to-br from-[#0284C7] to-[#1E40AF] text-white border-[#7DD3FC]/50',
  2048: 'bg-gradient-to-br from-[#F59E0B] via-[#EC4899] to-[#6D4AFF] text-white border-white/70',
};

function createEmptyGrid(): Grid4 {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

function cloneGrid(g: Grid4): Grid4 {
  return g.map((r) => [...r]);
}

function spawnTile(grid: Grid4): Grid4 {
  const empty: [number, number][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = cloneGrid(grid);
  next[r][c] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function initGameGrid(): Grid4 {
  return spawnTile(spawnTile(createEmptyGrid()));
}

function slideLine(line: number[]): { result: number[]; gained: number; merges: number } {
  const compact = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  let merges = 0;
  for (let i = 0; i < compact.length; i++) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const val = compact[i] * 2;
      merged.push(val);
      gained += val;
      merges += 1;
      i += 1;
    } else {
      merged.push(compact[i]);
    }
  }
  while (merged.length < GRID_SIZE) merged.push(0);
  return { result: merged, gained, merges };
}

function moveGrid(grid: Grid4, dir: Dir): { next: Grid4; moved: boolean; gained: number; merges: number } {
  const next = createEmptyGrid();
  let moved = false;
  let gained = 0;
  let merges = 0;

  for (let i = 0; i < GRID_SIZE; i++) {
    const line: number[] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      if (dir === 'left') line.push(grid[i][j]);
      else if (dir === 'right') line.push(grid[i][GRID_SIZE - 1 - j]);
      else if (dir === 'up') line.push(grid[j][i]);
      else line.push(grid[GRID_SIZE - 1 - j][i]);
    }

    const res = slideLine(line);
    gained += res.gained;
    merges += res.merges;

    for (let j = 0; j < GRID_SIZE; j++) {
      const val = res.result[j];
      if (dir === 'left') {
        if (grid[i][j] !== val) moved = true;
        next[i][j] = val;
      } else if (dir === 'right') {
        if (grid[i][GRID_SIZE - 1 - j] !== val) moved = true;
        next[i][GRID_SIZE - 1 - j] = val;
      } else if (dir === 'up') {
        if (grid[j][i] !== val) moved = true;
        next[j][i] = val;
      } else {
        if (grid[GRID_SIZE - 1 - j][i] !== val) moved = true;
        next[GRID_SIZE - 1 - j][i] = val;
      }
    }
  }

  return { next, moved, gained, merges };
}

function canMoveAny(grid: Grid4): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) return true;
      if (c + 1 < GRID_SIZE && grid[r][c] === grid[r][c + 1]) return true;
      if (r + 1 < GRID_SIZE && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export function Prisma2048Game({
  muted,
  onToggleMute,
  onBackToStudio,
  onScoreChanged,
}: Prisma2048GameProps) {
  const [grid, setGrid] = useState<Grid4>(() => initGameGrid());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => loadPrisma2048Best());
  const [history, setHistory] = useState<{ grid: Grid4; score: number }[]>([]);
  const [undosLeft, setUndosLeft] = useState(3);
  const [smashLeft, setSmashLeft] = useState(1);
  const [smashMode, setSmashMode] = useState(false);
  const [reached2048, setReached2048] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetGame = useCallback(() => {
    setGrid(initGameGrid());
    setScore(0);
    setHistory([]);
    setUndosLeft(3);
    setSmashLeft(1);
    setSmashMode(false);
    setReached2048(false);
    setGameOver(false);
    audioEngine.playPick();
  }, []);

  const performMove = useCallback(
    (dir: Dir) => {
      if (gameOver || smashMode) return;
      const { next, moved, gained, merges } = moveGrid(grid, dir);
      if (!moved) {
        audioEngine.playInvalid();
        return;
      }

      const spawned = spawnTile(next);
      const nextScore = score + gained;
      setHistory((prev) => [...prev.slice(-4), { grid, score }]);
      setGrid(spawned);
      setScore(nextScore);

      if (nextScore > best) {
        setBest(nextScore);
        savePrisma2048Best(nextScore);
        onScoreChanged?.(nextScore);
      }

      const has2048 = spawned.some((row) => row.some((v) => v >= 2048));
      if (has2048 && !reached2048) {
        setReached2048(true);
        audioEngine.playStageVictory();
      } else if (merges > 0) {
        audioEngine.playClear(merges, Math.min(8, Math.floor(Math.log2(Math.max(4, gained)))), []);
      } else {
        audioEngine.playPlace(2);
      }

      if (!canMoveAny(spawned)) {
        setGameOver(true);
        audioEngine.playGameOver();
      }
    },
    [gameOver, smashMode, grid, score, best, reached2048, onScoreChanged]
  );

  const handleUndo = () => {
    if (undosLeft <= 0 || history.length === 0) {
      audioEngine.playInvalid();
      return;
    }
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGrid(prev.grid);
    setScore(prev.score);
    setUndosLeft((u) => u - 1);
    setGameOver(false);
    audioEngine.playRotate();
  };

  const handleTileClick = (r: number, c: number) => {
    if (!smashMode || grid[r][c] === 0) return;
    const next = cloneGrid(grid);
    next[r][c] = 0;
    setGrid(next);
    setSmashLeft((s) => s - 1);
    setSmashMode(false);
    setGameOver(false);
    audioEngine.playHammer();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showHelp) {
        setShowHelp(false);
        return;
      }
      if (showHelp) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        performMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        performMove('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        performMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        performMove('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove, showHelp]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      performMove(dx > 0 ? 'right' : 'left');
    } else {
      performMove(dy > 0 ? 'down' : 'up');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0C14] text-[#F1F5F9] select-none">
      {/* Studio Top Bar */}
      <header className="border-b border-white/[0.07] bg-[#0F121E]">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <LexigardWordmark iconSize={24} textSizeClass="text-base" />
            </button>
            <span className="hidden sm:inline text-xs text-slate-500">·</span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-300">
              Prizma 2048
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                setShowHelp(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#818CF8]/60 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#A5B4FC]" />
              Nasıl Oynanır?
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={resetGame}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161B2E] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#EC4899]/60 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Yeniden
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col items-center justify-center px-4 py-8">
        <div className="grid w-full grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,420px)_280px] md:justify-center">
          {/* Board Column */}
          <div className="flex flex-col items-center">
            <div className="mb-4 flex w-full items-end justify-between">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-white">Prizma 2048</h1>
                <p className="text-xs text-slate-400">
                  Ok tuşları, WASD veya kaydırma ile taşları birleştir
                </p>
              </div>
              <div className="flex items-center gap-5 text-right">
                <div>
                  <div className="text-[11px] text-slate-400">Skor</div>
                  <div className="font-mono-num text-xl font-bold text-[#F472B6]">
                    {score.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Rekor</div>
                  <div className="font-mono-num text-xl font-bold text-white">
                    {best.toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>
            </div>

            {smashMode ? (
              <div className="mb-3 flex w-full items-center justify-between rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-200">
                <span>Kırıcı Aktif: Silmek istediğin kareye tıkla</span>
                <button
                  type="button"
                  onClick={() => setSmashMode(false)}
                  className="underline cursor-pointer"
                >
                  İptal
                </button>
              </div>
            ) : null}

            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative aspect-square w-full rounded-2xl border border-white/12 bg-[#131726] p-3 shadow-2xl touch-none"
            >
              <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-2.5">
                {grid.map((row, r) =>
                  row.map((val, c) => {
                    const style =
                      TILE_STYLES[val] ??
                      (val > 2048
                        ? 'bg-gradient-to-br from-[#F59E0B] via-[#EC4899] to-[#6D4AFF] text-white border-white/80'
                        : 'bg-[#0C0F1A] border-white/[0.04]');
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleTileClick(r, c)}
                        className={[
                          'flex items-center justify-center rounded-xl border font-mono-num font-extrabold transition-all duration-150',
                          val > 0 ? 'tile-bevel animate-tile-pop' : 'tile-well',
                          style,
                          val >= 1024 ? 'text-xl sm:text-2xl' : val >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl',
                          smashMode && val > 0 ? 'cursor-crosshair ring-2 ring-rose-400' : 'cursor-default',
                        ].join(' ')}
                      >
                        {val > 0 ? val : ''}
                      </button>
                    );
                  })
                )}
              </div>

              {gameOver ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[#090B13]/85 p-6 text-center backdrop-blur-sm">
                  <div className="font-display text-3xl font-extrabold text-white">Hamle Kalmadı</div>
                  <p className="mt-1 text-sm text-slate-300">
                    Toplam Skor: <strong className="font-mono-num text-[#F472B6]">{score.toLocaleString('tr-TR')}</strong>
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    {undosLeft > 0 && history.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-white/35 cursor-pointer"
                      >
                        Geri Al ({undosLeft})
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={resetGame}
                      className="rounded-lg bg-gradient-to-r from-[#6D4AFF] via-[#EC4899] to-[#F59E0B] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Tekrar Oyna
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Controls & Powers Column */}
          <aside className="flex flex-col gap-4">
            <div className="rounded-xl border border-white/10 bg-[#121624] p-4">
              <h2 className="font-display text-sm font-bold text-white">Taktik Güçler</h2>
              <div className="mt-3 space-y-2.5">
                <button
                  type="button"
                  disabled={undosLeft <= 0 || history.length === 0}
                  onClick={handleUndo}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#181D30] px-3.5 py-3 text-left text-xs hover:border-[#818CF8]/50 disabled:opacity-40 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 font-semibold text-white">
                    <Undo2 className="h-4 w-4 text-[#818CF8]" />
                    Son Hamleyi Geri Al
                  </span>
                  <span className="font-mono-num font-bold text-white">{undosLeft}</span>
                </button>

                <button
                  type="button"
                  disabled={smashLeft <= 0}
                  onClick={() => {
                    audioEngine.playPick();
                    setSmashMode((m) => !m);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs disabled:opacity-40 cursor-pointer ${
                    smashMode
                      ? 'border-rose-400 bg-rose-950/40'
                      : 'border-white/10 bg-[#181D30] hover:border-rose-400/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 font-semibold text-white">
                    <Hammer className="h-4 w-4 text-rose-400" />
                    Taş Kırıcı
                  </span>
                  <span className="font-mono-num font-bold text-white">{smashLeft}</span>
                </button>
              </div>
            </div>

            {/* Directional Pad for mouse/touch convenience */}
            <div className="rounded-xl border border-white/10 bg-[#121624] p-4">
              <div className="text-xs font-semibold text-slate-300">Yön Kontrolleri</div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div />
                <button
                  type="button"
                  aria-label="Yukarı"
                  onClick={() => performMove('up')}
                  className="flex h-11 items-center justify-center rounded-lg border border-white/10 bg-[#181D30] text-white hover:border-[#EC4899]/60 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <div />
                <button
                  type="button"
                  aria-label="Sol"
                  onClick={() => performMove('left')}
                  className="flex h-11 items-center justify-center rounded-lg border border-white/10 bg-[#181D30] text-white hover:border-[#EC4899]/60 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Aşağı"
                  onClick={() => performMove('down')}
                  className="flex h-11 items-center justify-center rounded-lg border border-white/10 bg-[#181D30] text-white hover:border-[#EC4899]/60 cursor-pointer"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Sağ"
                  onClick={() => performMove('right')}
                  className="flex h-11 items-center justify-center rounded-lg border border-white/10 bg-[#181D30] text-white hover:border-[#EC4899]/60 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Inline How to Play Summary Card */}
            <div className="rounded-xl border border-white/10 bg-[#121624] p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-white">Nasıl Oynanır?</h2>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setShowHelp(true);
                  }}
                  className="text-[11px] font-semibold text-[#A5B4FC] hover:text-white cursor-pointer"
                >
                  Detaylı Rehber
                </button>
              </div>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                <li>
                  <strong className="text-white">Birleştir:</strong> Ok tuşları, WASD veya kaydırma
                  ile aynı sayılı iki taşı çarpıştırarak değerini ikiye katla (2+2→4).
                </li>
                <li>
                  <strong className="text-white">Hedef:</strong> Tahta dolmadan{' '}
                  <span className="font-mono-num font-bold text-[#F59E0B]">2048</span> taşına ulaş ve
                  rekorunu büyüt.
                </li>
                <li>
                  <strong className="text-white">Güçler:</strong> Hatalı hamlede{' '}
                  <span className="text-[#A5B4FC]">Geri Al</span>, tıkanan karede{' '}
                  <span className="text-rose-300">Taş Kırıcı</span> kullan.
                </li>
              </ul>
            </div>

            {reached2048 ? (
              <div className="rounded-xl border border-[#F59E0B]/45 bg-[#241B12] p-4 text-xs text-amber-200">
                2048 taşına ulaştın! Rekorunu büyütmek için oynamaya devam edebilirsin.
              </div>
            ) : null}
          </aside>
        </div>
      </main>

      {/* Detailed How to Play Modal */}
      {showHelp ? (
        <div
          onClick={() => setShowHelp(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-2xl border border-white/15 bg-[#121624] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-[#F472B6]">Prizma 2048 Rehberi</div>
                <h2 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                  Nasıl Oynanır?
                </h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowHelp(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:border-white/25 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-300">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#A5B4FC]">
                  1. Temel Kural ve Amaç
                </h3>
                <p className="mt-1">
                  Her hamlede tahtadaki tüm taşlar seçtiğin yöne doğru kayar. Aynı sayıya sahip iki
                  taş yan yana çarpıştığında birleşerek tek bir taş olur ve değeri iki katına çıkar
                  (<span className="font-mono-num text-white">2 → 4 → 8 → ... → 2048</span>). Her
                  hamleden sonra boş bir karede yeni bir taş belirir.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F472B6]">
                  2. Kontroller
                </h3>
                <p className="mt-1">
                  Klavyede <strong className="text-white">Ok Tuşları</strong> veya{' '}
                  <strong className="text-white">W / A / S / D</strong> tuşlarını kullanabilirsin.
                  Dokunmatik ekranlarda tahtayı parmağınla kaydırabilir veya sağ paneldeki yön
                  butonlarına tıklayabilirsin.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
                  3. Taktik Güçler
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-xs text-slate-300">
                  <li>
                    <strong className="text-white">Son Hamleyi Geri Al (3 Hak):</strong> Yanlış
                    yöne kaydırdığında bir önceki hamleye geri dönersin.
                  </li>
                  <li>
                    <strong className="text-white">Taş Kırıcı (1 Hak):</strong> Gücü aktif edip
                    tahtadaki herhangi bir taşa tıklayarak o kareyi anında temizlersin.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#818CF8]/30 bg-[#181E34] p-3 text-xs text-slate-200">
                <strong className="text-[#A5B4FC]">Strateji İpucu:</strong> En yüksek sayılı taşını
                daima tahtanın bir köşesinde tutmaya çalış ve diğer taşları ona doğru azalan
                sırayla diz.
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setShowHelp(false);
                }}
                className="rounded-lg bg-gradient-to-r from-[#6D4AFF] via-[#EC4899] to-[#F59E0B] px-5 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
              >
                Anladım, Oynamaya Başla
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
