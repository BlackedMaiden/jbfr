import { RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

// Authentic zero-dependency port of beUI Wave Reveal (beui.dev/components/motion/wave-reveal)
const DEFAULT_COLORS = ['#ffc915', '#7ec4ff', '#eb64a0', '#ffb07a', '#7fd9ee'];
const AHEAD = 'rgb(255 122 182 / 0.55)';
const BEHIND = 'rgb(90 190 255 / 0.5)';

const GATHER_S = 0.42;
const TRAVEL_S = 1.6;
const LINGER_S = 0.9;
const PULL = 0.962;

const LEAD = 110;
const TAIL = 280;
const OVERSHOOT = 140;
const RIM = 18;
const BLUR = 8;
const LENS_FRONT = 0.8;
const DOTS = 26;
const SPARKS = 44;
const SPARK_LIFE_S = 0.9;
const RIPPLE = 18;
const PAD = 24;
const NOISE_PERIOD = 1024;
const NOISE_SPAN = 2048;
const DISTORTION = 26;

type Dot = { angle: number; reach: number; delay: number; size: number; color: string };
type Spark = { at: number; angle: number; drift: number; size: number; color: string };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, v: number) => {
  const x = clamp01((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
};
const a = (alpha: number) => `rgb(0 0 0 / ${alpha})`;

// cubic-bezier(0.3, 0.1, 0.3, 1) exact evaluator
function cubicBezierY(x: number): number {
  const t0 = clamp01(x);
  if (t0 === 0 || t0 === 1) return t0;
  let lo = 0;
  let hi = 1;
  let t = t0;
  for (let i = 0; i < 14; i++) {
    t = (lo + hi) * 0.5;
    const inv = 1 - t;
    const bx = 3 * inv * inv * t * 0.3 + 3 * inv * t * t * 0.3 + t * t * t;
    if (bx < t0) lo = t;
    else hi = t;
  }
  const inv = 1 - t;
  return 3 * inv * inv * t * 0.1 + 3 * inv * t * t * 1.0 + t * t * t;
}

// cubic-bezier(0.23, 1, 0.32, 1) for gather pull
function easeOutGather(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

let cachedLensMap: string | null = null;
function getLensMap(): string | null {
  if (cachedLensMap || typeof document === 'undefined') return cachedLensMap;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const d = Math.hypot(nx, ny);
      const u = (d - LENS_FRONT) / (d > LENS_FRONT ? 0.07 : 0.17);
      const lift = d < 1 ? Math.exp(-u * u) : 0;
      const ux = d > 0 ? nx / d : 0;
      const uy = d > 0 ? ny / d : 0;
      const i = (y * size + x) * 4;
      image.data[i] = 128 - 127 * ux * lift;
      image.data[i + 1] = 128 - 127 * uy * lift;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  cachedLensMap = canvas.toDataURL();
  return cachedLensMap;
}

let cachedNoiseMap: string | null = null;
function getNoiseMap(): string | null {
  if (cachedNoiseMap || typeof document === 'undefined') return cachedNoiseMap;
  const size = NOISE_SPAN / 8;
  const period = NOISE_PERIOD / 8;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  const turn = (Math.PI * 2) / period;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r =
        0.6 * Math.sin(turn * (x + y) + 1.3) +
        0.4 * Math.sin(turn * (2 * x - y) + 4.1);
      const g =
        0.6 * Math.sin(turn * (x - y) + 2.2) +
        0.4 * Math.sin(turn * (x + 2 * y) + 0.7);
      const i = (y * size + x) * 4;
      image.data[i] = 128 + 127 * r;
      image.data[i + 1] = 128 + 127 * g;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  cachedNoiseMap = canvas.toDataURL();
  return cachedNoiseMap;
}

function circleGrad(
  radius: number,
  ox: number,
  oy: number,
  stops: Array<[number, string]>,
): string {
  const list = stops
    .map(([offset, color]) => `${color} ${(radius + offset).toFixed(1)}px`)
    .join(', ');
  return `radial-gradient(${radius.toFixed(1)}px ${radius.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, ${list})`;
}

const PALETTE_LOOP = [...DEFAULT_COLORS, DEFAULT_COLORS[0]].join(', ');
const GATHER_FILL = `radial-gradient(circle, rgb(255 255 255 / 0.9) 0%, ${DEFAULT_COLORS[0]} 22%, ${DEFAULT_COLORS[2]} 42%, transparent 70%)`;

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
  const filterId = `wave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [maps, setMaps] = useState<{ lens: string | null; noise: string | null }>({
    lens: null,
    noise: null,
  });

  const blurRef = useRef<HTMLDivElement | null>(null);
  const bandRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
  const rimRef = useRef<HTMLDivElement | null>(null);
  const hairRef = useRef<HTMLDivElement | null>(null);
  const gatherRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<SVGFEImageElement | null>(null);
  const noiseRef = useRef<SVGFEImageElement | null>(null);
  const displaceRefs = useRef<Array<SVGFEDisplacementMapElement | null>>([null, null, null]);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    setMaps({ lens: getLensMap(), noise: getNoiseMap() });
  }, []);

  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    const ox = origin.x;
    const oy = origin.y;
    const width = window.innerWidth;
    const height = window.innerHeight;
    let far = 0;
    for (const [cx, cy] of [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ]) {
      far = Math.max(far, Math.hypot(cx - ox, cy - oy));
    }
    const reach = far + OVERSHOOT;

    const dots: Dot[] = Array.from({ length: DOTS }, (_, idx) => ({
      angle: (idx / DOTS) * Math.PI * 2 + Math.random() * 0.4,
      reach: 46 + Math.random() * 90,
      delay: Math.random() * GATHER_S * 0.45,
      size: 1 + Math.random() * 1,
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    }));

    const sparks: Spark[] = Array.from({ length: SPARKS }, (_, idx) => ({
      at: GATHER_S + Math.random() * TRAVEL_S * 0.7,
      angle: Math.random() * Math.PI * 2,
      drift: 14 + Math.random() * 30,
      size: 0.7 + Math.random() * 1.1,
      color: idx % 3 === 0 ? '#ffffff' : DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    }));

    const canvas = canvasRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    if (stageEl) {
      stageEl.style.transformOrigin = `${ox}px ${oy}px`;
      if (maps.lens) {
        stageEl.style.filter = `url(#${filterId})`;
      }
    }

    const totalS = GATHER_S + TRAVEL_S + LINGER_S;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const time = Math.min(totalS, (now - start) / 1000);
      const progress = clamp01((time - GATHER_S) / TRAVEL_S);
      const front = cubicBezierY(progress);
      const radius = Math.max(0.5, front * reach);
      const released = smooth(GATHER_S, GATHER_S + 0.14, time);
      const bandOpacity = released * (1 - smooth(0.62, 1, progress));
      const coreOpacity = bandOpacity * smooth(24, 110, radius);
      const energy = released * (1 - smooth(0.45, 1, progress));
      const rimOpacity =
        released * (1 - smooth(0, LINGER_S, time - GATHER_S - TRAVEL_S));
      const gatherOpacity =
        0.55 * smooth(0, GATHER_S, time) * (1 - smooth(GATHER_S, GATHER_S + 0.3, time));
      const gatherScale = 0.55 + 0.45 * smooth(0, GATHER_S, time);

      // Subtle screen gather pull -> spring release
      if (stageEl) {
        let s = 1;
        if (time < GATHER_S) {
          s = 1 - (1 - PULL) * easeOutGather(time / GATHER_S);
        } else {
          const rt = time - GATHER_S;
          const damped = Math.exp(-rt * 7.5) * Math.cos(rt * 11);
          s = 1 - (1 - PULL) * damped;
        }
        stageEl.style.transform = Math.abs(s - 1) > 0.0002 ? `scale(${s.toFixed(4)})` : '';
      }

      // RGB Chromatic Lens Displacement Filter
      if (maps.lens && imageRef.current) {
        const lw = Math.max(1, (radius * 2) / LENS_FRONT);
        imageRef.current.setAttribute('x', String(ox - lw / 2));
        imageRef.current.setAttribute('y', String(oy - lw / 2));
        imageRef.current.setAttribute('width', String(lw));
        imageRef.current.setAttribute('height', String(lw));
        const strength = energy * DISTORTION * 2;
        for (let i = 0; i < 3; i++) {
          displaceRefs.current[i]?.setAttribute(
            'scale',
            String(strength * (0.72 + i * 0.28)),
          );
        }
      }

      // Ripple noise scroll
      if (noiseRef.current) {
        noiseRef.current.setAttribute('x', String(-((time * 70) % NOISE_PERIOD)));
        noiseRef.current.setAttribute('y', String(-((time * 40) % NOISE_PERIOD)));
      }

      // Backdrop blur ring
      if (blurRef.current) {
        const bMask = circleGrad(radius, ox, oy, [
          [-320, a(0)],
          [-230, a(0.2)],
          [-110, a(0.7)],
          [0, a(1)],
          [40, a(0.55)],
          [95, a(0)],
        ]);
        blurRef.current.style.opacity = String(bandOpacity);
        blurRef.current.style.maskImage = bMask;
        blurRef.current.style.webkitMaskImage = bMask;
      }

      // Flowing conic rainbow color band + rippled crest
      if (bandRef.current) {
        const tints = circleGrad(radius, ox + PAD, oy + PAD, [
          [-160, 'transparent'],
          [-84, BEHIND],
          [-24, 'transparent'],
          [8, 'transparent'],
          [32, AHEAD],
          [84, 'transparent'],
        ]);
        const bMask = `${circleGrad(radius, ox + PAD, oy + PAD, [
          [-TAIL, a(0)],
          [-TAIL * 0.72, a(0.14)],
          [-TAIL * 0.42, a(0.45)],
          [-TAIL * 0.14, a(0.84)],
          [0, a(0.97)],
          [LEAD * 0.22, a(0.6)],
          [LEAD * 0.58, a(0.2)],
          [LEAD, a(0)],
        ])}, radial-gradient(closest-side at 50% 50%, ${a(0.62)} 35%, #000 100%)`;
        bandRef.current.style.opacity = String(bandOpacity);
        bandRef.current.style.background = `${tints}, conic-gradient(from ${(time * 40).toFixed(1)}deg at ${(ox + PAD).toFixed(1)}px ${(oy + PAD).toFixed(1)}px, ${PALETTE_LOOP})`;
        bandRef.current.style.maskImage = bMask;
        bandRef.current.style.webkitMaskImage = bMask;
      }

      // Bright white hot core seam riding the crest
      if (coreRef.current) {
        const cMask = circleGrad(radius, ox + PAD, oy + PAD, [
          [-36, a(0)],
          [-10, a(0.55)],
          [2, a(0.8)],
          [14, a(0)],
        ]);
        coreRef.current.style.opacity = String(coreOpacity);
        coreRef.current.style.maskImage = cMask;
        coreRef.current.style.webkitMaskImage = cMask;
      }

      // Lingering uneven edge rim glow + 1.5px hairline
      const reached = circleGrad(radius, ox, oy, [
        [LEAD * 0.25, '#000'],
        [LEAD * 0.7, 'transparent'],
      ]);
      const rimFill = `conic-gradient(from ${(time * 55).toFixed(1)}deg at 50% 50%, ${PALETTE_LOOP})`;

      if (rimRef.current) {
        const lumps = `conic-gradient(from ${(-time * 25).toFixed(1)}deg at 50% 50%, ${a(0.35)}, #000 10%, ${a(0.5)} 24%, #000 41%, ${a(0.3)} 57%, #000 73%, ${a(0.55)} 86%, ${a(0.35)})`;
        const rMask = `${reached}, ${lumps}, linear-gradient(to right, #000, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), #000), linear-gradient(to bottom, #000, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), #000)`;
        rimRef.current.style.opacity = String(rimOpacity);
        rimRef.current.style.background = rimFill;
        rimRef.current.style.maskImage = rMask;
        rimRef.current.style.webkitMaskImage = rMask;
      }

      if (hairRef.current) {
        const hMask = `${reached}, linear-gradient(#000, #000), linear-gradient(#000, #000)`;
        hairRef.current.style.opacity = String(rimOpacity);
        hairRef.current.style.background = `linear-gradient(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.6)), ${rimFill}`;
        hairRef.current.style.maskImage = hMask;
        hairRef.current.style.webkitMaskImage = hMask;
      }

      // Gathering light orb at button
      if (gatherRef.current) {
        gatherRef.current.style.opacity = String(gatherOpacity);
        gatherRef.current.style.transform = `translate(-50%, -50%) scale(${gatherScale.toFixed(3)})`;
      }

      // Canvas sparks & gathering dots
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const spark of sparks) {
          const age = time - spark.at;
          if (age <= 0 || age >= SPARK_LIFE_S) continue;
          const born = cubicBezierY(clamp01((spark.at - GATHER_S) / TRAVEL_S)) * reach;
          const out = born + spark.drift * (1 - Math.exp(-age * 3));
          const sx = ox + Math.cos(spark.angle) * out;
          const sy = oy + Math.sin(spark.angle) * out;
          ctx.globalAlpha = Math.sin(Math.PI * (age / SPARK_LIFE_S)) * 0.9;
          ctx.fillStyle = spark.color;
          ctx.beginPath();
          ctx.arc(
            sx * dpr,
            sy * dpr,
            spark.size * dpr * (1 - (age / SPARK_LIFE_S) * 0.5),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }

        if (time <= GATHER_S + 0.1) {
          for (const dot of dots) {
            const span = GATHER_S - dot.delay;
            const k = clamp01((time - dot.delay) / span);
            if (k <= 0) continue;
            const eased = 1 - Math.pow(1 - k, 3);
            const dist = dot.reach * (1 - eased);
            const dx = ox + Math.cos(dot.angle) * dist;
            const dy = oy + Math.sin(dot.angle) * dist;
            ctx.globalAlpha =
              Math.sin(Math.PI * k) * (1 - smooth(GATHER_S, GATHER_S + 0.1, time));
            ctx.fillStyle = dot.color;
            ctx.beginPath();
            ctx.arc(dx * dpr, dy * dpr, dot.size * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (time < totalS) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (stageEl) {
          stageEl.style.filter = '';
          stageEl.style.transform = '';
          stageEl.style.transformOrigin = '';
        }
        completeRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (stageEl) {
        stageEl.style.filter = '';
        stageEl.style.transform = '';
        stageEl.style.transformOrigin = '';
      }
    };
  }, [origin.x, origin.y, stageRef, maps.lens, filterId]);

  return (
    <div className="beui-wave" aria-hidden="true">
      <div
        ref={blurRef}
        className="beui-wave__blur"
        style={{
          backdropFilter: `blur(${BLUR}px)`,
          WebkitBackdropFilter: `blur(${BLUR}px)`,
        }}
      />

      <div
        className="beui-wave__rippled"
        style={{
          inset: -PAD,
          filter: maps.noise ? `url(#${filterId}-ripple)` : undefined,
        }}
      >
        <div ref={bandRef} className="beui-wave__band" />
        <div ref={coreRef} className="beui-wave__core" />
      </div>

      <div ref={rimRef} className="beui-wave__rim" />
      <div ref={hairRef} className="beui-wave__hair" />

      <div
        ref={gatherRef}
        className="beui-wave__gather"
        style={{
          left: origin.x,
          top: origin.y,
          background: GATHER_FILL,
        }}
      />

      <canvas ref={canvasRef} className="beui-wave__canvas" />

      {maps.lens && (
        <svg
          aria-hidden="true"
          className="beui-wave__defs"
          focusable="false"
        >
          {maps.noise && (
            <filter
              id={`${filterId}-ripple`}
              x="0"
              y="0"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                ref={noiseRef}
                href={maps.noise}
                width={NOISE_SPAN}
                height={NOISE_SPAN}
                preserveAspectRatio="none"
                result="noise"
              />
              <feFlood floodColor="rgb(128, 128, 128)" result="still" />
              <feComposite in="noise" in2="still" operator="over" result="ripple" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="ripple"
                scale={RIPPLE * 2}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          )}
          <filter
            id={filterId}
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feFlood floodColor="rgb(128, 128, 128)" result="flat" />
            <feImage
              ref={imageRef}
              href={maps.lens}
              preserveAspectRatio="none"
              result="lens"
            />
            <feComposite in="lens" in2="flat" operator="over" result="map" />
            {(['r', 'g', 'b'] as const).map((channel, index) => (
              <feDisplacementMap
                key={channel}
                ref={(node) => {
                  displaceRefs.current[index] = node;
                }}
                in="SourceGraphic"
                in2="map"
                scale={0}
                xChannelSelector="R"
                yChannelSelector="G"
                result={`shift-${channel}`}
              />
            ))}
            <feColorMatrix
              in="shift-r"
              values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"
              result="only-r"
            />
            <feColorMatrix
              in="shift-g"
              values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"
              result="only-g"
            />
            <feColorMatrix
              in="shift-b"
              values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"
              result="only-b"
            />
            <feBlend in="only-r" in2="only-g" mode="screen" result="rg" />
            <feBlend in="rg" in2="only-b" mode="screen" />
          </filter>
        </svg>
      )}
    </div>
  );
}
