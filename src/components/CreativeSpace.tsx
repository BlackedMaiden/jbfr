import { useEffect, useRef, useState } from 'react';
import { ASSET_VERSION, PROJECTS, Project, SITE_CONFIG } from '../data/portfolio';
import {
  playClick,
  playHover,
  playReveal,
  playScrub,
  playSelect,
  playTick,
  playWaveBurst,
  playWaveGather,
  setSoundEnabled,
  unlockAudio,
} from '../utils/sound';
import { LiveWaveState, WaveRevealOverlay } from './WaveRevealOverlay';
import { magneticHandlers } from '../utils/magnetic';

export interface TileFlipPayload {
  slug: string;
  imageSrc: string;
  rect: DOMRect;
  objectPosition?: string;
}

interface CreativeSpaceProps {
  skipIntro: boolean;
  isOutgoing?: boolean;
  onIntroComplete: () => void;
  onSelectFavicon: (slug: string) => void;
}

type GlobeFormation = 'sphere' | 'helix' | 'ring';

interface GlobeLogoNode {
  id: string;
  project: Project;
  ux: number;
  uy: number;
  uz: number;
  hx: number;
  hy: number;
  hz: number;
  rx: number;
  ry: number;
  rz: number;
  ringAngle: number;
  stagger: number;
}

// 16 evenly spaced points across 3 morphable 3D sculptures (Sphere, Helix, Orbital Ring)
const GLOBE_COUNT = 16;
const GLOBE_NODES: GlobeLogoNode[] = Array.from({ length: GLOBE_COUNT }, (_, i) => {
  const project = PROJECTS[i % PROJECTS.length];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const uy = 1 - ((i + 0.5) / GLOBE_COUNT) * 2;
  const ringR = Math.sqrt(Math.max(0, 1 - uy * uy));
  const theta = i * goldenAngle;

  // Architectural 2-turn helix
  const hAngle = i * 0.86;
  const hy = ((i / (GLOBE_COUNT - 1)) * 2 - 1) * 0.94;
  const hx = Math.cos(hAngle) * 0.86;
  const hz = Math.sin(hAngle) * 0.86;

  // Wide gently undulating orbital ring
  const rAngle = (i / GLOBE_COUNT) * Math.PI * 2;
  const rx = Math.cos(rAngle) * 1.18;
  const ry = Math.sin(rAngle * 2) * 0.16;
  const rz = Math.sin(rAngle) * 1.18;

  return {
    id: `${project.slug}-globe-${i}`,
    project,
    ux: Math.cos(theta) * ringR,
    uy,
    uz: Math.sin(theta) * ringR,
    hx,
    hy,
    hz,
    rx,
    ry,
    rz,
    ringAngle: rAngle,
    stagger: i / GLOBE_COUNT,
  };
});

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

