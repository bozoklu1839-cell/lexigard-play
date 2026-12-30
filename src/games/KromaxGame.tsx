import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Coins,
  Flame,
  Hammer,
  Home,
  Lock,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LexigardShield } from '../components/LexigardLogo';
import { EndRunModal, HowToPlayModal } from '../components/Modals';
import { ParticleCanvas, ParticleCanvasHandle } from '../components/ParticleCanvas';
import { ShopOverlay } from '../components/ShopOverlay';
import { PieceMiniView, TileVisual } from '../components/TileVisual';
import { TitleScreen } from '../components/TitleScreen';
import { audioEngine } from '../game/audio';
import {
  BOARD_SIZE,
  MAX_RELICS,
  RELIC_MAP,
  TILE_COLORS,
  TILE_PALETTE,
  getStageConfig,
} from '../game/constants';
import {
  applyBossFrostPulse,
  canPlacePieceAnywhere,
  cloneBoard,
  createEmptyBoard,
  createSeededRng,
  generateBoardForStage,
  generateDailyStarterBoard,
  generatePieceTray,
  getPlacementPreview,
  getTodayKey,
  hasAnyValidMove,
  resolvePlacement,
  rollShopRelics,
  rotateMatrixCW,
} from '../game/engine';
import {
  BoardGrid,
  GameMode,
  GameScreen,
  MoveBreakdown,
  Piece,
  PlacementPreview,
  RelicId,
  RunStats,
  SavedProgress,
  TileColor,
  ToolsInventory,
  ToolType,
} from '../game/types';

export interface KromaxGameProps {
  user: User | null;
  progress: SavedProgress;
  onPersistUpdate: (updater: (prev: SavedProgress) => SavedProgress) => void;
  onToggleMute: () => void;
  initialMode?: GameMode;
  onBackToStudio: () => void;
  onOpenLeaderboard: (mode?: GameMode) => void;
  onOpenTrends: () => void;
}

type SelectionSource = { type: 'tray'; index: number } | { type: 'hold' };

interface DragState {
  source: SelectionSource;
  piece: Piece;
  pointerX: number;
  pointerY: number;
  startX: number;
  startY: number;
  isTouch: boolean;
  moved: boolean;
}

const ENDLESS_MILESTONES = [1200, 3200, 6500, 11500, 18500];
const DAILY_TOTAL_MOVES = 20;

function createInitialStats(): RunStats {
  return {
    totalScore: 0,
    bestSingleMove: 0,
    maxCombo: 0,
    totalLinesCleared: 0,
    totalSpecialsTriggered: 0,
    stagesCleared: 0,
    movesPlayed: 0,
    historySymbols: [],
  };
}

