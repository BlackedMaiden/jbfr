import { MutableRefObject, RefObject, useLayoutEffect, useRef } from 'react';

// 1:1 GPU WebGL fragment shader port of beUI Wave Reveal (beui.dev/components/motion/wave-reveal).
// Runs every pixel of beUI's exact rippled conic/linear gradient, 8-stop band mask, white-hot core,
// dark-to-light 24px seam, uneven lingering rim glow, 1.5px hairline, and gather orb on the GPU
// at 60–120fps with zero SVG feDisplacementMap lag.

const COLORS = ['#ffc915', '#7ec4ff', '#eb64a0', '#ffb07a', '#7fd9ee'];
const BLEU_COLORS = ['#002fa7', '#2563eb', '#60a5fa', '#93c5fd', '#ffffff'];
const GATHER_S = 0.22;
const TRAVEL_S = 1.48;
const LINGER_S = 0.82;
const PULL = 0.968;
const OVERSHOOT = 140;
const ARC = 1.45;
const DOTS = 26;
const SPARKS = 44;
const SPARK_LIFE_S = 0.85;
const COVER_FADE_S = 0.52;

export interface LiveWaveState {
  active: boolean;
  ox: number;
  oy: number;
  arcX: number;
  arcY: number;
  radius: number;
  energy: number;
}

