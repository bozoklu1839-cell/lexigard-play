import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BOARD_SIZE, TILE_PALETTE } from '../game/constants';
import { ClearedCellVisual } from '../game/types';

export interface ParticleCanvasHandle {
  emitBurst: (
    visuals: ClearedCellVisual[],
    callout?: string,
    pointsText?: string,
    rowsCleared?: number[],
    colsCleared?: number[]
  ) => void;
  emitCellPulse: (r: number, c: number, colorHex: string, label?: string) => void;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface Beam {
  horizontal: boolean;
  index: number;
  alpha: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  alpha: number;
  vy: number;
  scale: number;
  color: string;
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle>(function ParticleCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shardsRef = useRef<Shard[]>([]);
  const ringsRef = useRef<Ring[]>([]);
  const beamsRef = useRef<Beam[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const rafRef = useRef<number | null>(null);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ensureLoop = () => {
    if (rafRef.current !== null) return;
    const step = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;

      // Beams
      beamsRef.current = beamsRef.current.filter((b) => {
        b.alpha -= 0.045;
        if (b.alpha <= 0) return false;
        ctx.save();
        ctx.globalAlpha = b.alpha * 0.55;
        ctx.fillStyle = b.color;
        if (b.horizontal) {
          ctx.fillRect(0, b.index * cellH + cellH * 0.15, rect.width, cellH * 0.7);
        } else {
          ctx.fillRect(b.index * cellW + cellW * 0.15, 0, cellW * 0.7, rect.height);
        }
        ctx.restore();
        return true;
      });

      // Rings
      ringsRef.current = ringsRef.current.filter((rg) => {
        rg.radius += (rg.maxRadius - rg.radius) * 0.18;
        rg.alpha -= 0.045;
        if (rg.alpha <= 0.01) return false;
        ctx.save();
        ctx.globalAlpha = rg.alpha;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Shards
      shardsRef.current = shardsRef.current.filter((s) => {
        s.life += 1;
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.16; // crisp gravity
        s.vx *= 0.97;
        s.rot += s.vrot;
        s.alpha = Math.max(0, 1 - s.life / s.maxLife);
        if (s.alpha <= 0.01) return false;

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size);
        ctx.restore();
        return true;
      });

      // Floating score & callout text
      textsRef.current = textsRef.current.filter((ft) => {
        ft.y += ft.vy;
        ft.vy *= 0.94;
        ft.alpha -= 0.018;
        if (ft.alpha <= 0.01) return false;

        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.alpha * 1.4);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Crisp dark outline for high contrast over any ceramic tile
        ctx.font = `800 ${Math.round(24 * ft.scale)}px "Bricolage Grotesque", sans-serif`;
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(12, 16, 22, 0.92)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);

        if (ft.subtext) {
          ctx.font = `700 13px "JetBrains Mono", monospace`;
          ctx.lineWidth = 4;
          ctx.strokeText(ft.subtext, ft.x, ft.y + 22);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(ft.subtext, ft.x, ft.y + 22);
        }
        ctx.restore();
        return true;
      });

      if (
        shardsRef.current.length > 0 ||
        ringsRef.current.length > 0 ||
        beamsRef.current.length > 0 ||
        textsRef.current.length > 0
      ) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    emitBurst(visuals, callout, pointsText, rowsCleared = [], colsCleared = []) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;

      if (!reducedMotion) {
        for (const r of rowsCleared) {
          beamsRef.current.push({ horizontal: true, index: r, alpha: 0.9, color: '#F4CB78' });
        }
        for (const c of colsCleared) {
          beamsRef.current.push({ horizontal: false, index: c, alpha: 0.9, color: '#F4CB78' });
        }

        const shardPerCell = visuals.length > 18 ? 4 : 7;
        for (const v of visuals) {
          const cx = (v.c + 0.5) * cellW;
          const cy = (v.r + 0.5) * cellH;
          const pal = TILE_PALETTE[v.color];

          if (v.special) {
            ringsRef.current.push({
              x: cx,
              y: cy,
              radius: cellW * 0.3,
              maxRadius: cellW * (v.special === 'prism' ? 3.8 : 2.3),
              color: '#F4CB78',
              alpha: 0.95,
            });
          }

          for (let i = 0; i < shardPerCell; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.6 + Math.random() * (v.special ? 5.2 : 3.4);
            shardsRef.current.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 1.2,
              size: 4 + Math.random() * 5,
              color: v.wasIceCrack ? '#BAE6FD' : i % 2 === 0 ? pal.lightHex : pal.bgHex,
              alpha: 1,
              rot: Math.random() * Math.PI,
              vrot: (Math.random() - 0.5) * 0.25,
              life: 0,
              maxLife: 24 + Math.random() * 18,
            });
          }
        }
      }

      if (pointsText || callout) {
        // Compute centroid of cleared cells
        let avgX = rect.width / 2;
        let avgY = rect.height / 2;
        if (visuals.length > 0) {
          const sum = visuals.reduce(
            (acc, v) => ({ x: acc.x + (v.c + 0.5) * cellW, y: acc.y + (v.r + 0.5) * cellH }),
            { x: 0, y: 0 }
          );
          avgX = Math.max(90, Math.min(rect.width - 90, sum.x / visuals.length));
          avgY = Math.max(55, Math.min(rect.height - 55, sum.y / visuals.length));
        }

        textsRef.current.push({
          x: avgX,
          y: avgY,
          text: pointsText || callout || '',
          subtext: pointsText && callout ? callout : undefined,
          alpha: 1.0,
          vy: -1.6,
          scale: visuals.length >= 12 ? 1.2 : 1.0,
          color: '#F4CB78',
        });
      }

      ensureLoop();
    },

    emitCellPulse(r, c, colorHex, label) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cellW = rect.width / BOARD_SIZE;
      const cellH = rect.height / BOARD_SIZE;
      const cx = (c + 0.5) * cellW;
      const cy = (r + 0.5) * cellH;

      if (!reducedMotion) {
        ringsRef.current.push({
          x: cx,
          y: cy,
          radius: cellW * 0.25,
          maxRadius: cellW * 1.45,
          color: colorHex,
          alpha: 0.9,
        });
      }

      if (label) {
        textsRef.current.push({
          x: Math.max(80, Math.min(rect.width - 80, cx)),
          y: Math.max(40, cy - 10),
          text: label,
          alpha: 1,
          vy: -1.1,
          scale: 0.85,
          color: '#F4CB78',
        });
      }
      ensureLoop();
    },
  }));

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
});
