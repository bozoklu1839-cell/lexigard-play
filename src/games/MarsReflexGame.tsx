import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Coins,
  Eye,
  FastForward,
  Heart,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../game/audio';
import { GezegenModalKind, GezegenModals } from './mars/GezegenModals';
import { loadMarsStats, MarsReflexStats, saveMarsStats } from './mars/marsStorage';
import {
  buildRoundBlueprint,
  CommandStep,
  DIFFICULTY_META,
  DifficultyTier,
  FakePlanetDef,
  PLANET_BY_ID,
  PlanetDef,
  PlanetId,
  SOLAR_PLANETS,
  TOTAL_QUESTION_COUNT,
} from './mars/planetData';

const NEBULA_BG_URL = '/src/assets/images/cosmic_nebula_solar_backdrop_1797708517262.jpg';

interface MarsReflexGameProps {
  muted: boolean;
  onToggleMute: () => void;
  onBackToStudio: () => void;
  onBestChanged?: (bestEuros: number) => void;
}

type GezegenState = 'MENU' | 'PLAYING' | 'GAME_OVER' | 'VICTORY_100';
type TicketType = 'ticket100' | 'practice';
type SpeedTier = 'standard' | 'chaos';

interface PlanetRuntime {
  def: PlanetDef;
  angle: number;
  x: number;
  y: number;
  drawRadius: number;
}

interface FakePlanetRuntime {
  def: FakePlanetDef;
  angle: number;
  x: number;
  y: number;
  drawRadius: number;
}