type Dot = { angle: number; reach: number; delay: number; size: number; color: string };
type Spark = { at: number; angle: number; drift: number; size: number; color: string };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (e0: number, e1: number, v: number) => {
  const x = clamp01((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
};

// cubic-bezier(0.3, 0.1, 0.3, 1) — exact beUI WAVE_EASE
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

// cubic-bezier(0.16, 1, 0.3, 1) — beUI EASE_OUT for gather pull
function easeOutGather(x: number): number {
  const t0 = clamp01(x);
  if (t0 === 0 || t0 === 1) return t0;
  let lo = 0;
  let hi = 1;
  let t = t0;
  for (let i = 0; i < 10; i++) {
    t = (lo + hi) * 0.5;
    const inv = 1 - t;
    const bx = 3 * inv * inv * t * 0.16 + 3 * inv * t * t * 0.3 + t * t * t;
    if (bx < t0) lo = t;
    else hi = t;
  }
  const inv = 1 - t;
  return 3 * inv * inv * t + 3 * inv * t * t + t * t * t;
}

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uOrigin;
uniform vec2 uArc;
uniform float uBandScale;
uniform float uIsCenter;
uniform float uIsBleu;
uniform vec3 uWipeColor;
uniform float uTime;
uniform float uRadius;
uniform float uProgress;
uniform float uReleased;
uniform float uBandOpacity;
uniform float uCoreOpacity;
uniform float uRimOpacity;
uniform float uCoverFade;
uniform float uGatherOpacity;
uniform float uGatherScale;

vec3 paletteColor(float u) {
  float x = fract(u) * 5.0;
  vec3 c0 = mix(vec3(1.000, 0.788, 0.082), vec3(0.000, 0.184, 0.655), uIsBleu);
  vec3 c1 = mix(vec3(0.494, 0.769, 1.000), vec3(0.145, 0.388, 0.922), uIsBleu);
  vec3 c2 = mix(vec3(0.922, 0.392, 0.627), vec3(0.376, 0.647, 0.980), uIsBleu);
  vec3 c3 = mix(vec3(1.000, 0.690, 0.478), vec3(0.576, 0.773, 0.992), uIsBleu);
  vec3 c4 = mix(vec3(0.498, 0.851, 0.933), vec3(1.000, 1.000, 1.000), uIsBleu);
  if (x < 1.0) return mix(c0, c1, x);
  if (x < 2.0) return mix(c1, c2, x - 1.0);
  if (x < 3.0) return mix(c2, c3, x - 2.0);
  if (x < 4.0) return mix(c3, c4, x - 3.0);
  return mix(c4, c0, x - 4.0);
}

// Piecewise linear helper matching CSS gradient stops
float bandMaskAt(float off) {
  if (off <= -280.0 || off >= 110.0) return 0.0;
  if (off < -201.6) return mix(0.00, 0.14, (off + 280.0) / 78.4);
  if (off < -117.6) return mix(0.14, 0.45, (off + 201.6) / 84.0);
  if (off < -39.2)  return mix(0.45, 0.84, (off + 117.6) / 78.4);
  if (off < 0.0)    return mix(0.84, 0.97, (off + 39.2) / 39.2);
  if (off < 24.2)   return mix(0.97, 0.60, off / 24.2);
  if (off < 63.8)   return mix(0.60, 0.20, (off - 24.2) / 39.6);
  return mix(0.20, 0.00, (off - 63.8) / 46.2);
}

float coreMaskAt(float off) {
  if (off <= -36.0 || off >= 14.0) return 0.0;
  if (off < -10.0) return mix(0.00, 0.55, (off + 36.0) / 26.0);
  if (off < 2.0)   return mix(0.55, 0.80, (off + 10.0) / 12.0);
  return mix(0.80, 0.00, (off - 2.0) / 12.0);
}

float lumpsAt(float angleNorm) {
  float x = fract(angleNorm);
  if (x < 0.10) return mix(0.35, 1.00, x / 0.10);
  if (x < 0.24) return mix(1.00, 0.50, (x - 0.10) / 0.14);
  if (x < 0.41) return mix(0.50, 1.00, (x - 0.24) / 0.17);
  if (x < 0.57) return mix(1.00, 0.30, (x - 0.41) / 0.16);
  if (x < 0.73) return mix(0.30, 1.00, (x - 0.57) / 0.16);
  if (x < 0.86) return mix(1.00, 0.55, (x - 0.73) / 0.13);
  return mix(0.55, 0.35, (x - 0.86) / 0.14);
}

float edgeGlowAt(float d) {
  if (d >= 18.0) return 0.0;
  if (d < 8.1) return mix(1.0, 0.45, d / 8.1);
  return mix(0.45, 0.0, (d - 8.1) / 9.9);
}

// Standard Porter-Duff source-over composite (premultiplied)
vec4 over(vec4 src, vec4 dst) {
  return src + dst * (1.0 - src.a);
}

void main() {
  // Top-left CSS px coordinates
  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);

  // Exact beUI scrolling noise ripple scaled gently for mobile viewports
  vec2 np = p + vec2(uTime * 70.0, uTime * 40.0);
  float turn = 6.2831853 / 1024.0;
  float rxN = 0.6 * sin(turn * (np.x + np.y) + 1.3) + 0.4 * sin(turn * (2.0 * np.x - np.y) + 4.1);
  float ryN = 0.6 * sin(turn * (np.x - np.y) + 2.2) + 0.4 * sin(turn * (np.x + 2.0 * np.y) + 0.7);
  vec2 pRip = p + vec2(rxN, ryN) * (18.0 * uBandScale);

  float dClean = length((p - uOrigin) / uArc);
  float offClean = dClean - uRadius;

  float dRip = length((pRip - uOrigin) / uArc);
  float offRip = dRip - uRadius;
  float offScaled = offRip / uBandScale;

  vec4 acc = vec4(0.0);

  // 0. Wipe seam:
  // - Intro: obsidian #000000 outside the expanding wave -> reveals bright light scene
  // - Sacré bleu: solid incoming color inside the expanding wave -> paints over the live page,
  //   flips theme invisibly at 100% coverage, then fades out smoothly via uCoverFade
  if (uIsBleu > 0.5) {
    if (uReleased > 0.001 && uCoverFade > 0.001) {
      float seam = 24.0 * uBandScale;
      float inside = smoothstep(0.0, -seam, offClean);
      float ba = inside * uReleased * uCoverFade;
      acc = vec4(uWipeColor * ba, ba);
    }
  } else if (uProgress < 0.995) {
    float darkFade = 1.0 - smoothstep(0.84, 0.995, uProgress);
    float seam = 24.0 * uBandScale;
    float outside = uReleased > 0.001
      ? smoothstep(-seam, 0.0, offClean)
      : 1.0;
    float da = outside * darkFade;
    acc = vec4(uWipeColor * da, da);
  }

  // 1. Rippled luminous rainbow wave band + ahead/behind tints + white-hot core
  if (uBandOpacity > 0.002) {
    float bMask = bandMaskAt(offScaled);
    if (bMask > 0.001) {
      // Stronger toward edges, lighter over the middle (beUI closest-side 0.62 -> 1.0)
      float minHalf = min(uRes.x, uRes.y) * 0.5;
      float midNorm = length(p - uRes * 0.5) / max(1.0, minHalf);
      float edgeBoost = mix(0.62, 1.0, clamp((midNorm - 0.35) / 0.65, 0.0, 1.0));

      float palU;
      if (uIsCenter > 0.5) {
        float ang = atan(pRip.y - uOrigin.y, pRip.x - uOrigin.x);
        palU = ang / 6.2831853 + uTime * (40.0 / 360.0);
      } else {
        // Horizontal flowing linear gradient along the sweeping vertical arc
        palU = pRip.x / max(1.0, uRes.x * 0.5) - fract(uTime * 0.09) * 2.0;
      }
      vec3 col = paletteColor(palU);

      // Ahead pink tint (8..32..84) and behind sky tint (-160..-84..-24)
      float aheadA = 0.0;
      if (offScaled > 8.0 && offScaled < 84.0) {
        aheadA = offScaled < 32.0
          ? mix(0.0, 0.55, (offScaled - 8.0) / 24.0)
          : mix(0.55, 0.0, (offScaled - 32.0) / 52.0);
      }
      float behindA = 0.0;
      if (offScaled > -160.0 && offScaled < -24.0) {
        behindA = offScaled < -84.0
          ? mix(0.0, 0.50, (offScaled + 160.0) / 76.0)
          : mix(0.50, 0.0, (offScaled + 84.0) / 60.0);
      }
      // Ahead/behind tints: pink + sky on intro; pure electric azure + ice white on sacré bleu
      vec3 aheadTint = mix(vec3(1.0, 0.478, 0.714), vec3(0.376, 0.647, 0.980), uIsBleu);
      vec3 behindTint = mix(vec3(0.353, 0.745, 1.0), vec3(0.855, 0.925, 1.000), uIsBleu);
      col = mix(col, aheadTint, aheadA);
      col = mix(col, behindTint, behindA);

      float ba = bMask * edgeBoost * uBandOpacity;
      acc = over(vec4(col * ba, ba), acc);
    }

    // White-hot leading core seam
    if (uCoreOpacity > 0.002) {
      float cMask = coreMaskAt(offScaled) * uCoreOpacity;
      if (cMask > 0.001) {
        acc = over(vec4(vec3(cMask), cMask), acc);
      }
    }
  }

  // 2. Lingering uneven perimeter edge rim glow (18px) + crisp 1.5px hairline
  // Only lights each edge pixel once the wave crest physically touches & passes it (no premature box!)
  if (uRimOpacity > 0.002) {
    float edgeReady = smoothstep(0.28, 0.68, uProgress);
    float reached = (1.0 - smoothstep(-10.0, 12.0, offClean)) * edgeReady;
    if (reached > 0.001) {
      float edgeX = min(p.x, uRes.x - p.x);
      float edgeY = min(p.y, uRes.y - p.y);
      float minEdge = min(edgeX, edgeY);

      if (minEdge < 18.0) {
        float rimAng = atan(p.y - uRes.y * 0.5, p.x - uRes.x * 0.5) / 6.2831853;
        vec3 rimCol = paletteColor(rimAng + uTime * (55.0 / 360.0));
        float lumps = lumpsAt(rimAng - uTime * (25.0 / 360.0));
        float eBand = clamp(edgeGlowAt(edgeX) + edgeGlowAt(edgeY), 0.0, 1.0);
        float ra = reached * lumps * eBand * uRimOpacity;
        if (ra > 0.001) {
          acc = over(vec4(rimCol * ra, ra), acc);
        }

        // Crisp 1.5px pastel-white hairline outline
        if (minEdge <= 2.0) {
          float hMask = (1.0 - smoothstep(1.1, 2.0, minEdge)) * reached * uRimOpacity;
          vec3 hairCol = mix(rimCol, vec3(1.0), 0.6);
          acc = over(vec4(hairCol * hMask, hMask), acc);
        }
      }
    }
  }

  // 3. Gathering light orb at the pressed button (0 -> 0.42s)
  if (uGatherOpacity > 0.002) {
    float gr = 64.0 * uGatherScale;
    float gd = length(p - uOrigin) / max(1.0, gr);
    if (gd < 1.0) {
      vec3 gCol;
      float gAlpha;
      vec3 gMid = mix(vec3(1.0, 0.788, 0.082), vec3(0.376, 0.647, 0.980), uIsBleu);
      vec3 gOuter = mix(vec3(0.922, 0.392, 0.627), vec3(0.000, 0.184, 0.655), uIsBleu);
      if (gd < 0.24) {
        float k = gd / 0.24;
        gCol = mix(vec3(1.0), gMid, k);
        gAlpha = mix(0.92, 0.85, k);
      } else if (gd < 0.48) {
        float k = (gd - 0.24) / 0.24;
        gCol = mix(gMid, gOuter, k);
        gAlpha = mix(0.85, 0.52, k);
      } else {
        float k = (gd - 0.48) / 0.52;
        gCol = gOuter;
        gAlpha = mix(0.52, 0.0, smoothstep(0.0, 1.0, k));
      }
      float ga = gAlpha * uGatherOpacity;
      acc = over(vec4(gCol * ga, ga), acc);
    }
  }

  gl_FragColor = acc;
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  src: string,
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

interface WaveRevealOverlayProps {
  trigger: {
    x: number;
    y: number;
    mode: 'vertical' | 'center';
    variant?: 'intro' | 'bleu';
    wipeColor?: [number, number, number];
  } | null;
  stageRef?: RefObject<HTMLElement | null>;
  waveStateRef?: MutableRefObject<LiveWaveState>;
  zIndexClass?: string;
  onRelease?: () => void;
  onCovered?: () => void;
  onComplete: () => void;
}

export function WaveRevealOverlay({
  trigger,
  stageRef,
  waveStateRef,
  zIndexClass = '',
  onRelease,
  onCovered,
  onComplete,
}: WaveRevealOverlayProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glResourcesRef = useRef<{
    gl: WebGLRenderingContext;
    program: WebGLProgram;
    quadBuf: WebGLBuffer;
    locs: Record<string, WebGLUniformLocation | null>;
  } | null>(null);
  const releaseRef = useRef(onRelease);
  const coveredRef = useRef(onCovered);
  const completeRef = useRef(onComplete);
  releaseRef.current = onRelease;
  coveredRef.current = onCovered;
  completeRef.current = onComplete;

  // Pre-warm WebGL context, framebuffer & compiled shader on mount (during 001->100) so clicking has 0ms hitch!
  useLayoutEffect(() => {
    const glCanvas = glCanvasRef.current;
    const sparkCanvas = sparkCanvasRef.current;
    if (!glCanvas || !sparkCanvas) return;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    glCanvas.width = w;
    glCanvas.height = h;
    sparkCanvas.width = w;
    sparkCanvas.height = h;

    const gl = glCanvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.useProgram(program);
    const quadBuf = gl.createBuffer();
    if (!quadBuf) {
      gl.deleteProgram(program);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const locs: Record<string, WebGLUniformLocation | null> = {};
    for (const name of [
      'uRes',
      'uDpr',
      'uOrigin',
      'uArc',
      'uBandScale',
      'uIsCenter',
      'uIsBleu',
      'uWipeColor',
      'uTime',
      'uRadius',
      'uProgress',
      'uReleased',
      'uBandOpacity',
      'uCoreOpacity',
      'uRimOpacity',
      'uCoverFade',
      'uGatherOpacity',
      'uGatherScale',
    ]) {
      locs[name] = gl.getUniformLocation(program, name);
    }

    glResourcesRef.current = { gl, program, quadBuf, locs };

    return () => {
      gl.deleteProgram(program);
      gl.deleteBuffer(quadBuf);
      glResourcesRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (!trigger) return;
    const glCanvas = glCanvasRef.current;
    const sparkCanvas = sparkCanvasRef.current;
    if (!glCanvas || !sparkCanvas) return;

    const stageEl = stageRef?.current ?? null;
    const ox = trigger.x;
    const oy = trigger.y;
    const isBleu = trigger.variant === 'bleu';
    const wipe = trigger.wipeColor ?? [0, 0, 0];
    const palette = isBleu ? BLEU_COLORS : COLORS;
    const w = glCanvas.clientWidth || window.innerWidth;
    const h = glCanvas.clientHeight || window.innerHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);

    if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
      glCanvas.width = targetW;
      glCanvas.height = targetH;
    }
    if (sparkCanvas.width !== targetW || sparkCanvas.height !== targetH) {
      sparkCanvas.width = targetW;
      sparkCanvas.height = targetH;
    }

    const sparkCtx = sparkCanvas.getContext('2d');
    if (sparkCtx) sparkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isCenter = trigger.mode === 'center';
    const isPortrait = h > w * 1.08;
    // Keep a true 1:1 circle on portrait mobile; wide arc on landscape desktop vertical sweeps
    const arcX = isPortrait || isCenter ? 1 : ARC;
    const arcY = 1;
    const bandScale = Math.min(1, Math.max(0.58, Math.min(w, h) / 620));

    let far = 0;
    for (const [cx, cy] of [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ]) {
      far = Math.max(far, Math.hypot((cx - ox) / arcX, (cy - oy) / arcY));
    }
    const reach = far + OVERSHOOT * bandScale;

    const res = glResourcesRef.current;
    if (res) {
      const { gl, program, locs } = res;
      gl.useProgram(program);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.uniform2f(locs.uRes, w, h);
      gl.uniform1f(locs.uDpr, dpr);
      gl.uniform2f(locs.uOrigin, ox, oy);
      gl.uniform2f(locs.uArc, arcX, arcY);
      gl.uniform1f(locs.uBandScale, bandScale);
      gl.uniform1f(locs.uIsCenter, isCenter || isPortrait ? 1 : 0);
      gl.uniform1f(locs.uIsBleu, isBleu ? 1 : 0);
      gl.uniform3f(locs.uWipeColor, wipe[0], wipe[1], wipe[2]);
    }

    const dots: Dot[] = Array.from({ length: DOTS }, (_, idx) => ({
      angle: (idx / DOTS) * Math.PI * 2 + Math.random() * 0.4,
      reach: 46 + Math.random() * 90,
      delay: Math.random() * GATHER_S * 0.45,
      size: 1.1 + Math.random() * 1.1,
      color: palette[idx % palette.length],
    }));

    const sparks: Spark[] = Array.from({ length: SPARKS }, (_, idx) => ({
      at: GATHER_S + Math.random() * TRAVEL_S * 0.7,
      angle: Math.random() * Math.PI * 2,
      drift: 14 + Math.random() * 30,
      size: 0.75 + Math.random() * 1.15,
      color: idx % 3 === 0 ? '#ffffff' : palette[idx % palette.length],
    }));

    if (stageEl) {
      stageEl.style.transformOrigin = `${ox}px ${oy}px`;
      stageEl.style.willChange = 'transform';
    }

    const totalS = GATHER_S + TRAVEL_S + LINGER_S;
    const start = performance.now();
    let releasedFired = false;
    let coveredAt = -1;
    let rafId = 0;

    const tick = (now: number) => {
      const time = (now - start) / 1000;
      const clampedTime = Math.min(totalS, time);
      if (!releasedFired && time >= GATHER_S) {
        releasedFired = true;
        releaseRef.current?.();
      }
      const progress = clamp01((clampedTime - GATHER_S) / TRAVEL_S);
      const front = waveEase(progress);
      const radius = Math.max(0.5, front * reach);
      const released = smooth(GATHER_S, GATHER_S + 0.12, clampedTime);
      if (isBleu && coveredAt < 0 && releasedFired && radius >= far + 28 * bandScale) {
        coveredAt = time;
        coveredRef.current?.();
      }
      const coverFade =
        isBleu && coveredAt >= 0
          ? 1 - smooth(0, COVER_FADE_S, time - coveredAt)
          : 1;
      const bandOpacity = released * (1 - smooth(0.62, 1, progress));
      const coreOpacity = bandOpacity * smooth(24, 110, radius);
      const energy = released * (1 - smooth(0.45, 1, progress));
      const rimOpacity =
        released * (1 - smooth(0, LINGER_S, clampedTime - GATHER_S - TRAVEL_S));
      const gatherOpacity =
        0.78 *
        smooth(0, GATHER_S, clampedTime) *
        (1 - smooth(GATHER_S, GATHER_S + 0.24, clampedTime));
      const gatherScale = 0.55 + 0.45 * smooth(0, GATHER_S, clampedTime);

      // Share exact wave crest geometry with CreativeSpace for zero-lag analytical 3D logo swell
      if (waveStateRef) {
        waveStateRef.current.active = true;
        waveStateRef.current.ox = ox;
        waveStateRef.current.oy = oy;
        waveStateRef.current.arcX = arcX;
        waveStateRef.current.arcY = arcY;
        waveStateRef.current.radius = radius;
        waveStateRef.current.energy = energy;
      }

      // Physical anticipation pull toward button -> damped spring release
      if (stageEl) {
        let s = 1;
        if (time < GATHER_S) {
          s = 1 - (1 - PULL) * easeOutGather(time / GATHER_S);
        } else {
          const rt = time - GATHER_S;
          s = 1 - (1 - PULL) * Math.exp(-rt * 7.8) * Math.cos(rt * 11.4);
        }
        stageEl.style.transform = Math.abs(s - 1) > 0.0002 ? `scale(${s.toFixed(4)})` : '';
      }

      // GPU WebGL fragment shader pass (<0.2ms/frame)
      if (res) {
        const { gl, locs } = res;
        gl.uniform1f(locs.uTime, clampedTime);
        gl.uniform1f(locs.uRadius, radius);
        gl.uniform1f(locs.uProgress, progress);
        gl.uniform1f(locs.uReleased, released);
        gl.uniform1f(locs.uBandOpacity, bandOpacity);
        gl.uniform1f(locs.uCoreOpacity, coreOpacity);
        gl.uniform1f(locs.uRimOpacity, rimOpacity);
        gl.uniform1f(locs.uCoverFade, coverFade);
        gl.uniform1f(locs.uGatherOpacity, gatherOpacity);
        gl.uniform1f(locs.uGatherScale, gatherScale);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // Tiny 2D overlay pass for 26 gather dots & 44 crest sparks
      if (sparkCtx) {
        sparkCtx.clearRect(0, 0, w, h);

        for (const spark of sparks) {
          const age = time - spark.at;
          if (age <= 0 || age >= SPARK_LIFE_S) continue;
          const born = waveEase(clamp01((spark.at - GATHER_S) / TRAVEL_S)) * reach;
          const out = born + spark.drift * (1 - Math.exp(-age * 3));
          const sx = ox + Math.cos(spark.angle) * out * arcX;
          const sy = oy + Math.sin(spark.angle) * out * arcY;
          sparkCtx.globalAlpha = Math.sin(Math.PI * (age / SPARK_LIFE_S)) * 0.9;
          sparkCtx.fillStyle = spark.color;
          sparkCtx.beginPath();
          sparkCtx.arc(
            sx,
            sy,
            spark.size * (1 - (age / SPARK_LIFE_S) * 0.5),
            0,
            Math.PI * 2,
          );
          sparkCtx.fill();
        }

        if (time <= GATHER_S + 0.1) {
          const fadeTail = 1 - smooth(GATHER_S, GATHER_S + 0.1, time);
          for (const dot of dots) {
            const span = GATHER_S - dot.delay;
            const k = clamp01((time - dot.delay) / span);
            if (k <= 0) continue;
            const eased = 1 - Math.pow(1 - k, 3);
            const dist = dot.reach * (1 - eased);
            const dx = ox + Math.cos(dot.angle) * dist * arcX;
            const dy = oy + Math.sin(dot.angle) * dist * arcY;
            sparkCtx.globalAlpha = Math.sin(Math.PI * k) * fadeTail;
            sparkCtx.fillStyle = dot.color;
            sparkCtx.beginPath();
            sparkCtx.arc(dx, dy, dot.size, 0, Math.PI * 2);
            sparkCtx.fill();
          }
        }
      }

      const coverDone = !isBleu || (coveredAt >= 0 && time - coveredAt >= COVER_FADE_S);
      if (time < totalS || !coverDone) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (waveStateRef) waveStateRef.current.active = false;
        if (stageEl) {
          stageEl.style.transform = '';
          stageEl.style.transformOrigin = '';
          stageEl.style.willChange = '';
        }
        completeRef.current();
      }
    };

    // Draw frame 0 synchronously on click so the dark wipe + gather orb appear on the exact click frame!
    tick(start);
    return () => {
      cancelAnimationFrame(rafId);
      if (waveStateRef) waveStateRef.current.active = false;
      if (stageEl) {
        stageEl.style.transform = '';
        stageEl.style.transformOrigin = '';
        stageEl.style.willChange = '';
      }
    };
  }, [trigger, stageRef, waveStateRef]);

  return (
    <>
      <canvas
        ref={glCanvasRef}
        className={`beui-wave-canvas ${zIndexClass}`.trim()}
        style={trigger ? undefined : { visibility: 'hidden' }}
        aria-hidden="true"
      />
      <canvas
        ref={sparkCanvasRef}
        className={`beui-wave-sparks ${zIndexClass ? `${zIndexClass}-sparks` : ''}`.trim()}
        style={trigger ? undefined : { visibility: 'hidden' }}
        aria-hidden="true"
      />
    </>
  );
}
