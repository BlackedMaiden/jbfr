import { RefObject, useLayoutEffect, useRef } from 'react';

// High-FPS single-canvas port of beUI Wave Reveal (beui.dev/components/motion/wave-reveal).
// Eliminates expensive full-viewport SVG feDisplacementMap & per-frame CSS mask rebuilds.
const COLORS = ['#ffc915', '#7ec4ff', '#eb64a0', '#ffb07a', '#7fd9ee'];
const GATHER_S = 0.42;
const TRAVEL_S = 1.45;
const LINGER_S = 0.85;
const PULL = 0.962;
const OVERSHOOT = 140;
const DOTS = 26;
const SPARKS = 44;
const SPARK_LIFE_S = 0.85;
const SEGMENTS = 72;

type Dot = { angle: number; reach: number; delay: number; size: number; color: string };
type Spark = { at: number; angle: number; drift: number; size: number; color: string };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, v: number) => {
  const x = clamp01((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
};

// cubic-bezier(0.3, 0.1, 0.3, 1)
function waveEase(x: number): number {
  const t0 = clamp01(x);
  if (t0 === 0 || t0 === 1) return t0;
  let lo = 0;
  let hi = 1;
  let t = t0;
  for (let i = 0; i < 12; i++) {
    t = (lo + hi) * 0.5;
    const inv = 1 - t;
    const bx = 3 * inv * inv * t * 0.3 + 3 * inv * t * t * 0.3 + t * t * t;
    if (bx < t0) lo = t;
    else hi = t;
  }
  const inv = 1 - t;
  return 3 * inv * inv * t * 0.1 + 3 * inv * t * t + t * t * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

// Traces an organic rippled circle matching beUI's scrolling noise crest
function traceRippledRing(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  radius: number,
  time: number,
  amp: number,
  phaseOffset = 0,
) {
  ctx.beginPath();
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    const ripple =
      amp *
      (0.55 * Math.sin(a * 5 + time * 2.2 + phaseOffset) +
        0.3 * Math.sin(a * 3 - time * 1.5 - phaseOffset) +
        0.15 * Math.sin(a * 8 + time * 3.1));
    const r = Math.max(0.5, radius + ripple);
    const x = ox + Math.cos(a) * r;
    const y = oy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function makePaletteGradient(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number,
  angleOffset: number,
): CanvasGradient {
  if (typeof ctx.createConicGradient === 'function') {
    const g = ctx.createConicGradient(angleOffset, ox, oy);
    const n = COLORS.length;
    for (let i = 0; i < n; i++) g.addColorStop(i / n, COLORS[i]);
    g.addColorStop(1, COLORS[0]);
    return g;
  }
  const g = ctx.createLinearGradient(0, 0, w, h);
  COLORS.forEach((c, i) => g.addColorStop(i / (COLORS.length - 1), c));
  return g;
}

interface WaveRevealOverlayProps {
  origin: { x: number; y: number };
  stageRef: RefObject<HTMLElement | null>;
  onComplete: () => void;
}

export function WaveRevealOverlay({
  origin,
  stageRef,
  onComplete,
}: WaveRevealOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const stageEl = stageRef.current;
    const ox = origin.x;
    const oy = origin.y;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Cap DPR at 1.5 for silky 60–120fps on 3x mobile displays while staying razor soft
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let far = 0;
    for (const [cx, cy] of [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ]) {
      far = Math.max(far, Math.hypot(cx - ox, cy - oy));
    }
    const reach = far + OVERSHOOT;

    const dots: Dot[] = Array.from({ length: DOTS }, (_, idx) => ({
      angle: (idx / DOTS) * Math.PI * 2 + Math.random() * 0.4,
      reach: 46 + Math.random() * 90,
      delay: Math.random() * GATHER_S * 0.45,
      size: 1.1 + Math.random() * 1.1,
      color: COLORS[idx % COLORS.length],
    }));

    const sparks: Spark[] = Array.from({ length: SPARKS }, (_, idx) => ({
      at: GATHER_S + Math.random() * TRAVEL_S * 0.72,
      angle: Math.random() * Math.PI * 2,
      drift: 14 + Math.random() * 32,
      size: 0.8 + Math.random() * 1.2,
      color: idx % 3 === 0 ? '#ffffff' : COLORS[idx % COLORS.length],
    }));

    if (stageEl) {
      stageEl.style.transformOrigin = `${ox}px ${oy}px`;
      stageEl.style.willChange = 'transform';
    }

    const totalS = GATHER_S + TRAVEL_S + LINGER_S;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const time = Math.min(totalS, (now - start) / 1000);
      const progress = clamp01((time - GATHER_S) / TRAVEL_S);
      const front = waveEase(progress);
      const radius = Math.max(0.5, front * reach);
      const released = smooth(GATHER_S, GATHER_S + 0.14, time);
      const bandOpacity = released * (1 - smooth(0.62, 1, progress));
      const coreOpacity = bandOpacity * smooth(24, 110, radius);
      const rimOpacity =
        released * (1 - smooth(0, LINGER_S, time - GATHER_S - TRAVEL_S));
      const gatherOpacity =
        0.72 * smooth(0, GATHER_S, time) * (1 - smooth(GATHER_S, GATHER_S + 0.28, time));
      const gatherScale = 0.52 + 0.48 * smooth(0, GATHER_S, time);

      // Cheap GPU-only gather pull -> damped spring bounce on stage
      if (stageEl) {
        let s = 1;
        if (time < GATHER_S) {
          s = 1 - (1 - PULL) * easeOutCubic(time / GATHER_S);
        } else {
          const rt = time - GATHER_S;
          s = 1 - (1 - PULL) * Math.exp(-rt * 7.5) * Math.cos(rt * 11);
        }
        stageEl.style.transform = Math.abs(s - 1) > 0.0003 ? `scale(${s.toFixed(4)})` : '';
      }

      ctx.clearRect(0, 0, w, h);

      // 0. Dark-to-light wipe: keep obsidian #000000 outside the expanding rippled wave
      if (progress < 0.995) {
        const darkAlpha = progress < 0.85 ? 1 : 1 - smooth(0.85, 0.995, progress);
        if (darkAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = darkAlpha;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          if (released > 0.001 && radius > 1) {
            const rippleAmp = 10 * (1 - progress * 0.4);
            for (let i = 0; i <= SEGMENTS; i++) {
              const a = (i / SEGMENTS) * Math.PI * 2;
              const ripple =
                rippleAmp *
                (0.55 * Math.sin(a * 5 + time * 2.2) +
                  0.3 * Math.sin(a * 3 - time * 1.5) +
                  0.15 * Math.sin(a * 8 + time * 3.1));
              const r = Math.max(0.5, radius + ripple);
              const px = ox + Math.cos(a) * r;
              const py = oy + Math.sin(a) * r;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
          }
          ctx.fill('evenodd');
          ctx.restore();
        }
      }

      // 1. Gathering light orb at the pressed button
      if (gatherOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = gatherOpacity;
        const gr = 56 * gatherScale;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, gr);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        g.addColorStop(0.24, 'rgba(255, 201, 21, 0.72)');
        g.addColorStop(0.48, 'rgba(235, 100, 160, 0.45)');
        g.addColorStop(1, 'rgba(235, 100, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, gr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Iridescent rippled conic wave band + soft ahead/behind chromatic halo + white core
      if (bandOpacity > 0.01 && radius > 2) {
        const conic = makePaletteGradient(ctx, ox, oy, w, h, time * 0.7);
        const rippleAmp = 10 * (1 - progress * 0.4);

        ctx.save();
        // Ultra-soft wide feathered wake
        traceRippledRing(ctx, ox, oy, Math.max(1, radius - 42), time, rippleAmp, 0.5);
        ctx.strokeStyle = conic;
        ctx.lineWidth = Math.min(260, 96 + radius * 0.22);
        ctx.globalAlpha = bandOpacity * 0.22;
        ctx.stroke();

        // Mid soft tail glow
        traceRippledRing(ctx, ox, oy, Math.max(1, radius - 22), time, rippleAmp, 0.3);
        ctx.strokeStyle = conic;
        ctx.lineWidth = Math.min(150, 56 + radius * 0.12);
        ctx.globalAlpha = bandOpacity * 0.38;
        ctx.stroke();

        // Main chromatic rippled crest
        traceRippledRing(ctx, ox, oy, radius, time, rippleAmp);
        ctx.strokeStyle = conic;
        ctx.lineWidth = Math.min(84, 24 + radius * 0.07);
        ctx.globalAlpha = bandOpacity * 0.72;
        ctx.stroke();

        // Ahead pink & behind sky chromatic fringes (zero SVG filter lag)
        traceRippledRing(ctx, ox, oy, radius + 16, time, rippleAmp, 0.25);
        ctx.strokeStyle = 'rgba(255, 122, 182, 0.52)';
        ctx.lineWidth = 22;
        ctx.globalAlpha = bandOpacity * 0.58;
        ctx.stroke();

        traceRippledRing(ctx, ox, oy, Math.max(1, radius - 18), time, rippleAmp, -0.25);
        ctx.strokeStyle = 'rgba(90, 190, 255, 0.46)';
        ctx.lineWidth = 26;
        ctx.globalAlpha = bandOpacity * 0.56;
        ctx.stroke();

        // Bright white-hot core seam + soft white halo
        if (coreOpacity > 0.01) {
          traceRippledRing(ctx, ox, oy, radius, time, rippleAmp * 0.85);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 22;
          ctx.globalAlpha = coreOpacity * 0.38;
          ctx.stroke();

          ctx.lineWidth = 6;
          ctx.globalAlpha = coreOpacity * 0.92;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Lingering iridescent viewport edge rim glow + crisp 1.5px hairline
      if (rimOpacity > 0.01 && radius > far * 0.35) {
        const edgeProg = smooth(far * 0.35, far * 0.92, radius);
        const rimAlpha = rimOpacity * edgeProg;
        if (rimAlpha > 0.01) {
          const rimGrad = makePaletteGradient(ctx, w / 2, h / 2, w, h, time * 0.95);
          ctx.save();
          // Outer soft bleed via wide inset stroke
          ctx.strokeStyle = rimGrad;
          ctx.lineWidth = 28;
          ctx.globalAlpha = rimAlpha * 0.22;
          ctx.strokeRect(0, 0, w, h);

          ctx.lineWidth = 10;
          ctx.globalAlpha = rimAlpha * 0.38;
          ctx.strokeRect(0, 0, w, h);

          // Crisp pastel/white hairline outline
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = rimAlpha * 0.85;
          ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
          ctx.restore();
        }
      }

      // 4. 44 crest sparks drifting outward
      for (const spark of sparks) {
        const age = time - spark.at;
        if (age <= 0 || age >= SPARK_LIFE_S) continue;
        const born = waveEase(clamp01((spark.at - GATHER_S) / TRAVEL_S)) * reach;
        const out = born + spark.drift * (1 - Math.exp(-age * 3));
        const sx = ox + Math.cos(spark.angle) * out;
        const sy = oy + Math.sin(spark.angle) * out;
        ctx.globalAlpha = Math.sin(Math.PI * (age / SPARK_LIFE_S)) * 0.9;
        ctx.fillStyle = spark.color;
        ctx.beginPath();
        ctx.arc(
          sx,
          sy,
          spark.size * (1 - (age / SPARK_LIFE_S) * 0.45),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      // 5. 26 gather dots pulling inward into the button
      if (time <= GATHER_S + 0.1) {
        const fadeTail = 1 - smooth(GATHER_S, GATHER_S + 0.1, time);
        for (const dot of dots) {
          const span = GATHER_S - dot.delay;
          const k = clamp01((time - dot.delay) / span);
          if (k <= 0) continue;
          const dist = dot.reach * (1 - easeOutCubic(k));
          const dx = ox + Math.cos(dot.angle) * dist;
          const dy = oy + Math.sin(dot.angle) * dist;
          ctx.globalAlpha = Math.sin(Math.PI * k) * fadeTail;
          ctx.fillStyle = dot.color;
          ctx.beginPath();
          ctx.arc(dx, dy, dot.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (time < totalS) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (stageEl) {
          stageEl.style.transform = '';
          stageEl.style.transformOrigin = '';
          stageEl.style.willChange = '';
        }
        completeRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (stageEl) {
        stageEl.style.transform = '';
        stageEl.style.transformOrigin = '';
        stageEl.style.willChange = '';
      }
    };
  }, [origin.x, origin.y, stageRef]);

  return (
    <canvas
      ref={canvasRef}
      className="beui-wave-canvas"
      aria-hidden="true"
    />
  );
}