interface BurstDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatHint {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface PulseRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface AsteroidSpeck {
  angle: number;
  rxFactor: number;
  ryFactor: number;
  size: number;
  alpha: number;
}

interface LiveHud {
  round: number;
  roundTitle: string;
  primaryTier: DifficultyTier;
  isMiniBoss: boolean;
  isBoss: boolean;
  lives: number;
  score: number;
  runPoints: number; // P spendable in Market
  combo: number;
  maxCombo: number;
  avgReactionMs: number | null;
  steps: CommandStep[];
  stepIndex: number; // current step to click (0..steps.length-1)
  stepTapCount: number; // taps landed so far on current multi-tap step
  waitTrapLeft: number; // > 0 when active step is a "HİÇBİR ŞEYE BASMA!" wait trap
  fakeCount: number;
  textVisibleLeft: number; // > 0 means text is shown
  textVisibleTotal: number;
  timeLeft: number;
  timeTotal: number;
  hasShield: boolean;
  slowMoLeft: number;
  failReason: string;
  feedbackBanner: { text: string; tone: 'good' | 'bad' } | null;
}

const INITIAL_HUD: LiveHud = {
  round: 1,
  roundTitle: 'Tek Gezegen Başlangıcı',
  primaryTier: 'kolay',
  isMiniBoss: false,
  isBoss: false,
  lives: 3,
  score: 0,
  runPoints: 0,
  combo: 0,
  maxCombo: 0,
  avgReactionMs: null,
  steps: [],
  stepIndex: 0,
  stepTapCount: 0,
  waitTrapLeft: 0,
  fakeCount: 0,
  textVisibleLeft: 8.6,
  textVisibleTotal: 8.6,
  timeLeft: 13.5,
  timeTotal: 13.5,
  hasShield: false,
  slowMoLeft: 0,
  failReason: 'Komut süresi doldu!',
  feedbackBanner: null,
};

/** Custom ringed Mars orbital emblem used on Studio Portal & Game Title */
export function MarsOrbitalEmblem({ size = 56 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="80" height="80" rx="18" fill="#0B1328" />
      <ellipse
        cx="40"
        cy="40"
        rx="30"
        ry="15"
        stroke="#CBD5E1"
        strokeOpacity="0.45"
        strokeWidth="2.5"
      />
      <ellipse
        cx="40"
        cy="40"
        rx="21"
        ry="10"
        stroke="#E2E8F0"
        strokeOpacity="0.7"
        strokeWidth="2.5"
      />
      <defs>
        <radialGradient id="marsEmblemGrad" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="48%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="12.5" fill="url(#marsEmblemGrad)" />
      <circle cx="36" cy="37" r="2.2" fill="#7C2D12" fillOpacity="0.38" />
      <circle cx="44" cy="43" r="1.8" fill="#7C2D12" fillOpacity="0.35" />
      <circle cx="58" cy="27" r="3" fill="#E2E8F0" />
    </svg>
  );
}

function drawPlanetOnSolarCanvas(
  ctx: CanvasRenderingContext2D,
  p: PlanetRuntime,
  canvasWidth: number
) {
  const { def, x, y, drawRadius: r } = p;
  ctx.save();
  ctx.translate(x, y);

  // Back half of rings (Saturn / Uranus)
  if (def.hasRings) {
    ctx.save();
    ctx.rotate(def.ringTilt ?? -0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = def.ringColor ?? 'rgba(253,230,138,0.8)';
    ctx.lineWidth = Math.max(2.5, r * 0.22);
    ctx.stroke();
    ctx.restore();
  }

  // Shaded planetary sphere
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.12, 0, 0, r);
  grad.addColorStop(0, def.colors[0]);
  grad.addColorStop(0.5, def.colors[1]);
  grad.addColorStop(1, def.colors[2]);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  if (def.hasStripes) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.22);
    ctx.fillStyle = 'rgba(15,23,42,0.2)';
    ctx.fillRect(-r, 0, r * 2, r * 0.2);
  }
  if (def.hasRedSpot) {
    ctx.fillStyle = 'rgba(220,38,38,0.75)';
    ctx.beginPath();
    ctx.ellipse(r * 0.22, r * 0.2, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (def.hasContinents) {
    ctx.fillStyle = 'rgba(34,197,94,0.82)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.15, r * 0.34, r * 0.22, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.24, r * 0.22, r * 0.26, r * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (def.hasCraters) {
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.beginPath();
    ctx.arc(-r * 0.24, r * 0.18, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle rim highlight
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Front half of rings
  if (def.hasRings) {
    ctx.save();
    ctx.rotate(def.ringTilt ?? -0.24);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.52, 0, 0, Math.PI);
    ctx.strokeStyle = def.ringColor ?? 'rgba(253,230,138,0.88)';
    ctx.lineWidth = Math.max(2.5, r * 0.22);
    ctx.stroke();
    ctx.restore();
  }

  // Crisp high-contrast numbered label clamped inside canvas bounds so outer planets never clip!
  ctx.font = '700 11.5px Plus Jakarta Sans, sans-serif';
  const labelW = ctx.measureText(def.label).width;
  const halfBox = labelW / 2 + 7;
  const clampedCenterX = Math.max(halfBox + 6, Math.min(canvasWidth - halfBox - 6, x));
  const offsetX = clampedCenterX - x;
  const tagY = -r - 17;

  ctx.fillStyle = 'rgba(9, 13, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(offsetX - halfBox, tagY - 9, halfBox * 2, 18, 6);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.label, offsetX, tagY);

  ctx.restore();
}

function drawFakePlanetOnSolarCanvas(
  ctx: CanvasRenderingContext2D,
  f: FakePlanetRuntime,
  canvasWidth: number,
  nowMs: number
) {
  const { def, x, y, drawRadius: r } = f;
  ctx.save();
  ctx.translate(x, y);

  // Subtle dashed decoy warning halo
  ctx.save();
  ctx.rotate(nowMs * 0.0012);
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.12, 0, 0, r);
  grad.addColorStop(0, def.colors[0]);
  grad.addColorStop(0.55, def.colors[1]);
  grad.addColorStop(1, def.colors[2]);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.6)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Clamped decoy label
  ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
  const labelW = ctx.measureText(def.label).width;
  const halfBox = labelW / 2 + 7;
  const clampedCenterX = Math.max(halfBox + 6, Math.min(canvasWidth - halfBox - 6, x));
  const offsetX = clampedCenterX - x;
  const tagY = -r - 17;

  ctx.fillStyle = 'rgba(42, 10, 26, 0.85)';
  ctx.beginPath();
  ctx.roundRect(offsetX - halfBox, tagY - 9, halfBox * 2, 18, 6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FECDD3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.label, offsetX, tagY);

  ctx.restore();
}

export function MarsReflexGame({
  muted,
  onToggleMute,
  onBackToStudio,
  onBestChanged,
}: MarsReflexGameProps) {
  const [gameState, setGameState] = useState<GezegenState>('MENU');
  const [ticketType, setTicketType] = useState<TicketType>('ticket100');
  const [speedTier, setSpeedTier] = useState<SpeedTier>('standard');
  const [stats, setStats] = useState<MarsReflexStats>(() => loadMarsStats());
  const [hud, setHud] = useState<LiveHud>(INITIAL_HUD);
  const [activeModal, setActiveModal] = useState<GezegenModalKind>(null);
  const [marketOpen, setMarketOpen] = useState(false);
  const [noticeToast, setNoticeToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const nebulaImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef<GezegenState>(gameState);
  const ticketRef = useRef<TicketType>(ticketType);
  const speedRef = useRef<SpeedTier>(speedTier);
  const statsRef = useRef<MarsReflexStats>(stats);
  const onBestChangedRef = useRef(onBestChanged);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    ticketRef.current = ticketType;
  }, [ticketType]);
  useEffect(() => {
    speedRef.current = speedTier;
  }, [speedTier]);
  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);
  useEffect(() => {
    onBestChangedRef.current = onBestChanged;
  }, [onBestChanged]);

  // Preload generated cosmic nebula image for canvas backdrop
  useEffect(() => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = NEBULA_BG_URL;
    img.onload = () => {
      nebulaImgRef.current = img;
    };
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setNoticeToast(msg);
    window.setTimeout(() => {
      setNoticeToast((cur) => (cur === msg ? null : cur));
    }, 2200);
  }, []);

  const commitStats = useCallback((updater: (prev: MarsReflexStats) => MarsReflexStats) => {
    setStats((prev) => {
      const next = updater(prev);
      saveMarsStats(next);
      statsRef.current = next;
      onBestChangedRef.current?.(Math.max(next.vaultEuros, next.bestEuros));
      return next;
    });
  }, []);

  // Mutable 60fps simulation engine
  const simRef = useRef({
    width: 720,
    height: 480,
    planets: SOLAR_PLANETS.map((def, idx) => ({
      def,
      angle: idx * 2.39996 + 0.5,
      x: 0,
      y: 0,
      drawRadius: def.radius,
    })) as PlanetRuntime[],
    fakePlanets: [] as FakePlanetRuntime[],
    asteroids: Array.from({ length: 135 }, (_, i) => ({
      angle: (i / 135) * Math.PI * 2 + Math.random() * 0.2,
      rxFactor: 0.54 + (Math.random() - 0.5) * 0.04,
      ryFactor: 0.53 + (Math.random() - 0.5) * 0.04,
      size: 0.9 + Math.random() * 1.6,
      alpha: 0.25 + Math.random() * 0.42,
    })) as AsteroidSpeck[],
    bursts: [] as BurstDot[],
    rings: [] as PulseRing[],
    floats: [] as FloatHint[],
    round: 1,
    roundTitle: 'Tek Gezegen Başlangıcı',
    primaryTier: 'kolay' as DifficultyTier,
    usedPrompts: new Set<string>(),
    isMiniBoss: false,
    isBoss: false,
    lives: 3,
    score: 0,
    runPoints: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    totalReactionMs: 0,
    stepStartedAt: 0,
    steps: [] as CommandStep[],
    stepIndex: 0,
    stepTapCount: 0,
    waitTrapLeft: 0,
    textVisibleLeft: 8.6,
    textVisibleTotal: 8.6,
    timeLeft: 13.5,
    timeTotal: 13.5,
    lastUrgentSec: 4,
    hasShield: false,
    slowMoLeft: 0,
    shakeTimer: 0,
    failReason: 'Komut süresi doldu!',
    feedbackBanner: null as { text: string; tone: 'good' | 'bad' } | null,
    feedbackTimer: 0,
    pendingCommit: false,
  });

  const spawnBurst = (x: number, y: number, color: string, count = 18) => {
    const s = simRef.current;
    s.rings.push({
      x,
      y,
      r: 14,
      maxR: 62,
      color,
      life: 0.42,
      maxLife: 0.42,
    });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 65 + Math.random() * 165;
      s.bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        size: 2 + Math.random() * 2.8,
      });
    }
  };

  const loadRound = useCallback((roundNum: number) => {
    const s = simRef.current;
    const bp = buildRoundBlueprint(roundNum, speedRef.current === 'chaos', s.usedPrompts);
    s.round = bp.round;
    s.roundTitle = bp.title;
    s.primaryTier = bp.primaryTier;
    s.isMiniBoss = bp.isMiniBoss;
    s.isBoss = bp.isBoss;
    s.steps = bp.steps;
    s.stepIndex = 0;
    s.stepTapCount = 0;
    s.waitTrapLeft =
      bp.steps[0]?.mechanic === 'wait_trap' ? (bp.steps[0].waitDurationSec ?? 2.5) : 0;
    s.textVisibleLeft = bp.textVisibleSec;
    s.textVisibleTotal = bp.textVisibleSec;
    s.timeLeft = bp.totalTimeSec;
    s.timeTotal = bp.totalTimeSec;
    s.lastUrgentSec = 4;
    s.stepStartedAt = performance.now();

    // Golden-angle staggering (~137.5°) so adjacent orbits always start on opposite sides!
    const baseOffset = Math.random() * Math.PI * 2;
    s.planets.forEach((p, idx) => {
      p.angle = baseOffset + idx * 2.39996;
    });

    // Spawn fake decoy planets on opposite sectors for Round 4+
    s.fakePlanets = bp.fakePlanets.map((def, idx) => ({
      def,
      angle: baseOffset + 1.2 + idx * 2.1,
      x: 0,
      y: 0,
      drawRadius: def.radius,
    }));
  }, []);

  const finalizePendingRun = useCallback(
    (won100: boolean) => {
      const s = simRef.current;
      if (!s.pendingCommit) return;
      s.pendingCommit = false;

      const avgMs = s.hits > 0 ? Math.round(s.totalReactionMs / s.hits) : null;
      const isTicket = ticketRef.current === 'ticket100';

      commitStats((prev) => {
        const nextVault =
          won100 && isTicket ? Number((prev.vaultEuros + 100).toFixed(2)) : prev.vaultEuros;
        const bonusCredits = won100 ? 45 : s.round >= 5 ? 10 : 0;
        const entry = {
          id: `${Date.now()}`,
          score: s.score,
          round: s.round,
          combo: s.maxCombo,
          avgMs,
          ticketMode: isTicket,
          won100: won100 && isTicket,
          dateStr: new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
        };
        const nextHistory = [entry, ...prev.history]
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);

        return {
          ...prev,
          credits: prev.credits + bonusCredits,
          vaultEuros: nextVault,
          bestScore: Math.max(prev.bestScore, s.score),
          bestEuros: Math.max(prev.bestEuros, nextVault),
          bestCombo: Math.max(prev.bestCombo, s.maxCombo),
          bestReactionMs:
            avgMs !== null
              ? prev.bestReactionMs === null
                ? avgMs
                : Math.min(prev.bestReactionMs, avgMs)
              : prev.bestReactionMs,
          completed100Count: prev.completed100Count + (won100 && isTicket ? 1 : 0),
          history: nextHistory,
        };
      });
    },
    [commitStats]
  );

  const triggerRunEnd = useCallback(
    (won100: boolean, reason: string) => {
      const s = simRef.current;
      s.failReason = reason;
      s.pendingCommit = true;
      const avgMs = s.hits > 0 ? Math.round(s.totalReactionMs / s.hits) : null;

      setHud((h) => ({
        ...h,
        round: s.round,
        roundTitle: s.roundTitle,
        score: s.score,
        maxCombo: s.maxCombo,
        avgReactionMs: avgMs,
        failReason: reason,
      }));

      setMarketOpen(false);
      if (won100) {
        finalizePendingRun(true);
        audioEngine.playStageVictory();
        stateRef.current = 'VICTORY_100';
        setGameState('VICTORY_100');
      } else {
        audioEngine.playGameOver();
        stateRef.current = 'GAME_OVER';
        setGameState('GAME_OVER');
      }
    },
    [finalizePendingRun]
  );

  const startNewRun = useCallback(
    (overrideTicket?: TicketType) => {
      // Save any ended run that wasn't rescued before starting fresh
      finalizePendingRun(false);

      const chosenTicket = overrideTicket ?? ticketRef.current;
      if (overrideTicket) {
        setTicketType(overrideTicket);
        ticketRef.current = overrideTicket;
      }

      if (chosenTicket === 'ticket100') {
        if (statsRef.current.credits < 15) {
          audioEngine.playInvalid();
          flashNotice('Yetersiz Kozmik Kredi! Kredi & Kasa bölümünden ücretsiz takviye alabilirsin.');
          setActiveModal('vault');
          return;
        }
        commitStats((prev) => ({ ...prev, credits: prev.credits - 15 }));
      }

      const s = simRef.current;
      s.bursts = [];
      s.rings = [];
      s.floats = [];
      s.usedPrompts.clear();
      s.lives = 3;
      s.score = 0;
      s.runPoints = 0;
      s.combo = 0;
      s.maxCombo = 0;
      s.hits = 0;
      s.totalReactionMs = 0;
      s.hasShield = false;
      s.slowMoLeft = 0;
      s.shakeTimer = 0;
      s.feedbackBanner = null;
      s.feedbackTimer = 0;
      s.pendingCommit = false;

      loadRound(1);
      setMarketOpen(false);
      setActiveModal(null);
      audioEngine.playPick();
      stateRef.current = 'PLAYING';
      setGameState('PLAYING');
    },
    [commitStats, finalizePendingRun, flashNotice, loadRound]
  );

  const returnToMenu = useCallback(() => {
    finalizePendingRun(false);
    setMarketOpen(false);
    stateRef.current = 'MENU';
    setGameState('MENU');
  }, [finalizePendingRun]);

  // Mid-run quick credit actions (+1 Can 15K, +10 sn 10K)
  const handleBuyExtraLife = () => {
    if (simRef.current.lives >= 5) {
      flashNotice('Maksimum can seviyesindesin (5 Can)');
      return;
    }
    if (statsRef.current.credits < 15) {
      audioEngine.playInvalid();
      flashNotice('Yetersiz kredi (15 Kredi gerekli)');
      setActiveModal('vault');
      return;
    }
    commitStats((prev) => ({ ...prev, credits: prev.credits - 15 }));
    simRef.current.lives = Math.min(5, simRef.current.lives + 1);
    audioEngine.playBuy();
    flashNotice('+1 Can eklendi!');
  };

  const handleBuyExtraTime = () => {
    if (statsRef.current.credits < 10) {
      audioEngine.playInvalid();
      flashNotice('Yetersiz kredi (10 Kredi gerekli)');
      setActiveModal('vault');
      return;
    }
    commitStats((prev) => ({ ...prev, credits: prev.credits - 10 }));
    simRef.current.timeLeft += 10;
    simRef.current.timeTotal = Math.max(simRef.current.timeTotal, simRef.current.timeLeft);
    simRef.current.lastUrgentSec = 4;
    audioEngine.playBuy();
    flashNotice('+10 saniye eklendi!');
  };

  // Market actions using in-run points (P)
  const handleMarketAction = (action: 'reveal' | 'time5' | 'slow' | 'shield') => {
    const s = simRef.current;
    if (action === 'reveal') {
      if (s.runPoints < 40) return;
      s.runPoints -= 40;
      s.textVisibleLeft = 4.0;
      s.textVisibleTotal = 4.0;
      audioEngine.playBuy();
      setMarketOpen(false);
      flashNotice('Komut yazısı 4 sn tekrar açıldı!');
    } else if (action === 'time5') {
      if (s.runPoints < 45) return;
      s.runPoints -= 45;
      s.timeLeft += 5;
      s.timeTotal = Math.max(s.timeTotal, s.timeLeft);
      s.lastUrgentSec = 4;
      audioEngine.playBuy();
      setMarketOpen(false);
      flashNotice('+5 sn ek süre eklendi!');
    } else if (action === 'slow') {
      if (s.runPoints < 50) return;
      s.runPoints -= 50;
      s.slowMoLeft = 6.5;
      audioEngine.playBuy();
      setMarketOpen(false);
      flashNotice('Yörünge hızı yavaşlatıldı!');
    } else if (action === 'shield') {
      if (s.runPoints < 65 || s.hasShield) return;
      s.runPoints -= 65;
      s.hasShield = true;
      audioEngine.playBuy();
      setMarketOpen(false);
      flashNotice('Hata Kalkanı aktif!');
    }
  };

  // Game Over Rescue Actions (matching Screenshot #2!)
  const handleRescueContinue = () => {
    if (statsRef.current.credits < 15) {
      audioEngine.playInvalid();
      setActiveModal('vault');
      return;
    }
    commitStats((prev) => ({ ...prev, credits: prev.credits - 15 }));
    const s = simRef.current;
    s.pendingCommit = false; // Continue the same run without logging a death
    s.lives = Math.min(5, Math.max(1, s.lives + 1));
    s.timeLeft = 15;
    s.timeTotal = Math.max(s.timeTotal, 15);
    s.lastUrgentSec = 4;
    s.textVisibleLeft = 3.8;
    s.textVisibleTotal = 3.8;
    s.stepStartedAt = performance.now();
    audioEngine.playBuy();
    flashNotice('Görev kurtarıldı! +15 sn ve +1 Can eklendi.');
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
  };

  const handleSkipRound = () => {
    if (statsRef.current.credits < 30) {
      audioEngine.playInvalid();
      setActiveModal('vault');
      return;
    }
    commitStats((prev) => ({ ...prev, credits: prev.credits - 30 }));
    const s = simRef.current;
    s.pendingCommit = false;
    s.lives = Math.max(1, s.lives);
    if (s.round >= 10) {
      triggerRunEnd(true, '10. Tur Boss Tamamlandı!');
      return;
    }
    loadRound(s.round + 1);
    audioEngine.playStageVictory();
    flashNotice(`Tur ${s.round} atlandı! Yeni yörünge başladı.`);
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
  };

  // Helper: advance to the next step or next round (handling 5. Tur Ara Boss & 10. Tur Boss!)
  const advanceStepOrRound = useCallback(
    (now: number) => {
      const s = simRef.current;
      s.stepIndex += 1;
      s.stepTapCount = 0;
      s.stepStartedAt = now;

      if (s.stepIndex >= s.steps.length) {
        audioEngine.playClear(2, Math.min(10, s.round + 1), []);
        if (s.round >= 10) {
          triggerRunEnd(true, '10. Tur Boss Tamamlandı!');
          return;
        }
        if (s.round === 5) {
          commitStats((prev) => ({ ...prev, credits: prev.credits + 15 }));
          s.feedbackBanner = {
            text: '5. Tur Ara Boss Geçildi! +15 Kozmik Kredi kazandın!',
            tone: 'good',
          };
        } else {
          s.feedbackBanner = {
            text: `Tur ${s.round} Tamamlandı! Yeni yörünge başlıyor...`,
            tone: 'good',
          };
        }
        s.feedbackTimer = 1.8;
        loadRound(s.round + 1);
      } else {
        const nextStep = s.steps[s.stepIndex];
        s.waitTrapLeft =
          nextStep?.mechanic === 'wait_trap' ? (nextStep.waitDurationSec ?? 2.5) : 0;
        audioEngine.playClear(1, Math.min(8, s.combo), []);
      }
    },
    [commitStats, loadRound, triggerRunEnd]
  );

  // Helper: apply penalty (shield blocks it, otherwise -1 life)
  const applyMistakePenalty = (
    tapX: number,
    tapY: number,
    floatMsg: string,
    bannerMsg: string,
    gameOverMsg: string
  ) => {
    const s = simRef.current;
    if (s.hasShield) {
      s.hasShield = false;
      spawnBurst(tapX, tapY, '#38BDF8', 14);
      s.floats.push({
        x: tapX,
        y: tapY - 16,
        text: 'KALKAN KORUDU!',
        color: '#38BDF8',
        life: 0.9,
        maxLife: 0.9,
      });
      audioEngine.playRotate();
      return;
    }

    s.combo = 0;
    s.lives = Math.max(0, s.lives - 1);
    s.shakeTimer = 0.25;
    spawnBurst(tapX, tapY, '#F43F5E', 16);
    s.floats.push({
      x: tapX,
      y: tapY - 16,
      text: floatMsg,
      color: '#FB7185',
      life: 0.95,
      maxLife: 0.95,
    });
    s.feedbackBanner = { text: bannerMsg, tone: 'bad' };
    s.feedbackTimer = 2.1;
    audioEngine.playHammer();

    if (s.lives <= 0) {
      triggerRunEnd(false, gameOverMsg);
    }
  };

  // Pointer hit detection on 9 real planets + fake decoy planets
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current !== 'PLAYING' || marketOpen || activeModal !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const s = simRef.current;
    const now = performance.now();

    const expected = s.steps[s.stepIndex];
    if (!expected) return;

    // 1. Check closest real planet & closest fake planet under tap
    let tappedReal: PlanetRuntime | null = null;
    let bestRealDist = Infinity;
    for (const p of s.planets) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= p.drawRadius + 16 && d < bestRealDist) {
        bestRealDist = d;
        tappedReal = p;
      }
    }

    let tappedFake: FakePlanetRuntime | null = null;
    let bestFakeDist = Infinity;
    for (const f of s.fakePlanets) {
      const d = Math.hypot(x - f.x, y - f.y);
      if (d <= f.drawRadius + 15 && d < bestFakeDist) {
        bestFakeDist = d;
        tappedFake = f;
      }
    }

    if (!tappedReal && !tappedFake) return;

    // 2. If active step is a WAIT TRAP ("HİÇBİR ŞEYE BASMA!"), ANY planet tap is a trap penalty!
    if (expected.mechanic === 'wait_trap') {
      const hitX = tappedReal ? tappedReal.x : tappedFake!.x;
      const hitY = tappedReal ? tappedReal.y : tappedFake!.y;
      applyMistakePenalty(
        hitX,
        hitY,
        'TUZAK! BASMA!',
        'BASMA tuzağına yakalandın! Hiçbir şeye basmadan beklemen gerekiyordu.',
        'BASMA tuzağında canların tükendi!'
      );
      return;
    }

    // 3. If closer tap was a FAKE DECOY PLANET -> decoy trap penalty!
    if (tappedFake && (!tappedReal || bestFakeDist < bestRealDist)) {
      applyMistakePenalty(
        tappedFake.x,
        tappedFake.y,
        `SAHTE GEZEGEN!`,
        `Sahte gezegene bastın (${tappedFake.def.label})! Gerçek 9 gezegenden birini seç.`,
        `Sahte gezegen (${tappedFake.def.label}) tuzağında canların tükendi!`
      );
      return;
    }

    const tapped = tappedReal!;

    // 4. Correct target planet! (Supports single tap & multi-tap like "7'ye 3 Kere Bas")
    if (expected.target && tapped.def.id === expected.target) {
      const reactMs = Math.max(140, Math.round(now - s.stepStartedAt));
      s.hits += 1;
      s.totalReactionMs += reactMs;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.stepTapCount += 1;

      const needed = Math.max(1, expected.requiredTaps);
      const completedStep = s.stepTapCount >= needed;

      const tapPts = Math.round(
        (completedStep ? 90 + s.round * 25 : 40 + s.round * 10) *
          (1 + Math.min(1.5, s.combo * 0.14))
      );
      s.score += tapPts;
      s.runPoints += Math.round(tapPts * 0.36);

      spawnBurst(tapped.x, tapped.y, tapped.def.colors[0], completedStep ? 22 : 12);
      s.floats.push({
        x: tapped.x,
        y: tapped.y - 18,
        text:
          needed > 1
            ? `${s.stepTapCount}/${needed} · ${tapped.def.name}${completedStep ? ' ✓' : ''}`
            : `+${tapPts} · ${tapped.def.name}`,
        color: '#6EE7B7',
        life: 0.9,
        maxLife: 0.9,
      });

      if (completedStep) {
        advanceStepOrRound(now);
      } else {
        s.stepStartedAt = now;
        audioEngine.playPick();
      }
      return;
    }

    // 5. Forbidden planet ("Mars'a BASMA!") -> trap callout!
    const rightName = expected.target ? PLANET_BY_ID[expected.target].label : 'Bekle';
    if (expected.forbidden && tapped.def.id === expected.forbidden) {
      applyMistakePenalty(
        tapped.x,
        tapped.y,
        'BASMA TUZAĞI!',
        `BASMA denilen gezegene (${tapped.def.name}) bastın! İstenen: ${rightName}`,
        `BASMA tuzağı! İstenen: ${rightName}`
      );
      return;
    }

    // 6. Standard wrong planet tap
    applyMistakePenalty(
      tapped.x,
      tapped.y,
      `YANLIŞ (${tapped.def.name})`,
      `Yanlış gezegen! İstenen: ${rightName}`,
      `Canların tükendi! İstenen: ${rightName}`
    );
  };

  // Main 60fps Solar System Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = arenaRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.width = w;
      simRef.current.height = h;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let prev = performance.now();
    let hudSyncAcc = 0;

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prev) / 1000));
      prev = nowMs;
      const s = simRef.current;
      const w = s.width;
      const h = s.height;

      const playing = stateRef.current === 'PLAYING' && !marketOpen && activeModal === null;
      // Slightly slower, smoother planet orbit velocity ("Gezegenler bir tık yavaş hareket etsin")
      const roundSpeedMult =
        stateRef.current === 'MENU'
          ? 0.34
          : 0.66 *
            (1 + (s.round - 1) * 0.08) *
            (speedRef.current === 'chaos' ? 1.38 : 1) *
            (s.slowMoLeft > 0 ? 0.42 : 1);

      if (playing) {
        if (s.slowMoLeft > 0) s.slowMoLeft = Math.max(0, s.slowMoLeft - dt);
        if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        if (s.feedbackTimer > 0) {
          s.feedbackTimer = Math.max(0, s.feedbackTimer - dt);
          if (s.feedbackTimer === 0) s.feedbackBanner = null;
        }

        if (s.textVisibleLeft > 0) {
          s.textVisibleLeft = Math.max(0, s.textVisibleLeft - dt);
        }

        // Wait-Trap ("HİÇBİR ŞEYE BASMA!") auto-completes when player holds fire for the duration!
        const activeStep = s.steps[s.stepIndex];
        if (activeStep?.mechanic === 'wait_trap' && s.waitTrapLeft > 0) {
          s.waitTrapLeft = Math.max(0, s.waitTrapLeft - dt);
          if (s.waitTrapLeft === 0) {
            const trapPts = 140 + s.round * 20;
            s.score += trapPts;
            s.runPoints += Math.round(trapPts * 0.35);
            s.combo += 1;
            s.maxCombo = Math.max(s.maxCombo, s.combo);
            s.floats.push({
              x: w * 0.5,
              y: h * 0.45,
              text: `SABIR BAŞARILI! +${trapPts}`,
              color: '#6EE7B7',
              life: 1.0,
              maxLife: 1.0,
            });
            advanceStepOrRound(performance.now());
          }
        }

        s.timeLeft = Math.max(0, s.timeLeft - dt);

        // Urgent countdown tick once per second in the final 3 seconds
        if (s.timeLeft > 0 && s.timeLeft <= 3.0) {
          const secCeil = Math.ceil(s.timeLeft);
          if (secCeil < s.lastUrgentSec) {
            s.lastUrgentSec = secCeil;
            audioEngine.playRotate();
          }
        }

        if (s.timeLeft <= 0) {
          triggerRunEnd(false, 'Komut süresi doldu!');
        }
      }

      // Compute heliocentric center & generous wide elliptical orbit scaling
      const cx = w * 0.5;
      const cy = h * 0.52;
      const maxRx = Math.min(w * 0.455, 430);
      const maxRy = Math.min(h * 0.43, 250);
      const planetScale = Math.max(0.8, Math.min(1.06, Math.min(w, h) / 470));

      for (const p of s.planets) {
        p.angle += p.def.orbitSpeed * roundSpeedMult * dt;
        p.x = cx + Math.cos(p.angle) * maxRx * p.def.orbitRxRatio;
        p.y = cy + Math.sin(p.angle) * maxRy * p.def.orbitRyRatio;
        p.drawRadius = p.def.radius * planetScale;
      }

      for (const f of s.fakePlanets) {
        f.angle += f.def.orbitSpeed * roundSpeedMult * dt;
        f.x = cx + Math.cos(f.angle) * maxRx * f.def.orbitRxRatio;
        f.y = cy + Math.sin(f.angle) * maxRy * f.def.orbitRyRatio;
        f.drawRadius = f.def.radius * planetScale;
      }

      // Smooth pairwise anti-overlap separation so planets & labels maintain crisp clickable distance!
      const movableBodies: { x: number; y: number; drawRadius: number }[] = [
        ...s.planets,
        ...(stateRef.current === 'PLAYING' ? s.fakePlanets : []),
      ];
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < movableBodies.length; i++) {
          for (let j = i + 1; j < movableBodies.length; j++) {
            const a = movableBodies[i];
            const b = movableBodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const minGap = a.drawRadius + b.drawRadius + 28;
            if (dist < minGap) {
              const push = (minGap - dist) * 0.45;
              const nx = dx / dist;
              const ny = dy / dist;
              a.x = Math.max(24, Math.min(w - 24, a.x - nx * push));
              a.y = Math.max(34, Math.min(h - 22, a.y - ny * push));
              b.x = Math.max(24, Math.min(w - 24, b.x + nx * push));
              b.y = Math.max(34, Math.min(h - 22, b.y + ny * push));
            }
          }
        }
      }

      for (const ast of s.asteroids) {
        ast.angle += 0.06 * dt * (s.slowMoLeft > 0 ? 0.4 : 1);
      }

      for (let i = s.rings.length - 1; i >= 0; i--) {
        const ring = s.rings[i];
        ring.life -= dt;
        const progress = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.r = 12 + (ring.maxR - 12) * progress;
        if (ring.life <= 0) s.rings.splice(i, 1);
      }

      for (let i = s.bursts.length - 1; i >= 0; i--) {
        const b = s.bursts[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.94;
        b.vy *= 0.94;
        if (b.life <= 0) s.bursts.splice(i, 1);
      }

      for (let i = s.floats.length - 1; i >= 0; i--) {
        const f = s.floats[i];
        f.life -= dt;
        f.y -= 32 * dt;
        if (f.life <= 0) s.floats.splice(i, 1);
      }

      // --- RENDER SOLAR SYSTEM ---
      ctx.save();
      if (s.shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // 1. Deep-space nebula photo backdrop (with rich gradient fallback)
      const neb = nebulaImgRef.current;
      if (neb && neb.complete && neb.naturalWidth > 0) {
        const imgAspect = neb.naturalWidth / neb.naturalHeight;
        const canAspect = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (canAspect > imgAspect) {
          dh = w / imgAspect;
          dy = (h - dh) / 2;
        } else {
          dw = h * imgAspect;
          dx = (w - dw) / 2;
        }
        ctx.drawImage(neb, dx, dy, dw, dh);
        ctx.fillStyle =
          s.timeLeft <= 3.0 && playing ? 'rgba(95, 12, 32, 0.42)' : 'rgba(8, 12, 24, 0.30)';
        ctx.fillRect(0, 0, w, h);
      } else {
        const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.72);
        bg.addColorStop(0, '#201e36');
        bg.addColorStop(0.55, '#12172a');
        bg.addColorStop(1, '#070a12');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Elliptical Orbit Paths for all 9 planets
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.lineWidth = 1;
      for (const p of s.planets) {
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          maxRx * p.def.orbitRxRatio,
          maxRy * p.def.orbitRyRatio,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // 3. Rocky Asteroid Belt between 4·Mars and 5·Jüpiter
      for (const ast of s.asteroids) {
        const ax = cx + Math.cos(ast.angle) * maxRx * ast.rxFactor;
        const ay = cy + Math.sin(ast.angle) * maxRy * ast.ryFactor;
        ctx.fillStyle = `rgba(203, 213, 225, ${ast.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ax, ay, ast.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Blazing Golden Central Sun (compact corona so inner planets stay super clear)
      const pulse = 1 + Math.sin(nowMs * 0.003) * 0.04;
      const sunCorona = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44 * pulse);
      sunCorona.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
      sunCorona.addColorStop(0.3, 'rgba(251, 191, 36, 0.85)');
      sunCorona.addColorStop(0.62, 'rgba(234, 88, 12, 0.24)');
      sunCorona.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = sunCorona;
      ctx.beginPath();
      ctx.arc(cx, cy, 44 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(cx, cy, 13 * planetScale, 0, Math.PI * 2);
      ctx.fill();

      // 5. Depth-sorted 9 Real Planets + Fake Decoy Planets (back-to-front by Y!)
      type RenderableBody =
        | { kind: 'real'; y: number; body: PlanetRuntime }
        | { kind: 'fake'; y: number; body: FakePlanetRuntime };
      const allBodies: RenderableBody[] = [
        ...s.planets.map((body) => ({ kind: 'real' as const, y: body.y, body })),
        ...(stateRef.current === 'PLAYING'
          ? s.fakePlanets.map((body) => ({ kind: 'fake' as const, y: body.y, body }))
          : []),
      ].sort((a, b) => a.y - b.y);

      for (const item of allBodies) {
        if (item.kind === 'real') {
          drawPlanetOnSolarCanvas(ctx, item.body, w);
        } else {
          drawFakePlanetOnSolarCanvas(ctx, item.body, w, nowMs);
        }
      }

      // 6. Tactile Hit Pulse Rings, Burst Sparks & Floating Feedback
      for (const ring of s.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const b of s.bursts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const f of s.floats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.fillStyle = f.color;
        ctx.font = '800 14px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      ctx.restore();

      // Throttled HUD sync
      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.05 && stateRef.current === 'PLAYING') {
        hudSyncAcc = 0;
        setHud({
          round: s.round,
          roundTitle: s.roundTitle,
          primaryTier: s.primaryTier,
          isMiniBoss: s.isMiniBoss,
          isBoss: s.isBoss,
          lives: s.lives,
          score: s.score,
          runPoints: s.runPoints,
          combo: s.combo,
          maxCombo: s.maxCombo,
          avgReactionMs: s.hits > 0 ? Math.round(s.totalReactionMs / s.hits) : null,
          steps: s.steps,
          stepIndex: s.stepIndex,
          stepTapCount: s.stepTapCount,
          waitTrapLeft: Number(s.waitTrapLeft.toFixed(1)),
          fakeCount: s.fakePlanets.length,
          textVisibleLeft: Number(s.textVisibleLeft.toFixed(1)),
          textVisibleTotal: s.textVisibleTotal,
          timeLeft: Number(s.timeLeft.toFixed(1)),
          timeTotal: s.timeTotal,
          hasShield: s.hasShield,
          slowMoLeft: Number(s.slowMoLeft.toFixed(1)),
          failReason: s.failReason,
          feedbackBanner: s.feedbackBanner,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [activeModal, advanceStepOrRound, marketOpen, triggerRunEnd]);

  const urgentTime = hud.timeLeft <= 3.0 && gameState === 'PLAYING';
  const textHidden = hud.textVisibleLeft <= 0;
  const textPct = Math.max(
    0,
    Math.min(100, Math.round((hud.textVisibleLeft / Math.max(0.1, hud.textVisibleTotal)) * 100))
  );
  const timePct = Math.max(
    0,
    Math.min(100, Math.round((hud.timeLeft / Math.max(0.1, hud.timeTotal)) * 100))
  );
  const displayBestScore = Math.max(stats.bestScore, hud.score);

  return (
    <div className="flex min-h-screen flex-col bg-[#070A13] text-[#F1F5F9] select-none">
      {/* Top Bar matching Gezegen Avı Screenshots */}
      <header className="border-b border-white/[0.08] bg-[#0B101D]">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (gameState === 'MENU') onBackToStudio();
                else returnToMenu();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131A2D] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {gameState === 'MENU' ? 'Lexigard Play' : 'Menü'}
            </button>

            <span className="font-display text-base font-extrabold text-white whitespace-nowrap">
              Gezegen Avı
            </span>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.playPick();
                setActiveModal('vault');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-1.5 font-mono-num text-xs font-bold text-emerald-300 hover:bg-emerald-900/50 whitespace-nowrap cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5" />
              {stats.credits} Kredi
            </button>

            {gameState === 'MENU' ? (
              <button
                type="button"
                onClick={() => startNewRun('ticket100')}
                className="inline-flex items-center rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black text-[#090D18] hover:bg-amber-400 whitespace-nowrap cursor-pointer"
              >
                100€ Oyna
              </button>
            ) : gameState === 'PLAYING' ? (
              <button
                type="button"
                onClick={() => startNewRun()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Yeniden Başlat</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {noticeToast ? (
        <div className="fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-[#12192E] px-4 py-2 text-xs font-bold text-amber-200 shadow-xl">
          {noticeToast}
        </div>
      ) : null}

      {/* Main Content Layout */}
      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col px-3 py-3 sm:px-6 sm:py-5">
        {/* ACTIVE GAMEPLAY COMPACT STATUS & LIVES HUD (Always visible on mobile + desktop!) */}
        {gameState === 'PLAYING' ? (
          <div className="mb-2.5 rounded-xl border border-white/10 bg-[#0D1323] px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 font-semibold">
                <span className={textHidden ? 'text-sky-300' : 'text-amber-300'}>
                  {textHidden
                    ? 'Yazı Gizlendi · Sırayla Bas'
                    : `Komutu Çöz (${hud.textVisibleLeft.toFixed(1)}s)`}
                </span>
                <span className="font-mono-num text-amber-400">
                  Adım {Math.min(hud.stepIndex + 1, Math.max(1, hud.steps.length))}/
                  {Math.max(1, hud.steps.length)}
                </span>
              </div>
              <div className="flex items-center gap-2.5 font-mono-num">
                <span className={`font-bold ${DIFFICULTY_META[hud.primaryTier].textClass}`}>
                  {DIFFICULTY_META[hud.primaryTier].label}
                </span>
                <span
                  className={`font-bold ${
                    hud.isBoss
                      ? 'text-rose-400'
                      : hud.isMiniBoss
                        ? 'text-amber-300'
                        : 'text-slate-300'
                  }`}
                >
                  {hud.isBoss
                    ? '10. TUR BOSS'
                    : hud.isMiniBoss
                      ? '5. TUR ARA BOSS'
                      : `Tur ${hud.round}/10`}
                </span>
                {hud.fakeCount > 0 ? (
                  <span className="font-bold text-rose-300">{hud.fakeCount} Sahte</span>
                ) : null}
                <span className="font-extrabold text-amber-400">
                  {hud.score.toLocaleString('tr-TR')} Puan
                </span>
                {hud.combo > 1 ? (
                  <span className="font-bold text-orange-400">{hud.combo}x</span>
                ) : null}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs font-bold text-rose-400">
                  {Array.from({ length: Math.max(3, hud.lives) }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 ${
                        i < hud.lives ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
                      }`}
                    />
                  ))}
                  <span className="ml-1 font-mono-num text-slate-200">{hud.lives} Can</span>
                </div>

                <span
                  className={`font-mono-num text-sm font-black ${
                    urgentTime ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {hud.timeLeft.toFixed(1)} sn
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setMarketOpen((o) => !o);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/10 px-2.5 py-1 font-mono-num text-xs font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {hud.runPoints}P
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setActiveModal('vault');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/45 px-2.5 py-1 font-mono-num text-xs font-bold text-emerald-300 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5" />
                  {stats.credits}K
                </button>
              </div>
            </div>

            {/* 10-Round Progress Bar highlighting 5. Tur Ara Boss & 10. Tur Final Boss */}
            <div className="mt-2 grid grid-cols-10 gap-1">
              {Array.from({ length: 10 }).map((_, idx) => {
                const r = idx + 1;
                const cleared = r < hud.round;
                const current = r === hud.round;
                const bossSlot = r === 5 || r === 10;
                return (
                  <div
                    key={r}
                    className={`rounded-full ${bossSlot ? 'h-1.5' : 'h-1'} ${
                      cleared
                        ? 'bg-emerald-400'
                        : current
                          ? bossSlot
                            ? 'bg-rose-500'
                            : 'bg-amber-400'
                          : bossSlot
                            ? 'bg-rose-500/30'
                            : 'bg-white/10'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        ) : null}

        {/* DOCKED QUESTION & COMMAND CARD ABOVE THE SOLAR SYSTEM (Never covers the planets!) */}
        {gameState === 'PLAYING' ? (
          <div className="mb-2.5">
            {(() => {
              const activeStep = hud.steps[hud.stepIndex];
              const isWaitTrapNow = activeStep?.mechanic === 'wait_trap' && hud.waitTrapLeft > 0;
              const activeMultiTap =
                activeStep && activeStep.requiredTaps > 1
                  ? ` · Tık ${hud.stepTapCount}/${activeStep.requiredTaps}`
                  : '';
              return (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 shadow-lg ${
                    isWaitTrapNow || urgentTime
                      ? 'border-rose-500/80 bg-[#1F0A14]'
                      : 'border-amber-400/35 bg-[#0C1222]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-bold ${
                        isWaitTrapNow || urgentTime
                          ? 'text-rose-400'
                          : textHidden
                            ? 'text-sky-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {isWaitTrapNow
                        ? `TUZAK! HİÇBİR ŞEYE BASMA! (${hud.waitTrapLeft.toFixed(1)} sn bekle)`
                        : urgentTime
                          ? `SON SANİYE (${Math.max(1, hud.steps.length - hud.stepIndex)})! HEMEN BAS!${activeMultiTap}`
                          : textHidden
                            ? `Yazı Gizlendi · Sırayla Bas · Adım ${hud.stepIndex + 1}/${hud.steps.length}${activeMultiTap}`
                            : 'Sırayla Aklında Tut — Yazı Birazdan Kaybolacak'}
                    </span>
                    <span className="font-mono-num font-bold text-slate-200 whitespace-nowrap">
                      {urgentTime
                        ? `${hud.timeLeft.toFixed(1)} sn`
                        : textHidden
                          ? `${hud.timeLeft.toFixed(1)} sn`
                          : `Yazı: ${hud.textVisibleLeft.toFixed(1)} sn`}
                    </span>
                  </div>

                  {/* Numbered Command Steps (shown cleanly above the map while textVisibleLeft > 0) */}
                  {!textHidden ? (
                    <div className="mt-1.5 space-y-1">
                      {hud.steps.map((st, idx) => {
                        const done = idx < hud.stepIndex;
                        const current = idx === hud.stepIndex;
                        const tierInfo = DIFFICULTY_META[st.tier];
                        const isTrapStep =
                          st.mechanic === 'dont_press' || st.mechanic === 'wait_trap';
                        return (
                          <div
                            key={idx}
                            className={`flex items-baseline justify-between gap-2 text-sm font-extrabold ${
                              done
                                ? 'text-emerald-400 line-through opacity-75'
                                : current
                                  ? isTrapStep
                                    ? 'text-rose-400'
                                    : 'text-amber-300'
                                  : 'text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num text-xs text-slate-400">
                                {idx + 1}.
                              </span>
                              <span>{st.prompt}</span>
                              {current && st.requiredTaps > 1 ? (
                                <span className="font-mono-num text-xs text-sky-300">
                                  ({hud.stepTapCount}/{st.requiredTaps})
                                </span>
                              ) : null}
                              {done ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : null}
                            </div>
                            <span
                              className={`shrink-0 font-mono-num text-[10px] font-bold uppercase ${
                                isTrapStep ? 'text-rose-400' : tierInfo.textClass
                              }`}
                            >
                              {st.mechanic === 'wait_trap'
                                ? 'Tuzak'
                                : st.mechanic === 'dont_press'
                                  ? 'Basma!'
                                  : st.mechanic === 'math'
                                    ? 'Matematik'
                                    : st.mechanic === 'multitap'
                                      ? `${st.requiredTaps}× Tık`
                                      : tierInfo.label}
                            </span>
                          </div>
                        );
                      })}
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-amber-300 transition-all duration-75"
                          style={{ width: `${textPct}%` }}
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* Komut Süre Çubuğu */}
                  <div className="mt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full transition-all duration-75 ${
                          urgentTime
                            ? 'bg-rose-500'
                            : timePct > 40
                              ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                              : 'bg-orange-500'
                        }`}
                        style={{ width: `${timePct}%` }}
                      />
                    </div>
                  </div>

                  {/* Active status inline row (Feedback / Shield / SlowMo — never overlays canvas!) */}
                  {hud.feedbackBanner || hud.hasShield || hud.slowMoLeft > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {hud.feedbackBanner ? (
                        <span
                          className={`rounded-md px-2.5 py-0.5 ${
                            hud.feedbackBanner.tone === 'good'
                              ? 'bg-emerald-950/90 text-emerald-300'
                              : 'bg-rose-950/90 text-rose-300'
                          }`}
                        >
                          {hud.feedbackBanner.text}
                        </span>
                      ) : null}
                      {hud.hasShield ? (
                        <span className="rounded-md bg-sky-950/90 px-2.5 py-0.5 text-sky-300">
                          Hata Kalkanı Aktif
                        </span>
                      ) : null}
                      {hud.slowMoLeft > 0 ? (
                        <span className="rounded-md bg-amber-950/90 px-2.5 py-0.5 text-amber-300">
                          Yavaşlatma · {hud.slowMoLeft}sn
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })()}
          </div>
        ) : null}

        {/* Live Interactive Solar System Viewport (100% Unobstructed — All 9 Planets Always Visible!) */}
        <div
          ref={arenaRef}
          className={`relative w-full overflow-hidden rounded-2xl border ${
            urgentTime ? 'border-rose-500/75' : 'border-white/12'
          } bg-[#090D18] shadow-2xl ${
            gameState === 'MENU' ? 'h-[290px] sm:h-[340px]' : 'min-h-[410px] sm:min-h-[500px] flex-1'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            className={`block h-full w-full touch-none ${
              gameState === 'PLAYING' ? 'cursor-crosshair' : ''
            }`}
          />

          {/* IN-GAME MARKET POPOVER (Spend P points) */}
          {gameState === 'PLAYING' && marketOpen ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
              <div className="w-full max-w-[390px] rounded-2xl border border-amber-400/40 bg-[#0F1526] p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <div className="text-xs font-semibold text-amber-400">
                      Oyun İçi Market · Süre Duraklatıldı
                    </div>
                    <div className="font-display text-lg font-extrabold text-white">
                      Bakiye: {hud.runPoints} P
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMarketOpen(false)}
                    className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                  >
                    Devam Et
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  <button
                    type="button"
                    disabled={hud.runPoints < 40}
                    onClick={() => handleMarketAction('reveal')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#17203A] px-3.5 py-3 text-left text-xs font-bold text-white hover:border-amber-400/60 disabled:opacity-40 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Eye className="h-4 w-4 text-sky-400" />
                      Yazıyı Tekrar Göster (4 sn)
                    </span>
                    <span className="font-mono-num text-amber-300">40 P</span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.runPoints < 45}
                    onClick={() => handleMarketAction('time5')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#17203A] px-3.5 py-3 text-left text-xs font-bold text-white hover:border-amber-400/60 disabled:opacity-40 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-emerald-400" />
                      +5 sn Komut Süresi Ekle
                    </span>
                    <span className="font-mono-num text-amber-300">45 P</span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.runPoints < 50}
                    onClick={() => handleMarketAction('slow')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#17203A] px-3.5 py-3 text-left text-xs font-bold text-white hover:border-amber-400/60 disabled:opacity-40 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-400" />
                      Yörüngeyi Yavaşlat (6.5 sn)
                    </span>
                    <span className="font-mono-num text-amber-300">50 P</span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.runPoints < 65 || hud.hasShield}
                    onClick={() => handleMarketAction('shield')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#17203A] px-3.5 py-3 text-left text-xs font-bold text-white hover:border-amber-400/60 disabled:opacity-40 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-emerald-400" />
                      {hud.hasShield ? 'Hata Kalkanı Zaten Aktif' : 'Hata Kalkanı (1 Yanlışı Önler)'}
                    </span>
                    <span className="font-mono-num text-amber-300">65 P</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* GAME OVER & RESCUE OVERLAY (Exact Match to Screenshot #2!) */}
          {gameState === 'GAME_OVER' ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070A13]/88 p-4">
              <div className="w-full max-w-[440px] rounded-2xl border border-white/15 bg-[#0E1322] p-6 shadow-2xl">
                <div className="font-mono-num text-xs font-bold text-rose-400">
                  Tur {hud.round} · Görev Sona Erdi
                </div>
                <h2 className="mt-1 font-display text-2xl font-black text-white">
                  {hud.failReason.includes('Süre') || hud.failReason.includes('süre')
                    ? 'Komut Süresi Doldu!'
                    : 'Canların Tükendi!'}
                </h2>
                <p className="mt-1 text-xs text-slate-400">{hud.failReason}</p>

                <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Skor</div>
                    <div className="mt-0.5 font-mono-num text-xl font-black text-amber-400">
                      {hud.score.toLocaleString('tr-TR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">En Yüksek Skor</div>
                    <div className="mt-0.5 font-mono-num text-xl font-black text-white">
                      {displayBestScore.toLocaleString('tr-TR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">En Uzun Combo</div>
                    <div className="mt-0.5 font-mono-num text-lg font-extrabold text-orange-400">
                      {hud.maxCombo}x
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Ortalama Tepki</div>
                    <div className="mt-0.5 font-mono-num text-lg font-extrabold text-sky-300">
                      {hud.avgReactionMs ? `${hud.avgReactionMs}ms` : '—'}
                    </div>
                  </div>
                </div>

                {/* Hemen Kurtar & Devam Et Box */}
                <div className="mt-4 rounded-xl border border-emerald-500/30 bg-[#0A1F20] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-300">Hemen Kurtar &amp; Devam Et</span>
                    <span className="font-mono-num text-slate-300">Bakiye: {stats.credits} Kredi</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleRescueContinue}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-black text-[#061812] hover:bg-emerald-400 cursor-pointer"
                  >
                    <Clock className="h-4 w-4" />
                    +15 sn Süre &amp; +1 Can (15 K)
                  </button>

                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleSkipRound}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-indigo-400/45 bg-indigo-950/60 px-3 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-900/60 cursor-pointer"
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      Turu Atla (30 K)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModal('vault')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-[#10292B] px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      Kredi Yükle
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => startNewRun()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-3 text-xs font-black text-[#090D18] hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Yeni Oyun Başlat
                  </button>
                  <button
                    type="button"
                    onClick={returnToMenu}
                    className="rounded-xl border border-white/15 bg-[#151D33] px-4 py-3 text-xs font-bold text-slate-200 hover:bg-[#1C2642] cursor-pointer"
                  >
                    Ana Menü
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* 10. TUR BOSS VICTORY (100€ BÜYÜK ÖDÜL!) */}
          {gameState === 'VICTORY_100' ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070A13]/88 p-4">
              <div className="w-full max-w-[430px] rounded-2xl border border-amber-400/55 bg-[#101627] p-6 text-center shadow-2xl">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                  <Trophy className="h-6 w-6" />
                </div>
                <div className="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-400">
                  10. Tur Boss Tamamlandı!
                </div>
                <h2 className="mt-1 font-display text-3xl font-black text-white">
                  {ticketType === 'ticket100' ? '100€ Büyük Ödül!' : 'Pratik Şampiyonu!'}
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  {ticketType === 'ticket100'
                    ? '100.00€ ödül kasana eklendi ve +45 Kozmik Kredi kazandın!'
                    : 'Tüm 10 turu tamamladın! Şimdi 100€ Bilet ile kasaya oyna.'}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-white/10 bg-[#151E35] p-3">
                    <div className="text-[11px] text-slate-400">Skor</div>
                    <div className="mt-0.5 font-mono-num text-base font-black text-amber-400">
                      {hud.score.toLocaleString('tr-TR')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#151E35] p-3">
                    <div className="text-[11px] text-slate-400">Combo</div>
                    <div className="mt-0.5 font-mono-num text-base font-black text-orange-400">
                      {hud.maxCombo}x
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#151E35] p-3">
                    <div className="text-[11px] text-slate-400">Ort. Tepki</div>
                    <div className="mt-0.5 font-mono-num text-base font-black text-sky-300">
                      {hud.avgReactionMs ?? '—'}ms
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => startNewRun()}
                    className="flex-1 rounded-xl bg-amber-500 py-3 text-xs font-black text-[#090D18] hover:bg-amber-400 cursor-pointer"
                  >
                    Tekrar Yarış
                  </button>
                  <button
                    type="button"
                    onClick={returnToMenu}
                    className="rounded-xl border border-white/15 bg-[#151E35] px-4 py-3 text-xs font-bold text-white cursor-pointer"
                  >
                    Ana Menü
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* MENU CARD OVERLAPPING LIVE 9-PLANET SOLAR SYSTEM (Exact Match to Screenshots #3 & #6!) */}
        {gameState === 'MENU' ? (
          <section className="relative z-20 -mt-10 mx-1 rounded-2xl border border-white/14 bg-[#0E1322]/96 p-5 shadow-2xl backdrop-blur-md sm:mx-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-xs">
              <span className="font-bold text-amber-400">Büyük Ödül: 100 €</span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-200/90">Süre, Can &amp; Tur Atla</span>
              <span className="text-slate-600">·</span>
              <span className="font-semibold text-emerald-400">
                Kasa Payımız: {stats.vaultEuros.toFixed(2)} €
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-black leading-tight text-white sm:text-3xl">
              Adrenalin Patlaması: Kaos İçinde 100 Euro&apos;yu Kazan
            </h1>

            <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-slate-300">
              100€ Ödüllü Bilet ile yarışın;{' '}
              <strong className="text-white">
                {TOTAL_QUESTION_COUNT} kozmik soru (Kolay → Orta → Zor → Uzman)
              </strong>{' '}
              ile refleksini kanıtla,{' '}
              <span className="font-semibold text-emerald-400">Kozmik Kredi</span> ile ek süre,
              ekstra can, kalkan ve tur atlama al. 10. Tur Boss&apos;unu tamamlayarak büyük ödülü
              kazan!
            </p>

            {/* Ticket & Speed Segmented Controls */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl border border-white/10 bg-[#090D18] p-1">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setTicketType('ticket100');
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    ticketType === 'ticket100'
                      ? 'bg-emerald-500 text-[#061812]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  100€ Bilet (15 Kredi)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setTicketType('practice');
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    ticketType === 'practice'
                      ? 'bg-emerald-500 text-[#061812]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Ücretsiz Pratik
                </button>
              </div>

              <div className="inline-flex rounded-xl border border-white/10 bg-[#090D18] p-1">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setSpeedTier('standard');
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    speedTier === 'standard'
                      ? 'bg-white text-[#090D18]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Standart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPick();
                    setSpeedTier('chaos');
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    speedTier === 'chaos'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Kaos Hız
                </button>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => startNewRun()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-black text-[#090D18] hover:bg-amber-400 whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                {ticketType === 'ticket100'
                  ? 'Bilet Al & Başla (15 Kredi)'
                  : 'Ücretsiz Pratik Başlat'}
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setActiveModal('vault');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#0D1E22] px-4 py-3 text-xs font-bold text-emerald-300 hover:bg-emerald-950/60 whitespace-nowrap cursor-pointer"
              >
                <Coins className="h-4 w-4" />
                Kredi &amp; Kasa
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setActiveModal('planets');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#141B30] px-4 py-3 text-xs font-bold text-slate-200 hover:border-white/30 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                9 Gezegeni İncele
              </button>
            </div>

            {/* Bottom Links */}
            <div className="mt-5 flex items-center gap-5 border-t border-white/10 pt-3.5 text-xs font-semibold text-slate-400">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setActiveModal('rules');
                }}
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Oyun Kuralları
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setActiveModal('scores');
                }}
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                Skor Tablosu
              </button>
            </div>
          </section>
        ) : null}

        {/* ACTIVE GAMEPLAY BOTTOM POWER-UP DOCK (Exact Match to Screenshots #1 & #4!) */}
        {gameState === 'PLAYING' ? (
          <div className="mt-3 flex flex-col items-center gap-2.5">
            <div className="rounded-lg border border-white/10 bg-[#0E1424] px-4 py-1.5 text-xs text-slate-300">
              {hud.steps.length > 1
                ? `Sırayla ${hud.steps.length} gezegeni bul ve doğru sırayla bas!`
                : 'Sadece istenen gezegeni bul ve bir kez bas!'}
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0D1220] p-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playPick();
                  setMarketOpen((o) => !o);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3 py-2 font-mono-num text-xs font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Market {hud.runPoints}P
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('vault')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/40 px-3 py-2 font-mono-num text-xs font-bold text-emerald-300 cursor-pointer"
              >
                <Coins className="h-3.5 w-3.5" />
                {stats.credits} Kredi
              </button>

              <button
                type="button"
                disabled={hud.lives >= 5}
                onClick={handleBuyExtraLife}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 font-mono-num text-xs font-bold text-rose-200 hover:bg-rose-900/45 disabled:opacity-45 cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                {hud.lives >= 5 ? 'Can Maks' : '+1 Can 15K'}
              </button>

              <button
                type="button"
                onClick={handleBuyExtraTime}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/35 px-3 py-2 font-mono-num text-xs font-bold text-sky-200 hover:bg-sky-900/45 cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                +10 sn 10K
              </button>
            </div>

            <div className="text-[11px] text-slate-500">
              Gezegen Avı · 100€ Kozmik Refleks Oyunu
            </div>
          </div>
        ) : null}
      </main>

      {/* Modals: 9 Gezegeni İncele, Kredi & Kasa, Oyun Kuralları, Skor Tablosu */}
      <GezegenModals
        activeModal={activeModal}
        stats={stats}
        onAddCredits={(amt) => {
          audioEngine.playBuy();
          commitStats((prev) => ({ ...prev, credits: prev.credits + amt }));
          flashNotice(`+${amt} Kozmik Kredi eklendi!`);
        }}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