// 3x3 row-major orthonormal rotation matrix helpers (enables true infinite 2D trackball drag)
type Mat3 = [number, number, number, number, number, number, number, number, number];

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function rotYMat(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function rotXMat(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

// Periodic Gram-Schmidt re-orthonormalization to prevent floating-point drift
function orthonormalize(m: Mat3): Mat3 {
  let x0 = m[0], x1 = m[1], x2 = m[2];
  const lx = Math.hypot(x0, x1, x2) || 1;
  x0 /= lx; x1 /= lx; x2 /= lx;

  let y0 = m[3], y1 = m[4], y2 = m[5];
  const dot = x0 * y0 + x1 * y1 + x2 * y2;
  y0 -= dot * x0; y1 -= dot * x1; y2 -= dot * x2;
  const ly = Math.hypot(y0, y1, y2) || 1;
  y0 /= ly; y1 /= ly; y2 /= ly;

  const z0 = x1 * y2 - x2 * y1;
  const z1 = x2 * y0 - x0 * y2;
  const z2 = x0 * y1 - x1 * y0;
  return [x0, x1, x2, y0, y1, y2, z0, z1, z2];
}

export function CreativeSpace({
  skipIntro,
  isOutgoing = false,
  onIntroComplete,
  onSelectFavicon,
}: CreativeSpaceProps) {
  const [settled, setSettled] = useState(skipIntro);
  const [formation, setFormation] = useState<GlobeFormation>('sphere');
  const [awaitingSound, setAwaitingSound] = useState(false);
  const [waveOrigin, setWaveOrigin] = useState<{
    x: number;
    y: number;
    mode: 'vertical' | 'center';
  } | null>(null);
  const [waveDone, setWaveDone] = useState(skipIntro);
  const [counter, setCounter] = useState(skipIntro ? 100 : 1);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const isOutgoingRef = useRef(isOutgoing);
  const pendingSoundRef = useRef(false);
  const waveStateRef = useRef<LiveWaveState>({
    active: false,
    ox: 0,
    oy: 0,
    arcX: 1,
    arcY: 1,
    radius: 0,
    energy: 0,
  });
  isOutgoingRef.current = isOutgoing;

  const fireWaveReveal = (origin?: { x: number; y: number; mode?: 'vertical' | 'center' }) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (origin) {
      setWaveOrigin({ x: origin.x, y: origin.y, mode: origin.mode ?? 'vertical' });
    } else {
      setWaveOrigin({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        mode: 'center',
      });
    }
  };

  const motionRef = useRef({
    // Initial gentle editorial tilt
    rotMat: mulMat3(rotXMat(0.22), rotYMat(0.45)),
    velY: 0,
    velX: 0,
    dragging: false,
    activePointerId: null as number | null,
    dragDist: 0,
    lastX: 0,
    lastY: 0,
    pointerX: 0,
    pointerY: 0,
    cursorX: 0,
    cursorY: 0,
    ringPhase: 0,
    bootProgress: skipIntro ? 1 : 0,
    bloomStartTime: skipIntro ? -9999 : 0,
    settled: skipIntro,
    frameCount: 0,
    orbitFactor: 1,
    hoveredId: null as string | null,
    nodeFocus: new Float32Array(GLOBE_COUNT).fill(1),
    formation: 'sphere' as GlobeFormation,
    curPos: new Float32Array(
      GLOBE_NODES.flatMap((n) => [n.ux, n.uy, n.uz]),
    ),
    holdStart: 0,
    holding: false,
    charge: 0,
    radialOffset: 0,
    radialVel: 0,
    lastChargeTick: 0,
    velSamples: [] as Array<{ vy: number; vx: number; t: number }>,
    introReleased: skipIntro,
  });

  const launchBloom = () => {
    setSettled(true);
    motionRef.current.settled = true;
    motionRef.current.bloomStartTime = performance.now();
    motionRef.current.velY = 0.044;
    motionRef.current.velX = 0.008;
    onIntroComplete();
    if (pendingSoundRef.current) {
      pendingSoundRef.current = false;
      playWaveBurst();
    }
  };

  const releaseIntro = (
    withSound: boolean,
    origin?: { x: number; y: number; mode?: 'vertical' | 'center' },
  ) => {
    if (motionRef.current.introReleased) return;
    motionRef.current.introReleased = true;
    motionRef.current.bootProgress = 1;
    setCounter(100);
    setSoundEnabled(withSound, true);
    setAwaitingSound(false);
    pendingSoundRef.current = withSound;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setWaveDone(true);
      launchBloom();
      return;
    }

    if (withSound) {
      unlockAudio();
      // Cohesive rising gather during the 0.22s pull, handing cleanly into playWaveBurst() on release
      playWaveGather();
    }
    fireWaveReveal(origin);
  };

  // Choreographed 001 -> 100 counter & optional sound gate before bloom
  useEffect(() => {
    if (skipIntro) {
      motionRef.current.bootProgress = 1;
      motionRef.current.settled = true;
      motionRef.current.bloomStartTime = -9999;
      return;
    }

    const duration = 1280;
    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      if (motionRef.current.introReleased) return;
      const raw = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(raw);
      motionRef.current.bootProgress = raw;
      setCounter(Math.max(1, Math.round(eased * 100)));

      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else if (!motionRef.current.introReleased) {
        setAwaitingSound(true);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [skipIntro, onIntroComplete]);

  // Allow Enter / Escape to answer the sound prompt quickly
  useEffect(() => {
    if (!awaitingSound) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        releaseIntro(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        releaseIntro(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [awaitingSound]);

  // 60fps 3D Fibonacci Sphere with infinite 2D trackball rotation
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const applyIncrementalRotation = (dYaw: number, dPitch: number) => {
      if (Math.abs(dYaw) < 1e-6 && Math.abs(dPitch) < 1e-6) return;
      // Premultiply in screen space: dragging up/down or left/right always turns naturally infinitely
      const delta = mulMat3(rotXMat(dPitch), rotYMat(dYaw));
      motionRef.current.rotMat = mulMat3(delta, motionRef.current.rotMat);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isOutgoingRef.current) return;
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        !motionRef.current.settled ||
        targetEl?.closest('.space-morph-bar') ||
        targetEl?.closest('.intro-sound-gate') ||
        targetEl?.closest('.intro-sound-backdrop')
      ) {
        return;
      }
      motionRef.current.dragging = true;
      motionRef.current.activePointerId = e.pointerId;
      motionRef.current.dragDist = 0;
      motionRef.current.lastX = e.clientX;
      motionRef.current.lastY = e.clientY;
      motionRef.current.velSamples = [];
      if (!targetEl?.closest('.space-card')) {
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      // Press-and-hold on empty stage charges gravity implosion
      if (motionRef.current.settled && !targetEl?.closest('.space-card')) {
        motionRef.current.holding = true;
        motionRef.current.holdStart = performance.now();
        motionRef.current.lastChargeTick = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isOutgoingRef.current) return;
      if (e.pointerType === 'mouse') {
        motionRef.current.pointerX = e.clientX;
        motionRef.current.pointerY = e.clientY;
      }
      if (
        motionRef.current.dragging &&
        motionRef.current.activePointerId === e.pointerId &&
        motionRef.current.settled
      ) {
        const dx = e.clientX - motionRef.current.lastX;
        const dy = e.clientY - motionRef.current.lastY;
        motionRef.current.dragDist += Math.hypot(dx, dy);
        if (motionRef.current.dragDist > 8) {
          motionRef.current.holding = false;
        }
        motionRef.current.lastX = e.clientX;
        motionRef.current.lastY = e.clientY;
        const sensitivity = e.pointerType === 'touch' ? 0.0072 : 0.0056;
        const dYaw = dx * sensitivity;
        const dPitch = -dy * sensitivity;
        const now = performance.now();
        motionRef.current.velSamples.push({ vy: dYaw, vx: dPitch, t: now });
        while (
          motionRef.current.velSamples.length > 1 &&
          now - motionRef.current.velSamples[0].t > 70
        ) {
          motionRef.current.velSamples.shift();
        }
        motionRef.current.velY = dYaw;
        motionRef.current.velX = dPitch;
        applyIncrementalRotation(dYaw, dPitch);
        const speed = Math.hypot(dx, dy) / 28;
        if (speed > 0.08) playScrub(speed);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (
        motionRef.current.activePointerId === null ||
        motionRef.current.activePointerId === e.pointerId
      ) {
        const st = motionRef.current;
        try {
          if (root.hasPointerCapture(e.pointerId)) {
            root.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        // Smooth recent velocity handoff (§5) so mobile touch lift never zeros out a flick
        if (st.dragging && st.velSamples.length > 0) {
          const now = performance.now();
          let sumY = 0;
          let sumX = 0;
          let wSum = 0;
          for (const s of st.velSamples) {
            if (now - s.t > 90) continue;
            const w = Math.max(0.2, 1 - (now - s.t) / 90);
            sumY += s.vy * w;
            sumX += s.vx * w;
            wSum += w;
          }
          if (wSum > 0) {
            st.velY = sumY / wSum;
            st.velX = sumX / wSum;
          }
        }
        st.velSamples = [];
        if (st.holding && st.charge > 0.14) {
          // Spring-burst back outward with rotational energy
          st.radialVel += 0.16 + st.charge * 0.22;
          st.velY += (Math.random() < 0.5 ? -1 : 1) * (0.025 + st.charge * 0.045);
          playReveal();
        }
        st.holding = false;
        st.dragging = false;
        st.activePointerId = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isOutgoingRef.current) return;
      e.preventDefault();
      if (!motionRef.current.settled) return;
      motionRef.current.velY += e.deltaX * 0.00042;
      motionRef.current.velX += -e.deltaY * 0.00042;
    };

    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    root.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let initializedFrame = false;
    let lastTileSize = -1;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      // Pause expensive 3D matrix projections & DOM writes while hidden underneath curtains
      if (isOutgoingRef.current && initializedFrame) return;
      initializedFrame = true;
      const st = motionRef.current;

      if (!st.settled) {
        const ringSpeed =
          st.bootProgress >= 1
            ? 0.014
            : 0.008 + easeInOutCubic(st.bootProgress) * 0.032;
        st.ringPhase += ringSpeed;
      } else {
        // Press-and-hold gravity implosion + elastic spring burst physics
        if (st.holding && now - st.holdStart > 190) {
          const nextCharge = Math.min(1, (now - st.holdStart - 190) / 820);
          st.charge += (nextCharge - st.charge) * 0.16;
          applyIncrementalRotation(0.004 + st.charge * 0.022, 0.0015 * st.charge);
          if (now - st.lastChargeTick > 115 - st.charge * 55) {
            st.lastChargeTick = now;
            playTick(0.85 + st.charge * 0.55, 0.34 + st.charge * 0.25);
          }
        } else {
          st.charge *= 0.82;
        }
        const targetOffset = -st.charge * 0.62;
        st.radialVel = (st.radialVel + (targetOffset - st.radialOffset) * 0.11) * 0.78;
        st.radialOffset += st.radialVel;

        if (!st.dragging) {
          const targetOrbit = st.hoveredId ? 0.25 : 1;
          st.orbitFactor += (targetOrbit - st.orbitFactor) * 0.08;
          applyIncrementalRotation(st.velY + 0.0024 * st.orbitFactor, st.velX);
          st.velY *= 0.945;
          st.velX *= 0.945;
        }
      }

      st.frameCount++;
      if (st.frameCount % 60 === 0) {
        st.rotMat = orthonormalize(st.rotMat);
      }

      if (st.hoveredId !== null && cursorRef.current) {
        st.cursorX += (st.pointerX - st.cursorX) * 0.25;
        st.cursorY += (st.pointerY - st.cursorY) * 0.25;
        cursorRef.current.style.transform = `translate3d(${st.cursorX + 16}px, ${st.cursorY - 16}px, 0)`;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCompact = vw < 640;
      const radius = isCompact
        ? Math.min(vw * 0.39, vh * 0.3, 220)
        : Math.min(vw * 0.31, vh * 0.34, 280);
      const tileSize = isCompact
        ? Math.max(44, Math.min(58, radius * 0.34))
        : Math.max(66, Math.min(90, radius * 0.33));
      const fov = 1100;
      const m = st.rotMat;

      const bloomElapsed = st.settled
        ? st.bloomStartTime < 0
          ? 10
          : (now - st.bloomStartTime) * 0.001
        : 0;

      const sizeChanged = tileSize !== lastTileSize;
      if (sizeChanged) lastTileSize = tileSize;

      for (let i = 0; i < GLOBE_NODES.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const n = GLOBE_NODES[i];

        const enterDelay = n.stagger * 0.32;
        const enterT = Math.max(0, Math.min(1, (st.bootProgress - enterDelay) / 0.45));
        const enterEase = easeOutQuart(enterT);

        const gather =
          st.bootProgress > 0.78 && !st.settled
            ? Math.sin(((st.bootProgress - 0.78) / 0.22) * Math.PI * 0.5) * 0.1
            : 0;
        const ringR = isCompact
          ? radius * (0.44 + enterEase * 0.56 - gather)
          : radius * (0.34 + enterEase * 0.52 - gather);
        const rAng = n.ringAngle + st.ringPhase;
        const ringX = Math.cos(rAng) * ringR;
        const ringY = Math.sin(rAng) * ringR;

        const bloomDelay = n.stagger * 0.22;
        const bloomRaw = st.settled
          ? Math.max(0, Math.min(1, (bloomElapsed - bloomDelay) / 0.95))
          : 0;
        const s = easeOutQuint(bloomRaw);
        const radialBreath = (1 + Math.sin(bloomRaw * Math.PI) * 0.08) * (1 + st.radialOffset);

        // Smooth staggered morph between Sphere, Helix, and Ring formations
        const tx =
          st.formation === 'helix' ? n.hx : st.formation === 'ring' ? n.rx : n.ux;
        const ty =
          st.formation === 'helix' ? n.hy : st.formation === 'ring' ? n.ry : n.uy;
        const tz =
          st.formation === 'helix' ? n.hz : st.formation === 'ring' ? n.rz : n.uz;
        const morphRate = 0.068 + (i % 4) * 0.014;
        const baseIdx = i * 3;
        st.curPos[baseIdx] += (tx - st.curPos[baseIdx]) * morphRate;
        st.curPos[baseIdx + 1] += (ty - st.curPos[baseIdx + 1]) * morphRate;
        st.curPos[baseIdx + 2] += (tz - st.curPos[baseIdx + 2]) * morphRate;

        const rx = st.curPos[baseIdx] * radius * radialBreath;
        const ry = st.curPos[baseIdx + 1] * radius * radialBreath;
        const rz = st.curPos[baseIdx + 2] * radius * radialBreath;

        const sx = m[0] * rx + m[1] * ry + m[2] * rz;
        const sy = m[3] * rx + m[4] * ry + m[5] * rz;
        const sz = m[6] * rx + m[7] * ry + m[8] * rz;

        const x = ringX + (sx - ringX) * s;
        const y = ringY + (sy - ringY) * s;
        const z = sz * s;

        const persp = fov / (fov - z);
        let screenX = x * persp;
        let screenY = y * persp;

        const depthNorm = (z / Math.max(1, radius) + 1) * 0.5;
        const sphereScale = (0.62 + depthNorm * 0.46) * persp;
        const ringScale = isCompact
          ? 0.44 + enterEase * 0.34
          : 0.48 + enterEase * 0.38;
        let scale = ringScale + (sphereScale - ringScale) * s;

        // Zero-lag analytical optical lens swell as the WaveReveal crest passes each 3D tile
        const wv = waveStateRef.current;
        if (wv.active && wv.energy > 0.005) {
          const lx = vw * 0.5 + screenX;
          const ly = vh * 0.5 + screenY;
          const dx = (lx - wv.ox) / wv.arcX;
          const dy = (ly - wv.oy) / wv.arcY;
          const dist = Math.hypot(dx, dy);
          const off = dist - wv.radius;
          const u = off / (off > 0 ? 30 : 68);
          const lift = Math.exp(-u * u) * wv.energy;
          if (lift > 0.002 && dist > 1) {
            screenX += (dx / dist) * wv.arcX * lift * 24;
            screenY += (dy / dist) * wv.arcY * lift * 24;
            scale *= 1 + lift * 0.18;
          }
        }

        const sphereOpacity =
          0.16 + Math.pow(Math.max(0, Math.min(1, depthNorm)), 1.4) * 0.84;
        const ringOpacity = enterEase * 0.94;
        const targetFocus =
          st.hoveredId === null ? 1 : st.hoveredId === n.id ? 1 : 0.42;
        st.nodeFocus[i] += (targetFocus - st.nodeFocus[i]) * 0.14;
        const opacity =
          (ringOpacity + (sphereOpacity - ringOpacity) * s) * st.nodeFocus[i];

        const isFront = depthNorm > 0.38;
        const tiltY = (x / Math.max(1, radius)) * 22 * s;
        const tiltX = -(y / Math.max(1, radius)) * 22 * s;

        if (sizeChanged) {
          el.style.width = `${tileSize}px`;
          el.style.height = `${tileSize}px`;
        }
        el.style.zIndex = String(1000 + Math.round(z * 10));
        el.style.opacity = String(opacity);
        el.style.pointerEvents = isFront && st.settled && bloomRaw > 0.7 ? 'auto' : 'none';
        el.style.transform = `translate3d(calc(-50% + ${screenX.toFixed(1)}px), calc(-50% + ${screenY.toFixed(1)}px), 0) perspective(900px) rotateY(${tiltY.toFixed(1)}deg) rotateX(${tiltX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      root.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      root.removeEventListener('wheel', onWheel);
    };
  }, []);

  useEffect(() => {
    if (!isOutgoing) return;
    motionRef.current.dragging = false;
    motionRef.current.activePointerId = null;
    motionRef.current.holding = false;
    motionRef.current.charge = 0;
    motionRef.current.hoveredId = null;
    setHoveredProject(null);
  }, [isOutgoing]);

  const handleCardClick = (project: Project) => {
    if (isOutgoing || motionRef.current.dragDist > 8) return;
    playClick();
    motionRef.current.hoveredId = null;
    setHoveredProject(null);
    onSelectFavicon(project.slug);
  };

  const isDarkCanvas = !settled && !waveOrigin;
  const isDarkChrome = !settled;

  return (
    <section
      ref={rootRef}
      className={`space-root ${isDarkChrome ? 'space-root--dark' : ''} ${isDarkCanvas ? 'space-root--dark-bg' : ''}`}
      aria-label="Favicons Globe"
    >
      <div className={`space-side-caption space-side-caption--left intro-mask ${settled ? 'is-settled' : ''}`}>
        <span className="intro-mask__inner">{SITE_CONFIG.fullName}</span>
      </div>
      <div className={`space-side-caption space-side-caption--right intro-mask ${settled ? 'is-settled' : ''}`}>
        <span className="intro-mask__inner">{SITE_CONFIG.tagline}</span>
      </div>
      <div className={`space-intro-whisper intro-mask ${settled ? 'is-settled' : ''}`}>
        <span className="intro-mask__inner">Web Systems &amp; Accountancy · Cebu</span>
      </div>
      <div className={`space-counter intro-mask ${settled || awaitingSound ? 'is-settled' : ''}`}>
        <span className="intro-mask__inner">{String(counter).padStart(3, '0')}</span>
      </div>

      {!settled && !waveOrigin && (
        <div
          className="intro-sound-backdrop"
          aria-hidden="true"
          onClick={(e) => {
            releaseIntro(true, { x: e.clientX, y: e.clientY, mode: 'center' });
          }}
        />
      )}

      {awaitingSound && (
        <div
          className="intro-sound-gate"
          role="group"
          aria-label="Choose audio preference"
        >
            <button
              type="button"
              className="ui-pill intro-sound-gate__yes"
              {...magneticHandlers()}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') playHover();
              }}
              onClick={(e) => {
                e.stopPropagation();
                const r = e.currentTarget.getBoundingClientRect();
                const x = e.clientX || r.left + r.width / 2;
                const y = e.clientY || r.top + r.height / 2;
                releaseIntro(true, { x, y });
              }}
            >
              With sound
            </button>
            <button
              type="button"
              className="intro-sound-gate__no"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') playHover();
              }}
              onClick={(e) => {
                e.stopPropagation();
                const r = e.currentTarget.getBoundingClientRect();
                const x = e.clientX || r.left + r.width / 2;
                const y = e.clientY || r.top + r.height / 2;
                releaseIntro(false, { x, y });
              }}
            >
            No sound
          </button>
        </div>
      )}

      {!waveDone && (
        <WaveRevealOverlay
          trigger={waveOrigin}
          stageRef={sceneRef}
          waveStateRef={waveStateRef}
          onRelease={launchBloom}
          onComplete={() => {
            setWaveOrigin(null);
            setWaveDone(true);
          }}
        />
      )}

      <div ref={sceneRef} className="space-scene">
        {GLOBE_NODES.map((node, i) => (
          <button
            key={node.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            type="button"
            className="space-card space-card--logo"
            aria-label={`Open ${node.project.title}`}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'mouse') return;
              playHover();
              motionRef.current.hoveredId = node.id;
              motionRef.current.pointerX = e.clientX;
              motionRef.current.pointerY = e.clientY;
              motionRef.current.cursorX = e.clientX;
              motionRef.current.cursorY = e.clientY;
              setHoveredProject(node.project);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'mouse') return;
              if (motionRef.current.hoveredId === node.id) {
                motionRef.current.hoveredId = null;
              }
              setHoveredProject(null);
            }}
            onClick={() => handleCardClick(node.project)}
          >
            <span
              className="space-card__inner"
              style={{ background: node.project.logoBg }}
            >
              <img
                src={`${node.project.logo}?v=${ASSET_VERSION}`}
                alt={`${node.project.title} logo`}
                className={
                  node.project.slug === 'hoot-pos' ? 'logo-img--padded' : 'logo-img--full'
                }
              />
              <svg
                className="squircle-stroke"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <path
                  d="M 46.04,0.5 L 53.96,0.5 C 95.36,0.5 99.5,4.64 99.5,46.04 L 99.5,53.96 C 99.5,95.36 95.36,99.5 53.96,99.5 L 46.04,99.5 C 4.64,99.5 0.5,95.36 0.5,53.96 L 0.5,46.04 C 0.5,4.64 4.64,0.5 46.04,0.5 Z"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
          </button>
        ))}
      </div>

      <div
        ref={cursorRef}
        className={`view-cursor ${hoveredProject && settled ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        {hoveredProject ? `View · ${hoveredProject.title}` : 'View'}
      </div>

      {settled && (
        <div className="space-morph-bar" role="group" aria-label="3D formation">
          {(['sphere', 'helix', 'ring'] as const).map((shape) => {
            const active = formation === shape;
            const label =
              shape === 'sphere' ? 'Sphere' : shape === 'helix' ? 'Helix' : 'Ring';
            return (
              <button
                key={shape}
                type="button"
                className={`ui-pill space-morph-btn ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') playHover();
                }}
                onClick={() => {
                  if (formation === shape) return;
                  playSelect();
                  setFormation(shape);
                  motionRef.current.formation = shape;
                  motionRef.current.velY += 0.022;
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