export function KromaxGame({
  user,
  progress,
  onPersistUpdate: persistUpdate,
  onToggleMute: toggleMute,
  initialMode,
  onBackToStudio,
  onOpenLeaderboard,
  onOpenTrends,
}: KromaxGameProps) {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>(initialMode ?? 'campaign');
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const autoLaunchedRef = useRef(false);

  // Run state
  const [stage, setStage] = useState(1);
  const [board, setBoard] = useState<BoardGrid>(() => createEmptyBoard());
  const [tray, setTray] = useState<(Piece | null)[]>([null, null, null]);
  const [holdPiece, setHoldPiece] = useState<Piece | null>(null);
  const [holdUsedThisMove, setHoldUsedThisMove] = useState(false);

  const [stageScore, setStageScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(12);
  const [stageMovesPlayed, setStageMovesPlayed] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gold, setGold] = useState(4);
  const [relics, setRelics] = useState<RelicId[]>([]);
  const [tools, setTools] = useState<ToolsInventory>({
    hammer: 1,
    reroll: 1,
    prism_paint: 1,
    rotateCharges: 5,
  });

  const [stats, setStats] = useState<RunStats>(createInitialStats);
  const [lastBreakdown, setLastBreakdown] = useState<MoveBreakdown | null>(null);
  const [triggeredRelicIds, setTriggeredRelicIds] = useState<RelicId[]>([]);
  const [boardShake, setBoardShake] = useState<'none' | 'sm' | 'lg'>('none');
  const [scoreBump, setScoreBump] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [endReason, setEndReason] = useState('');

  // Shop & Endless draft state
  const [shopRelics, setShopRelics] = useState<RelicId[]>([]);
  const [shopRerollCost, setShopRerollCost] = useState(2);
  const [lastStageReward, setLastStageReward] = useState({ stageGold: 0, movesGold: 0 });
  const [endlessMilestoneIdx, setEndlessMilestoneIdx] = useState(0);
  const [endlessDraftChoices, setEndlessDraftChoices] = useState<RelicId[] | null>(null);

  // Interaction state
  const [selected, setSelected] = useState<SelectionSource | null>(null);
  const [activeToolMode, setActiveToolMode] = useState<'none' | 'hammer'>('none');
  const [hoverAnchor, setHoverAnchor] = useState<{ r: number; c: number } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const rngRef = useRef<() => number>(Math.random);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const stageClearTimerRef = useRef<number | null>(null);

  const stageCfg = useMemo(() => getStageConfig(stage), [stage]);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), 2600);
  }, []);

  // Helper to get active piece (either dragged or clicked-selected)
  const activePiece: Piece | null = useMemo(() => {
    if (dragState) return dragState.piece;
    if (!selected) return null;
    if (selected.type === 'hold') return holdPiece;
    return tray[selected.index] ?? null;
  }, [dragState, selected, holdPiece, tray]);

  const preview: PlacementPreview | null = useMemo(() => {
    if (!activePiece || !hoverAnchor || activeToolMode === 'hammer') return null;
    return getPlacementPreview(board, activePiece, hoverAnchor.r, hoverAnchor.c);
  }, [activePiece, hoverAnchor, board, activeToolMode]);

  const finishRun = useCallback(
    (finalStats: RunStats, isVictory: boolean, reason: string, finalMode: GameMode, finalStage: number) => {
      setEndReason(reason);
      setScreen(isVictory ? 'VICTORY' : 'GAME_OVER');
      if (isVictory) audioEngine.playStageVictory();
      else audioEngine.playGameOver();

      persistUpdate((prev) => {
        const next: SavedProgress = {
          ...prev,
          totalRuns: prev.totalRuns + 1,
          dailyCompletedDates: { ...prev.dailyCompletedDates },
        };
        if (finalMode === 'campaign') {
          next.bestCampaignScore = Math.max(prev.bestCampaignScore, finalStats.totalScore);
          next.bestCampaignStage = Math.max(prev.bestCampaignStage, finalStage);
        } else if (finalMode === 'endless') {
          next.bestEndlessScore = Math.max(prev.bestEndlessScore, finalStats.totalScore);
        } else if (finalMode === 'daily') {
          const key = getTodayKey();
          const prevRec = prev.dailyCompletedDates[key];
          if (!prevRec || finalStats.totalScore > prevRec.score) {
            next.dailyCompletedDates[key] = {
              score: finalStats.totalScore,
              maxCombo: finalStats.maxCombo,
              symbols: finalStats.historySymbols.slice(-20),
            };
          }
        }
        return next;
      });
    },
    [persistUpdate]
  );

  // Start a brand-new run
  const startNewRun = useCallback((targetMode: GameMode) => {
    if (stageClearTimerRef.current) window.clearTimeout(stageClearTimerRef.current);
    const todayKey = getTodayKey();
    const rng = targetMode === 'daily' ? createSeededRng(`KROMAX_DAILY_${todayKey}`) : Math.random;
    rngRef.current = rng;

    setMode(targetMode);
    setStage(1);
    setStageScore(0);
    setStageMovesPlayed(0);
    setCombo(0);
    setHoldPiece(null);
    setHoldUsedThisMove(false);
    setSelected(null);
    setDragState(null);
    setHoverAnchor(null);
    setActiveToolMode('none');
    setLastBreakdown(null);
    setTriggeredRelicIds([]);
    setEndlessMilestoneIdx(0);
    setEndlessDraftChoices(null);
    setStats(createInitialStats());
    setNoticeText(null);

    if (targetMode === 'campaign') {
      const cfg = getStageConfig(1);
      const initialBoard = generateBoardForStage(cfg.iceCount, cfg.starterSpecials, rng);
      setBoard(initialBoard);
      setTray(generatePieceTray(initialBoard, rng, cfg.bossModifier));
      setMovesLeft(cfg.moves);
      setGold(4);
      setRelics([]);
      setTools({ hammer: 1, reroll: 1, prism_paint: 1, rotateCharges: 5 });
    } else if (targetMode === 'daily') {
      const initialBoard = generateDailyStarterBoard(rng);
      const dailyStarterRelics = rollShopRelics([], rng, 2);
      setBoard(initialBoard);
      setTray(generatePieceTray(initialBoard, rng, 'NONE'));
      setMovesLeft(DAILY_TOTAL_MOVES);
      setGold(0);
      setRelics(dailyStarterRelics);
      setTools({ hammer: 1, reroll: 2, prism_paint: 1, rotateCharges: 8 });
    } else {
      const initialBoard = generateBoardForStage(0, ['bomb'], rng);
      setBoard(initialBoard);
      setTray(generatePieceTray(initialBoard, rng, 'NONE'));
      setMovesLeft(999);
      setGold(0);
      setRelics([]);
      setTools({ hammer: 1, reroll: 2, prism_paint: 1, rotateCharges: 6 });
    }

    audioEngine.playPick();
    setScreen('PLAYING');
  }, []);

  useEffect(() => {
    if (initialMode && !autoLaunchedRef.current) {
      autoLaunchedRef.current = true;
      startNewRun(initialMode);
    }
  }, [initialMode, startNewRun]);

  // Advance to next Campaign stage after Shop
  const startNextStage = useCallback(() => {
    const nextStageNum = stage + 1;
    const cfg = getStageConfig(nextStageNum);
    const rng = rngRef.current;
    const nextBoard = generateBoardForStage(cfg.iceCount, cfg.starterSpecials, rng);
    setStage(nextStageNum);
    setBoard(nextBoard);
    setTray(generatePieceTray(nextBoard, rng, cfg.bossModifier));
    setHoldPiece(null);
    setHoldUsedThisMove(false);
    setStageScore(0);
    setStageMovesPlayed(0);
    setMovesLeft(cfg.moves);
    setCombo(0);
    setSelected(null);
    setActiveToolMode('none');
    setLastBreakdown(null);
    setTools((prev) => ({ ...prev, rotateCharges: Math.max(prev.rotateCharges, 4) }));
    audioEngine.playPick();
    setScreen('PLAYING');
  }, [stage]);

  // Execute piece placement on (anchorR, anchorC)
  const executePlacement = useCallback(
    (source: SelectionSource, piece: Piece, anchorR: number, anchorC: number) => {
      const prevCheck = getPlacementPreview(board, piece, anchorR, anchorC);
      if (!prevCheck.valid) {
        audioEngine.playInvalid();
        return false;
      }

      const nextMovesLeft = mode === 'endless' ? movesLeft : movesLeft - 1;
      const bossMod = mode === 'campaign' ? stageCfg.bossModifier : 'NONE';

      const { nextBoard: resolvedBoard, breakdown, nextCombo } = resolvePlacement({
        board,
        piece,
        anchorR,
        anchorC,
        relics,
        prevCombo: combo,
        remainingMovesAfter: nextMovesLeft,
        bossModifier: bossMod,
        rng: rngRef.current,
      });

      let finalBoard = resolvedBoard;
      const nextStageMoves = stageMovesPlayed + 1;

      // Boss Frost Pulse every 3 moves
      if (mode === 'campaign' && bossMod === 'FROST_PULSE' && nextStageMoves % 3 === 0) {
        const pulse = applyBossFrostPulse(finalBoard, rngRef.current);
        finalBoard = pulse.board;
        if (pulse.target) {
          showNotice('Buzul Nabzı: 1 taş dondu!');
        }
      }

      // Remove placed piece from tray or hold
      let nextTray = [...tray];
      let nextHold = holdPiece;
      if (source.type === 'tray') {
        nextTray[source.index] = null;
      } else {
        nextHold = null;
      }

      // Refill tray when all 3 slots empty
      if (nextTray.every((p) => p === null)) {
        nextTray = generatePieceTray(finalBoard, rngRef.current, bossMod);
      }

      // Earn +1 rotation charge when breaking 2+ lines
      let nextTools = { ...tools };
      if (breakdown.linesCleared >= 2) {
        nextTools = { ...nextTools, rotateCharges: nextTools.rotateCharges + 1 };
      }

      const nextStageScore = stageScore + breakdown.totalPoints;
      const nextStats: RunStats = {
        totalScore: stats.totalScore + breakdown.totalPoints,
        bestSingleMove: Math.max(stats.bestSingleMove, breakdown.totalPoints),
        maxCombo: Math.max(stats.maxCombo, breakdown.comboStreak),
        totalLinesCleared: stats.totalLinesCleared + breakdown.linesCleared,
        totalSpecialsTriggered:
          stats.totalSpecialsTriggered + breakdown.specialTriggered.length,
        stagesCleared: stats.stagesCleared,
        movesPlayed: stats.movesPlayed + 1,
        historySymbols: [...stats.historySymbols, breakdown.historySymbol],
      };

      // Audio + Particles + Shake
      audioEngine.playPlace(breakdown.placedCells);
      const hadIceHit = breakdown.clearedVisuals.some((v) => v.wasIceCrack);
      if (breakdown.linesCleared > 0 || breakdown.specialTriggered.length > 0) {
        audioEngine.playClear(
          breakdown.linesCleared,
          breakdown.comboStreak,
          breakdown.specialTriggered,
          hadIceHit
        );
        particleRef.current?.emitBurst(
          breakdown.clearedVisuals,
          breakdown.callout,
          `+${breakdown.totalPoints.toLocaleString('tr-TR')}`,
          breakdown.rowsCleared,
          breakdown.colsCleared
        );
        setBoardShake(
          breakdown.linesCleared >= 2 || breakdown.specialTriggered.length > 0 ? 'lg' : 'sm'
        );
        window.setTimeout(() => setBoardShake('none'), 340);
      } else if (breakdown.colorSurgeSpawned) {
        audioEngine.playForgeSpecial();
        particleRef.current?.emitCellPulse(
          breakdown.colorSurgeSpawned.r,
          breakdown.colorSurgeSpawned.c,
          '#F4CB78',
          breakdown.callout
        );
      } else if (hadIceHit) {
        audioEngine.playIceCrack();
      }

      if (breakdown.relicTriggers.length > 0) {
        breakdown.relicTriggers.forEach((_, idx) => audioEngine.playRelicTrigger(idx));
        setTriggeredRelicIds(breakdown.relicTriggers.map((t) => t.relicId));
        window.setTimeout(() => setTriggeredRelicIds([]), 750);
      }

      setScoreBump(true);
      window.setTimeout(() => setScoreBump(false), 280);

      // Commit state
      setBoard(finalBoard);
      setTray(nextTray);
      setHoldPiece(nextHold);
      setHoldUsedThisMove(false);
      setSelected(null);
      setHoverAnchor(null);
      setStageScore(nextStageScore);
      setMovesLeft(nextMovesLeft);
      setStageMovesPlayed(nextStageMoves);
      setCombo(nextCombo);
      setGold((g) => g + breakdown.goldEarned);
      setTools(nextTools);
      setStats(nextStats);
      setLastBreakdown(breakdown);

      // Check Stage Victory (Campaign)
      if (mode === 'campaign' && nextStageScore >= stageCfg.targetScore) {
        const movesBonus = Math.min(8, nextMovesLeft);
        const totalGoldGain = stageCfg.rewardGold + movesBonus;
        const updatedStats = { ...nextStats, stagesCleared: stage };
        setStats(updatedStats);
        setLastStageReward({ stageGold: stageCfg.rewardGold, movesGold: movesBonus });
        setGold((g) => g + totalGoldGain);
        setShopRelics(rollShopRelics(relics, rngRef.current, 3));
        setShopRerollCost(2);

        audioEngine.playStageVictory();
        stageClearTimerRef.current = window.setTimeout(() => {
          setScreen('SHOP');
        }, 620);
        return true;
      }

      // Check Daily Challenge completion (20 moves done)
      if (mode === 'daily' && nextMovesLeft <= 0) {
        stageClearTimerRef.current = window.setTimeout(() => {
          finishRun(
            nextStats,
            true,
            '20 hamlelik Günlük Meydan Okuma tamamlandı!',
            'daily',
            stage
          );
        }, 550);
        return true;
      }

      // Check Campaign Out of Moves
      if (mode === 'campaign' && nextMovesLeft <= 0) {
        stageClearTimerRef.current = window.setTimeout(() => {
          finishRun(
            nextStats,
            false,
            `Aşama ${stage} hedefi (${stageCfg.targetScore.toLocaleString('tr-TR')}) için hamle kalmadı.`,
            'campaign',
            stage
          );
        }, 550);
        return true;
      }

      // Check Endless Relic Draft Milestone
      if (
        mode === 'endless' &&
        endlessMilestoneIdx < ENDLESS_MILESTONES.length &&
        relics.length < MAX_RELICS &&
        nextStats.totalScore >= ENDLESS_MILESTONES[endlessMilestoneIdx]
      ) {
        const choices = rollShopRelics(relics, rngRef.current, 3);
        if (choices.length > 0) {
          setEndlessDraftChoices(choices);
          setEndlessMilestoneIdx((idx) => idx + 1);
          audioEngine.playStageVictory();
        }
      }

      // Check Deadlock (no valid move anywhere)
      const movable = hasAnyValidMove(
        finalBoard,
        nextTray,
        nextHold,
        nextTools.rotateCharges
      );
      if (!movable) {
        const canRescue = nextTools.hammer > 0 || nextTools.reroll > 0;
        if (canRescue) {
          showNotice('Yer kalmadı! Çekiç veya El Yenile kullanarak kurtulabilirsin.');
        } else {
          stageClearTimerRef.current = window.setTimeout(() => {
            finishRun(
              nextStats,
              mode === 'daily',
              'Tahtada mevcut bloklar için geçerli bir boşluk kalmadı.',
              mode,
              stage
            );
          }, 600);
        }
      }

      return true;
    },
    [
      board,
      mode,
      movesLeft,
      stageCfg,
      relics,
      combo,
      stageMovesPlayed,
      tray,
      holdPiece,
      tools,
      stageScore,
      stats,
      stage,
      endlessMilestoneIdx,
      finishRun,
      showNotice,
    ]
  );

  // Compute grid anchor from pointer clientX/clientY
  const getAnchorFromPointer = useCallback(
    (clientX: number, clientY: number, piece: Piece, isTouch: boolean) => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const liftedY = isTouch ? clientY - 64 : clientY;

      // Allow slight margin around board edge for easy snapping
      if (
        clientX < rect.left - 24 ||
        clientX > rect.right + 24 ||
        liftedY < rect.top - 24 ||
        liftedY > rect.bottom + 24
      ) {
        return null;
      }

      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;
      const rows = piece.matrix.length;
      const cols = piece.matrix[0].length;

      const relX = (clientX - rect.left) / cellW;
      const relY = (liftedY - rect.top) / cellH;

      const anchorC = Math.round(relX - cols / 2);
      const anchorR = Math.round(relY - rows / 2);

      return { r: anchorR, c: anchorC };
    },
    []
  );

  // Global pointer drag listeners
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.hypot(dx, dy) > 8;

      setDragState((prev) =>
        prev ? { ...prev, pointerX: e.clientX, pointerY: e.clientY, moved } : null
      );

      if (moved) {
        const anchor = getAnchorFromPointer(
          e.clientX,
          e.clientY,
          dragState.piece,
          dragState.isTouch
        );
        setHoverAnchor((prev) => {
          if (anchor && (!prev || prev.r !== anchor.r || prev.c !== anchor.c)) {
            audioEngine.playHoverTick();
          }
          return anchor;
        });
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (dragState.moved) {
        const anchor = getAnchorFromPointer(
          e.clientX,
          e.clientY,
          dragState.piece,
          dragState.isTouch
        );
        if (anchor) {
          executePlacement(dragState.source, dragState.piece, anchor.r, anchor.c);
        } else {
          setHoverAnchor(null);
        }
      } else {
        // Quick tap/click selects the piece for click-to-place or rotate
        setSelected(dragState.source);
        audioEngine.playPick();
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState, executePlacement, getAnchorFromPointer]);

  // Rotate currently selected piece (or first available tray piece)
  const handleRotate = useCallback(() => {
    if (tools.rotateCharges <= 0) {
      audioEngine.playInvalid();
      showNotice('Döndürme şarjın kalmadı! 2+ hat kırarak şarj kazanabilirsin.');
      return;
    }

    let target: SelectionSource | null = selected;
    if (!target) {
      const firstIdx = tray.findIndex((p) => p !== null);
      if (firstIdx >= 0) target = { type: 'tray', index: firstIdx };
      else if (holdPiece) target = { type: 'hold' };
    }
    if (!target) return;

    const piece = target.type === 'hold' ? holdPiece : tray[target.index];
    if (!piece) return;

    if (piece.lockedRotation) {
      audioEngine.playInvalid();
      showNotice('Boss Sabit Çark: 1. yuvadaki parça döndürülemez!');
      return;
    }

    const rotatedPiece: Piece = {
      ...piece,
      matrix: rotateMatrixCW(piece.matrix),
      rotated: true,
    };

    if (target.type === 'hold') {
      setHoldPiece(rotatedPiece);
    } else {
      setTray((prev) => prev.map((p, idx) => (idx === target!.index ? rotatedPiece : p)));
    }
    setSelected(target);
    setTools((prev) => ({ ...prev, rotateCharges: prev.rotateCharges - 1 }));
    audioEngine.playRotate();
  }, [tools.rotateCharges, selected, tray, holdPiece, showNotice]);

  // Hold / Swap selected tray piece
  const handleHoldSwap = useCallback(() => {
    if (holdUsedThisMove) {
      audioEngine.playInvalid();
      showNotice('Depo her hamlede bir kez kullanılabilir.');
      return;
    }

    let idx = selected?.type === 'tray' ? selected.index : tray.findIndex((p) => p !== null);
    if (idx < 0 || !tray[idx]) return;

    const picked = tray[idx]!;
    const prevHold = holdPiece;

    const nextTray = [...tray];
    nextTray[idx] = prevHold;

    // If tray became completely empty after storing the last piece, refill it
    const finalTray = nextTray.every((p) => p === null)
      ? generatePieceTray(board, rngRef.current, mode === 'campaign' ? stageCfg.bossModifier : 'NONE')
      : nextTray;

    setTray(finalTray);
    setHoldPiece({ ...picked, lockedRotation: false });
    setHoldUsedThisMove(true);
    setSelected(null);
    audioEngine.playHold();
  }, [holdUsedThisMove, selected, tray, holdPiece, board, mode, stageCfg.bossModifier, showNotice]);

  // Tool: Hammer
  const handleToggleHammer = useCallback(() => {
    if (tools.hammer <= 0) {
      audioEngine.playInvalid();
      showNotice('Çekiç hakkın kalmadı.');
      return;
    }
    setSelected(null);
    setActiveToolMode((m) => (m === 'hammer' ? 'none' : 'hammer'));
    audioEngine.playPick();
  }, [tools.hammer, showNotice]);

  const handleBoardCellClick = useCallback(
    (r: number, c: number) => {
      if (activeToolMode === 'hammer') {
        const cell = board[r][c];
        if (!cell) {
          audioEngine.playInvalid();
          return;
        }
        const next = cloneBoard(board);
        next[r][c] = null;
        setBoard(next);
        setTools((prev) => ({ ...prev, hammer: prev.hammer - 1 }));
        setActiveToolMode('none');
        audioEngine.playHammer();
        particleRef.current?.emitBurst([{ r, c, color: cell.color }], 'ÇEKİÇ!');
        showNotice('Taş parçalandı!');
        return;
      }

      if (selected && activePiece) {
        const anchorR = r - Math.floor(activePiece.matrix.length / 2);
        const anchorC = c - Math.floor(activePiece.matrix[0].length / 2);
        executePlacement(selected, activePiece, anchorR, anchorC);
      }
    },
    [activeToolMode, board, selected, activePiece, executePlacement, showNotice]
  );

  // Tool: Reroll Tray
  const handleRerollTray = useCallback(() => {
    if (tools.reroll <= 0) {
      audioEngine.playInvalid();
      showNotice('El Yenile hakkın kalmadı.');
      return;
    }
    const bossMod = mode === 'campaign' ? stageCfg.bossModifier : 'NONE';
    setTray(generatePieceTray(board, rngRef.current, bossMod));
    setTools((prev) => ({ ...prev, reroll: prev.reroll - 1 }));
    setSelected(null);
    setActiveToolMode('none');
    audioEngine.playRotate();
    showNotice('Yeni 3 parça çekildi!');
  }, [tools.reroll, mode, stageCfg.bossModifier, board, showNotice]);

  // Tool: Prism Paint (unify tray piece colors to the board's dominant color for huge Color Fusion / Monochrome synergy!)
  const handlePrismPaint = useCallback(() => {
    if (tools.prism_paint <= 0) {
      audioEngine.playInvalid();
      showNotice('Renk Klonu hakkın kalmadı.');
      return;
    }

    const counts: Record<TileColor, number> = {
      ruby: 0,
      sapphire: 0,
      emerald: 0,
      amber: 0,
      amethyst: 0,
    };
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = board[r][c];
        if (cell) counts[cell.color] += 1;
      }
    }

    let dominant: TileColor = 'ruby';
    let maxVal = -1;
    for (const col of TILE_COLORS) {
      if (counts[col] > maxVal) {
        maxVal = counts[col];
        dominant = col;
      }
    }

    setTray((prev) => prev.map((p) => (p ? { ...p, color: dominant } : null)));
    setTools((prev) => ({ ...prev, prism_paint: prev.prism_paint - 1 }));
    audioEngine.playForgeSpecial();
    showNotice(`Tüm eldeki parçalar ${TILE_PALETTE[dominant].label} rengine dönüştü!`);
  }, [tools.prism_paint, board, showNotice]);

  // Keyboard shortcuts during active play
  useEffect(() => {
    if (screen !== 'PLAYING' || showHowToPlay || endlessDraftChoices) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' && tray[0]) {
        setSelected({ type: 'tray', index: 0 });
        setActiveToolMode('none');
        audioEngine.playPick();
      } else if (e.key === '2' && tray[1]) {
        setSelected({ type: 'tray', index: 1 });
        setActiveToolMode('none');
        audioEngine.playPick();
      } else if (e.key === '3' && tray[2]) {
        setSelected({ type: 'tray', index: 2 });
        setActiveToolMode('none');
        audioEngine.playPick();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRotate();
      } else if (e.key === 'h' || e.key === 'H') {
        handleHoldSwap();
      } else if (e.key === 'Escape') {
        setSelected(null);
        setActiveToolMode('none');
        setHoverAnchor(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showHowToPlay, endlessDraftChoices, tray, handleRotate, handleHoldSwap]);

  // Shop Handlers
  const handleBuyRelic = (id: RelicId) => {
    const def = RELIC_MAP[id];
    if (!def || gold < def.cost || relics.length >= MAX_RELICS) return;
    setGold((g) => g - def.cost);
    setRelics((prev) => [...prev, id]);
    setShopRelics((prev) => prev.filter((r) => r !== id));
    audioEngine.playBuy();
  };

  const handleSellRelic = (id: RelicId) => {
    const def = RELIC_MAP[id];
    if (!def) return;
    const refund = Math.max(2, Math.floor(def.cost / 2));
    setRelics((prev) => prev.filter((r) => r !== id));
    setGold((g) => g + refund);
    audioEngine.playPick();
  };

  const handleBuyTool = (tool: ToolType | 'rotate') => {
    const cost = tool === 'hammer' || tool === 'prism_paint' ? 3 : 2;
    if (gold < cost) return;
    setGold((g) => g - cost);
    setTools((prev) => {
      if (tool === 'hammer') return { ...prev, hammer: prev.hammer + 1 };
      if (tool === 'reroll') return { ...prev, reroll: prev.reroll + 1 };
      if (tool === 'prism_paint') return { ...prev, prism_paint: prev.prism_paint + 1 };
      return { ...prev, rotateCharges: prev.rotateCharges + 3 };
    });
    audioEngine.playBuy();
  };

  const handleRerollShop = () => {
    if (gold < shopRerollCost) return;
    setGold((g) => g - shopRerollCost);
    setShopRelics(rollShopRelics(relics, rngRef.current, 3));
    setShopRerollCost((c) => c + 1);
    audioEngine.playRotate();
  };

  const handlePickEndlessRelic = (id: RelicId) => {
    setRelics((prev) => [...prev, id]);
    setEndlessDraftChoices(null);
    audioEngine.playBuy();
    showNotice(`${RELIC_MAP[id].name} aktif edildi!`);
  };

  // Start dragging a piece
  const startPiecePointerDown = (
    e: React.PointerEvent,
    source: SelectionSource,
    piece: Piece
  ) => {
    e.preventDefault();
    setActiveToolMode('none');
    setDragState({
      source,
      piece,
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      isTouch: e.pointerType === 'touch',
      moved: false,
    });
  };

  if (screen === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          progress={progress}
          muted={progress.muted}
          onToggleMute={toggleMute}
          onStartMode={startNewRun}
          onOpenLeaderboard={onOpenLeaderboard}
          onOpenTrends={onOpenTrends}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onBackToStudio={onBackToStudio}
        />
        {showHowToPlay ? <HowToPlayModal onClose={() => setShowHowToPlay(false)} /> : null}
      </>
    );
  }

  // Computed progress bar & deadlock status
  const progressPct =
    mode === 'campaign'
      ? Math.min(100, Math.round((stageScore / stageCfg.targetScore) * 100))
      : mode === 'daily'
      ? Math.round(((DAILY_TOTAL_MOVES - movesLeft) / DAILY_TOTAL_MOVES) * 100)
      : endlessMilestoneIdx < ENDLESS_MILESTONES.length
      ? Math.min(100, Math.round((stats.totalScore / ENDLESS_MILESTONES[endlessMilestoneIdx]) * 100))
      : 100;

  const isStuckWithRescue =
    screen === 'PLAYING' &&
    !hasAnyValidMove(board, tray, holdPiece, tools.rotateCharges) &&
    (tools.hammer > 0 || tools.reroll > 0);

  const previewCellMap = new Set(preview?.cells.map((p) => `${p.r},${p.c}`) ?? []);
  const previewClearRows = new Set(preview?.willClearRows ?? []);
  const previewClearCols = new Set(preview?.willClearCols ?? []);

  return (
    <div className="flex min-h-screen flex-col bg-[#0C1016] text-[#F1F5F9] select-none">
      {/* Compact Arena Top Bar */}
      <header className="border-b border-white/[0.07] bg-[#0F141D]">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141927] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#EC4899]/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <LexigardShield size={16} />
              <span className="hidden sm:inline">Lexigard Play</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('TITLE_MENU')}
              className="flex items-center gap-1.5 font-display text-lg font-extrabold tracking-tight text-white hover:text-[#D4AF6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="h-4 w-4 text-slate-400" />
              KROMAX
            </button>

            <div className="hidden md:flex items-center gap-2 truncate text-xs text-slate-400">
              <span>
                {mode === 'campaign'
                  ? `Sefer Modu · Aşama ${stage} (${stageCfg.title})`
                  : mode === 'daily'
                  ? `Günlük Meydan Okuma · ${getTodayKey()}`
                  : 'Sonsuz Arcade'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                onOpenLeaderboard(mode);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#D4AF6A]/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="h-3.5 w-3.5 text-[#D4AF6A]" />
              <span className="hidden sm:inline">Puanlar Tablosu</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrends}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <TrendingUp className="h-3.5 w-3.5 text-[#D4AF6A]" />
              Trendler
            </button>
            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              aria-label="Nasıl Oynanır"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={progress.muted ? 'Sesi aç' : 'Sesi kapat'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              {progress.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => startNewRun(mode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#17202D] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#D4AF6A]/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Yeniden
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Tactical Arena */}
      <main className="mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 items-start gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[290px_minmax(0,1fr)_280px]">
        {/* LEFT COLUMN: Score Objective, Balatro Formula & Relic Rack */}
        <aside className="order-2 flex flex-col gap-4 lg:order-1">
          {/* Objective & Score Panel */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-400">
                {mode === 'campaign'
                  ? `Aşama ${stage} Skoru`
                  : mode === 'daily'
                  ? 'Günlük Toplam Skor'
                  : 'Toplam Skor'}
              </span>
              {mode === 'campaign' ? (
                <span className="font-mono-num text-xs font-semibold text-[#F4CB78]">
                  Hedef {stageCfg.targetScore.toLocaleString('tr-TR')}
                </span>
              ) : null}
            </div>

            <div
              className={`mt-1 font-mono-num text-3xl font-bold tracking-tight text-white transition-transform ${
                scoreBump ? 'animate-score-bump text-[#F4CB78]' : ''
              }`}
            >
              {(mode === 'campaign' ? stageScore : stats.totalScore).toLocaleString('tr-TR')}
            </div>

            {/* Clean Progress Bar */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0C1016]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C68E2E] to-[#F4CB78] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
              {mode !== 'endless' ? (
                <div>
                  Kalan Hamle:{' '}
                  <strong
                    className={`font-mono-num text-sm ${
                      movesLeft <= 3 ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {movesLeft}
                  </strong>
                </div>
              ) : (
                <div className="text-slate-400">
                  {endlessMilestoneIdx < ENDLESS_MILESTONES.length
                    ? `Sonraki Tılsım: ${ENDLESS_MILESTONES[endlessMilestoneIdx].toLocaleString('tr-TR')}`
                    : 'Tüm Tılsım Eşikleri Açıldı'}
                </div>
              )}

              {mode === 'campaign' ? (
                <div className="flex items-center gap-1 font-mono-num font-bold text-[#F4CB78]">
                  <Coins className="h-3.5 w-3.5" />
                  {gold} Altın
                </div>
              ) : (
                <div className="font-mono-num text-slate-400">
                  Seri: <strong className="text-white">{combo}×</strong>
                </div>
              )}
            </div>
          </section>

          {/* Boss Modifier Warning */}
          {mode === 'campaign' && stageCfg.isBoss && stageCfg.bossDescription ? (
            <section className="rounded-xl border border-rose-500/35 bg-rose-950/25 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {stageCfg.bossName}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-100/85">
                {stageCfg.bossDescription}
              </p>
            </section>
          ) : null}

          {/* Live Balatro Formula Breakdown */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Son Hamle Formülü</span>
              <span className="font-mono-num text-slate-300">
                Kombo: <strong className="text-[#F4CB78]">{combo}×</strong>
              </span>
            </div>

            {lastBreakdown ? (
              <div className="mt-2.5">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0D121A] px-3 py-2.5 font-mono-num">
                  <span className="text-sm font-bold text-sky-300">
                    {lastBreakdown.basePoints}
                  </span>
                  <span className="text-xs text-slate-500">×</span>
                  <span className="text-sm font-bold text-rose-300">
                    {lastBreakdown.multiplier.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-500">=</span>
                  <span className="text-base font-extrabold text-[#F4CB78]">
                    +{lastBreakdown.totalPoints.toLocaleString('tr-TR')}
                  </span>
                </div>

                {lastBreakdown.relicTriggers.length > 0 ? (
                  <div className="mt-2.5 space-y-1">
                    {lastBreakdown.relicTriggers.map((tr) => (
                      <div
                        key={tr.relicId}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span className="truncate text-slate-300">{tr.relicName}</span>
                        <span className="font-mono-num font-semibold text-[#F4CB78] shrink-0">
                          {tr.effectText}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 text-[11px] text-slate-400">
                    {lastBreakdown.callout || `${lastBreakdown.placedCells} kare yerleştirildi`}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-400">
                İlk bloğunu 8×8 tahtaya sürükleyerek başla.
              </div>
            )}
          </section>

          {/* Active Relic Rack (up to 5 slots) */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                Aktif Tılsımlar ({relics.length}/{MAX_RELICS})
              </h2>
              <span className="text-[11px] text-slate-400">Sinerji</span>
            </div>

            {relics.length === 0 ? (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                {mode === 'campaign'
                  ? 'Aşama 1 hedefini geçtiğinde Sinerji Atölyesi açılır ve kural büken tılsımlar seçersin.'
                  : 'Skor eşiklerini geçtikçe kural büken tılsımlar kazanırsın.'}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {relics.map((id) => {
                  const def = RELIC_MAP[id];
                  const isFlashing = triggeredRelicIds.includes(id);
                  return (
                    <div
                      key={id}
                      className={`rounded-lg border px-3 py-2 transition-all ${
                        isFlashing
                          ? 'animate-relic-flash border-[#F4CB78] bg-[#252015]'
                          : 'border-white/[0.08] bg-[#18202D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-white">{def.name}</span>
                        <span className="text-[10px] font-medium text-[#D4AF6A] shrink-0">
                          {def.tag}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{def.summary}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </aside>

        {/* CENTER COLUMN: 8x8 Interactive Board + Piece Dock (Dominant Focal Anchor) */}
        <section className="order-1 flex flex-col items-center lg:order-2">
          {/* Contextual inline status toast / Rescue prompt */}
          <div className="mb-3 flex min-h-[28px] w-full max-w-[468px] items-center justify-between gap-2">
            {activeToolMode === 'hammer' ? (
              <div className="flex w-full items-center justify-between rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-200">
                <span>Çekiç Aktif: Kırmak istediğin taşa tıkla</span>
                <button
                  type="button"
                  onClick={() => setActiveToolMode('none')}
                  className="underline hover:text-white cursor-pointer"
                >
                  İptal
                </button>
              </div>
            ) : isStuckWithRescue ? (
              <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-1.5 text-xs font-semibold text-amber-200">
                <span>Yer kalmadı! Çekiç veya El Yenile kullan.</span>
                <button
                  type="button"
                  onClick={() =>
                    finishRun(stats, false, 'Hamle kalmadığı için koşu sonlandırıldı.', mode, stage)
                  }
                  className="underline hover:text-white whitespace-nowrap cursor-pointer"
                >
                  Turu Bitir
                </button>
              </div>
            ) : noticeText ? (
              <div className="w-full text-center text-xs font-semibold text-[#F4CB78]">
                {noticeText}
              </div>
            ) : (
              <div className="flex w-full items-center justify-between text-xs text-slate-400">
                <span>
                  {selected
                    ? 'Yerleştirmek için tahtaya tıkla veya R ile döndür'
                    : 'Parçayı sürükle-bırak veya tıklayarak seç'}
                </span>
                <span className="font-mono-num text-slate-400">
                  En İyi Hamle: {stats.bestSingleMove.toLocaleString('tr-TR')}
                </span>
              </div>
            )}
          </div>

          {/* 8x8 Basalt Board Container */}
          <div
            ref={boardRef}
            onPointerLeave={() => {
              if (!dragState) setHoverAnchor(null);
            }}
            className={[
              'board-frame relative aspect-square w-full max-w-[468px] rounded-2xl bg-[#161D28] p-2.5 sm:p-3',
              boardShake === 'sm' ? 'animate-shake-sm' : '',
              boardShake === 'lg' ? 'animate-shake-lg' : '',
              activeToolMode === 'hammer' ? 'ring-2 ring-rose-400/70' : '',
            ].join(' ')}
          >
            {/* High-DPI Canvas Particle Overlay */}
            <ParticleCanvas ref={particleRef} />

            {/* 8x8 Grid */}
            <div className="grid h-full w-full grid-cols-8 grid-rows-8 gap-1.5">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const key = `${r},${c}`;
                  const isPreviewCell = previewCellMap.has(key);
                  const willLineClear =
                    Boolean(preview?.valid) &&
                    (previewClearRows.has(r) || previewClearCols.has(c));

                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`Satır ${r + 1} Sütun ${c + 1}`}
                      onPointerEnter={() => {
                        if (!dragState && selected && activePiece && activeToolMode === 'none') {
                          setHoverAnchor({
                            r: r - Math.floor(activePiece.matrix.length / 2),
                            c: c - Math.floor(activePiece.matrix[0].length / 2),
                          });
                        }
                      }}
                      onClick={() => handleBoardCellClick(r, c)}
                      className={[
                        'tile-well relative h-full w-full rounded-[8px] bg-[#0E131B] p-[1px] transition-colors',
                        activeToolMode === 'hammer' && cell
                          ? 'cursor-crosshair ring-1 ring-rose-400/70 hover:bg-rose-900/40'
                          : 'cursor-pointer',
                        willLineClear && !cell && !isPreviewCell
                          ? 'bg-[#D4AF6A]/15'
                          : '',
                      ].join(' ')}
                    >
                      {cell ? (
                        <TileVisual
                          color={cell.color}
                          special={cell.special}
                          ice={cell.ice}
                          justPlaced={cell.justPlaced}
                          willClear={willLineClear}
                        />
                      ) : isPreviewCell && activePiece ? (
                        <TileVisual
                          color={activePiece.color}
                          ghost={Boolean(preview?.valid)}
                          invalidGhost={!preview?.valid}
                          willClear={willLineClear}
                        />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Piece Dock + Hold + Rotate */}
          <div className="mt-4 w-full max-w-[468px] rounded-2xl border border-white/10 bg-[#131A24] p-3">
            <div className="grid grid-cols-4 items-stretch gap-2.5">
              {/* 3 Active Tray Slots */}
              {tray.map((piece, idx) => {
                const isSelected = selected?.type === 'tray' && selected.index === idx;
                const isDraggingThis =
                  dragState?.moved &&
                  dragState.source.type === 'tray' &&
                  dragState.source.index === idx;
                const placeable = piece
                  ? canPlacePieceAnywhere(board, piece, tools.rotateCharges > 0)
                  : true;

                return (
                  <div
                    key={idx}
                    onPointerDown={(e) => {
                      if (piece) startPiecePointerDown(e, { type: 'tray', index: idx }, piece);
                    }}
                    className={[
                      'relative flex min-h-[104px] touch-none items-center justify-center rounded-xl border p-2 transition-all',
                      piece ? 'cursor-grab active:cursor-grabbing' : 'opacity-40',
                      isSelected
                        ? 'border-[#D4AF6A] bg-[#1E2736] ring-1 ring-[#D4AF6A]/40'
                        : 'border-white/[0.08] bg-[#0F141D] hover:border-white/20',
                    ].join(' ')}
                  >
                    <span className="pointer-events-none absolute top-1.5 left-2 font-mono-num text-[10px] text-slate-500">
                      {idx + 1}
                    </span>

                    {piece?.lockedRotation ? (
                      <span
                        title="Sabit Çark: Döndürülemez"
                        className="pointer-events-none absolute top-1.5 right-2 text-rose-400"
                      >
                        <Lock className="h-3 w-3" />
                      </span>
                    ) : null}

                    {piece && !isDraggingThis ? (
                      <PieceMiniView piece={piece} cellSize={17} dimmed={!placeable} />
                    ) : null}
                  </div>
                );
              })}

              {/* Hold / Depo Slot */}
              <div
                onPointerDown={(e) => {
                  if (holdPiece) startPiecePointerDown(e, { type: 'hold' }, holdPiece);
                }}
                onClick={() => {
                  if (!holdPiece) handleHoldSwap();
                }}
                className={[
                  'relative flex min-h-[104px] touch-none flex-col items-center justify-center rounded-xl border border-dashed p-2 transition-all cursor-pointer',
                  selected?.type === 'hold'
                    ? 'border-[#D4AF6A] bg-[#1E2736]'
                    : 'border-[#D4AF6A]/35 bg-[#121822] hover:border-[#D4AF6A]/65',
                ].join(' ')}
              >
                <span className="pointer-events-none absolute top-1.5 left-2 text-[10px] font-semibold text-[#D4AF6A]">
                  Depo
                </span>

                {holdPiece && !(dragState?.moved && dragState.source.type === 'hold') ? (
                  <PieceMiniView
                    piece={holdPiece}
                    cellSize={16}
                    dimmed={!canPlacePieceAnywhere(board, holdPiece, tools.rotateCharges > 0)}
                  />
                ) : (
                  <div className="flex flex-col items-center text-center text-[10px] text-slate-400">
                    <Archive className="mb-1 h-4 w-4 text-slate-500" />
                    <span>Sakla (H)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Dock Action Strip */}
            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
              <button
                type="button"
                onClick={handleRotate}
                disabled={tools.rotateCharges <= 0}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#18212E] px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#D4AF6A]/60 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5 text-[#D4AF6A]" />
                Döndür (R) · {tools.rotateCharges}
              </button>

              <button
                type="button"
                onClick={handleHoldSwap}
                disabled={holdUsedThisMove}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#18212E] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#D4AF6A]/60 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <Archive className="h-3.5 w-3.5 text-sky-300" />
                Depoya Aktar (H)
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Tactical Tools & Special Fusion Reference */}
        <aside className="order-3 flex flex-col gap-4">
          {/* Tactical Tools */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <h2 className="font-display text-sm font-bold text-white">Taktik Aletler</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">Hamle harcamadan tahtayı yönet</p>

            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                onClick={handleToggleHammer}
                disabled={tools.hammer <= 0}
                className={[
                  'flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors disabled:opacity-40 cursor-pointer',
                  activeToolMode === 'hammer'
                    ? 'border-rose-400 bg-rose-950/40'
                    : 'border-white/10 bg-[#18212E] hover:border-rose-400/50',
                ].join(' ')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Hammer className="h-4 w-4 text-rose-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">Çekiç</div>
                    <div className="truncate text-[11px] text-slate-400">
                      İstediğin 1 taşı anında kır
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-white shrink-0">
                  {tools.hammer}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRerollTray}
                disabled={tools.reroll <= 0}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#18212E] px-3.5 py-3 text-left transition-colors hover:border-sky-400/50 disabled:opacity-40 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <RefreshCw className="h-4 w-4 text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">El Yenile</div>
                    <div className="truncate text-[11px] text-slate-400">
                      3 parçayı anında değiştir
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-white shrink-0">
                  {tools.reroll}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePrismPaint}
                disabled={tools.prism_paint <= 0}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#18212E] px-3.5 py-3 text-left transition-colors hover:border-violet-400/50 disabled:opacity-40 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Palette className="h-4 w-4 text-violet-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">Renk Klonu</div>
                    <div className="truncate text-[11px] text-slate-400">
                      Eldeki tüm blokları baskın renk yap
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-white shrink-0">
                  {tools.prism_paint}
                </span>
              </button>
            </div>
          </section>

          {/* Special Core Fusion Guide */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <h2 className="font-display text-sm font-bold text-white">Renk Füzyonu Rehberi</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Aynı renkten 5+ taşı birleştir veya tek hamlede 2+ hat kır; özel çekirdek üret:
            </p>

            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/20 text-[#F4CB78] shrink-0">
                  <Flame className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="font-semibold text-white">Bomba (5+ Renk / 2 Hat)</div>
                  <div className="text-[11px] text-slate-400">
                    Kırıldığında 3×3 alanı ve buzları parçalar.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/20 text-sky-300 shrink-0">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="font-semibold text-white">Prizma Kristali (8+ Renk / 3 Hat)</div>
                  <div className="text-[11px] text-slate-400">
                    Tahtadaki en yoğun rengin tamamını zincirleme siler.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Compact Run History Strip */}
          <section className="rounded-xl border border-white/10 bg-[#131A24] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Koşu İstatistikleri</span>
              <span className="font-mono-num">{stats.movesPlayed} hamle</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Kırılan Hat</div>
                <div className="font-mono-num text-base font-bold text-white">
                  {stats.totalLinesCleared}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Özel Patlama</div>
                <div className="font-mono-num text-base font-bold text-white">
                  {stats.totalSpecialsTriggered}
                </div>
              </div>
            </div>
          </section>
        </aside>
      </main>

      {/* Floating Drag Ghost */}
      {dragState?.moved ? (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: dragState.pointerX,
            top: dragState.isTouch ? dragState.pointerY - 64 : dragState.pointerY,
            transform: 'translate(-50%, -50%) scale(1.06)',
          }}
        >
          <PieceMiniView piece={dragState.piece} cellSize={40} />
        </div>
      ) : null}

      {/* Endless Milestone Free Relic Draft */}
      {endlessDraftChoices ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A0F]/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-[780px] rounded-2xl border border-[#D4AF6A]/40 bg-[#121822] p-6 shadow-2xl">
            <div className="text-xs font-semibold text-[#F4CB78]">
              Sonsuz Mod Eşiği Geçildi · Ücretsiz Sinerji Ödülü
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              Bir Tılsım Seç
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {endlessDraftChoices.map((id) => {
                const def = RELIC_MAP[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePickEndlessRelic(id)}
                    className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#161E2B] p-4 text-left transition-colors hover:border-[#D4AF6A] hover:bg-[#1C2738] cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#D4AF6A]">{def.tag}</div>
                      <div className="mt-1.5 font-display text-lg font-bold text-white">
                        {def.name}
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-slate-200">{def.summary}</p>
                      <p className="mt-2 text-[11px] text-slate-400">{def.detail}</p>
                    </div>
                    <div className="mt-4 text-xs font-bold text-[#F4CB78]">Seç ve Ekle →</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Between-Stage Synergy Shop (Campaign) */}
      {screen === 'SHOP' ? (
        <ShopOverlay
          clearedStage={stage}
          stageScore={stageScore}
          stageRewardGold={lastStageReward.stageGold}
          movesBonusGold={lastStageReward.movesGold}
          gold={gold}
          ownedRelics={relics}
          shopRelics={shopRelics}
          tools={tools}
          rerollCost={shopRerollCost}
          onBuyRelic={handleBuyRelic}
          onSellRelic={handleSellRelic}
          onBuyTool={handleBuyTool}
          onRerollShop={handleRerollShop}
          onNextStage={startNextStage}
        />
      ) : null}

      {/* End Run / Victory Modal */}
      {screen === 'GAME_OVER' || screen === 'VICTORY' ? (
        <EndRunModal
          mode={mode}
          stage={stage}
          isVictory={screen === 'VICTORY'}
          reason={endReason}
          stats={stats}
          relics={relics}
          user={user}
          onOpenLeaderboard={onOpenLeaderboard}
          onPlayAgain={() => startNewRun(mode)}
          onGoHome={() => setScreen('TITLE_MENU')}
        />
      ) : null}

      {showHowToPlay ? <HowToPlayModal onClose={() => setShowHowToPlay(false)} /> : null}
    </div>
  );
}
