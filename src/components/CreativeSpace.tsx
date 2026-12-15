import { useEffect, useRef, useState } from 'react';
import { PROJECTS, Project, SITE_CONFIG } from '../data/portfolio';

export interface TileFlipPayload {
  slug: string;
  imageSrc: string;
  rect: DOMRect;
}

interface CreativeSpaceProps {
  skipIntro: boolean;
  onIntroComplete: () => void;
  onSelectTile: (payload: TileFlipPayload) => void;
}

interface GlobeLogoNode {
  id: string;
  project: Project;
  ux: number;
  uy: number;
  uz: number;
  ringAngle: number;
  stagger: number;
}

// 15 evenly spaced points on a unit Fibonacci sphere (5 high-res logos per project)
const GLOBE_COUNT = 15;
const GLOBE_NODES: GlobeLogoNode[] = Array.from({ length: GLOBE_COUNT }, (_, i) => {
  const project = PROJECTS[i % PROJECTS.length];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const uy = 1 - ((i + 0.5) / GLOBE_COUNT) * 2;
  const ringR = Math.sqrt(Math.max(0, 1 - uy * uy));
  const theta = i * goldenAngle;
  return {
    id: `${project.slug}-globe-${i}`,
    project,
    ux: Math.cos(theta) * ringR,
    uy,
    uz: Math.sin(theta) * ringR,
    ringAngle: (i / GLOBE_COUNT) * Math.PI * 2,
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

export function CreativeSpace({
  skipIntro,
  onIntroComplete,
  onSelectTile,
}: CreativeSpaceProps) {
  const [settled, setSettled] = useState(skipIntro);
  const [counter, setCounter] = useState(skipIntro ? 100 : 1);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const motionRef = useRef({
    rotY: 0.45,
    rotX: 0.22,
    velY: 0,
    velX: 0,
    dragging: false,
    dragDist: 0,
    lastX: 0,
    lastY: 0,
    pointerX: 0,
    pointerY: 0,
    cursorX: 0,
    cursorY: 0,
    ringPhase: 0,
    bootProgress: skipIntro ? 1 : 0, // 0..1 during 000->100
    bloomStartTime: skipIntro ? -9999 : 0,
    settled: skipIntro,
  });

  // Choreographed 000 -> 100 counter & bloom trigger
  useEffect(() => {
    if (skipIntro) {
      motionRef.current.bootProgress = 1;
      motionRef.current.settled = true;
      motionRef.current.bloomStartTime = -9999;
      return;
    }

    const duration = 1850;
    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      const eased = easeInOutCubic(raw);
      motionRef.current.bootProgress = raw;
      setCounter(Math.max(1, Math.round(eased * 100)));

      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setSettled(true);
        motionRef.current.settled = true;
        motionRef.current.bloomStartTime = now;
        // Carry ring momentum smoothly into the 3D sphere spin
        motionRef.current.velY = 0.036;
        motionRef.current.velX = 0.006;
        onIntroComplete();
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [skipIntro, onIntroComplete]);

  // 60fps 3D Fibonacci Sphere with smooth 0->100 ring entrance & staggered bloom
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onPointerDown = (e: PointerEvent) => {
      motionRef.current.dragging = true;
      motionRef.current.dragDist = 0;
      motionRef.current.lastX = e.clientX;
      motionRef.current.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      motionRef.current.pointerX = e.clientX;
      motionRef.current.pointerY = e.clientY;
      if (motionRef.current.dragging && motionRef.current.settled) {
        const dx = e.clientX - motionRef.current.lastX;
        const dy = e.clientY - motionRef.current.lastY;
        motionRef.current.dragDist += Math.hypot(dx, dy);
        motionRef.current.lastX = e.clientX;
        motionRef.current.lastY = e.clientY;
        motionRef.current.velY = dx * 0.0055;
        motionRef.current.velX = -dy * 0.0045;
        motionRef.current.rotY += motionRef.current.velY;
        motionRef.current.rotX = Math.max(
          -1.05,
          Math.min(1.05, motionRef.current.rotX + motionRef.current.velX),
        );
      }
    };

    const onPointerUp = () => {
      motionRef.current.dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!motionRef.current.settled) return;
      motionRef.current.velY += (e.deltaY + e.deltaX) * 0.00042;
      motionRef.current.velX += e.deltaY * 0.0001;
    };

    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    root.addEventListener('wheel', onWheel, { passive: false });

    const rotatePoint = (
      x: number,
      y: number,
      z: number,
      cosY: number,
      sinY: number,
      cosX: number,
      sinX: number,
    ) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      return { x: x1, y: y2, z: z2 };
    };

    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const st = motionRef.current;

      // Accelerate ring spin gently as counter builds from 0 -> 100
      if (!st.settled) {
        const ringSpeed = 0.008 + easeInOutCubic(st.bootProgress) * 0.032;
        st.ringPhase += ringSpeed;
      } else if (!st.dragging) {
        st.rotY += st.velY + 0.0028;
        st.rotX += st.velX;
        st.rotX = Math.max(-1.05, Math.min(1.05, st.rotX));
        st.velY *= 0.945;
        st.velX *= 0.92;
      }

      st.cursorX += (st.pointerX - st.cursorX) * 0.25;
      st.cursorY += (st.pointerY - st.cursorY) * 0.25;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${st.cursorX + 16}px, ${st.cursorY - 16}px, 0)`;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const radius = Math.min(vw * 0.29, vh * 0.34, 275);
      const tileSize = Math.max(70, Math.min(96, radius * 0.35));
      const fov = 1100;

      const cosY = Math.cos(st.rotY);
      const sinY = Math.sin(st.rotY);
      const cosX = Math.cos(st.rotX);
      const sinX = Math.sin(st.rotX);

      const bloomElapsed = st.settled
        ? st.bloomStartTime < 0
          ? 10
          : (now - st.bloomStartTime) * 0.001
        : 0;

      for (let i = 0; i < GLOBE_NODES.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const n = GLOBE_NODES[i];

        // 1. Staggered 0 -> 100 ring entrance (emerges from center into glowing orbital halo)
        const enterDelay = n.stagger * 0.32;
        const enterT = Math.max(0, Math.min(1, (st.bootProgress - enterDelay) / 0.45));
        const enterEase = easeOutQuart(enterT);

        // Ring breathes slightly inward right before blooming at 100
        const gather =
          st.bootProgress > 0.78 && !st.settled
            ? Math.sin(((st.bootProgress - 0.78) / 0.22) * Math.PI * 0.5) * 0.12
            : 0;
        const ringR = radius * (0.28 + enterEase * 0.48 - gather);
        const rAng = n.ringAngle + st.ringPhase;
        const ringX = Math.cos(rAng) * ringR;
        const ringY = Math.sin(rAng) * ringR;

        // 2. Staggered bloom from halo ring -> 3D Fibonacci sphere
        const bloomDelay = n.stagger * 0.22;
        const bloomRaw = st.settled
          ? Math.max(0, Math.min(1, (bloomElapsed - bloomDelay) / 0.95))
          : 0;
        const s = easeOutQuint(bloomRaw);
        // Subtle radial breath overshoot during bloom
        const radialBreath = 1 + Math.sin(bloomRaw * Math.PI) * 0.1;

        const sp = rotatePoint(
          n.ux * radius * radialBreath,
          n.uy * radius * radialBreath,
          n.uz * radius * radialBreath,
          cosY,
          sinY,
          cosX,
          sinX,
        );

        const x = ringX + (sp.x - ringX) * s;
        const y = ringY + (sp.y - ringY) * s;
        const z = sp.z * s;

        const persp = fov / (fov - z);
        const screenX = x * persp;
        const screenY = y * persp;

        const depthNorm = (z / Math.max(1, radius) + 1) * 0.5;
        const sphereScale = (0.64 + depthNorm * 0.46) * persp;
        const ringScale = 0.45 + enterEase * 0.38;
        const scale = ringScale + (sphereScale - ringScale) * s;

        const sphereOpacity =
          0.16 + Math.pow(Math.max(0, Math.min(1, depthNorm)), 1.35) * 0.84;
        const ringOpacity = enterEase * 0.92;
        const opacity = ringOpacity + (sphereOpacity - ringOpacity) * s;

        const isFront = depthNorm > 0.38;
        const tiltY = (x / Math.max(1, radius)) * 28 * s;
        const tiltX = -(y / Math.max(1, radius)) * 28 * s;

        el.style.width = `${tileSize}px`;
        el.style.height = `${tileSize}px`;
        el.style.zIndex = String(Math.round(depthNorm * 100));
        el.style.opacity = String(opacity);
        el.style.pointerEvents = isFront && st.settled && bloomRaw > 0.7 ? 'auto' : 'none';
        el.style.transform = `translate3d(calc(-50% + ${screenX.toFixed(1)}px), calc(-50% + ${screenY.toFixed(1)}px), 0) rotateY(${tiltY.toFixed(1)}deg) rotateX(${tiltX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      root.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      root.removeEventListener('wheel', onWheel);
    };
  }, []);

  const handleCardClick = (project: Project, el: HTMLButtonElement) => {
    if (motionRef.current.dragDist > 8) return;
    const rect = el.getBoundingClientRect();
    setHoveredProject(null);
    onSelectTile({ slug: project.slug, imageSrc: project.cover, rect });
  };

  return (
    <section ref={rootRef} className="space-root" aria-label="Creative Space Globe">
      {/* 001 -> 100 Intro Side Captions & Counter (jbfr works glides via TopNav) */}
      <div className={`space-side-caption space-side-caption--left ${settled ? 'is-settled' : ''}`}>
        {SITE_CONFIG.fullName}
      </div>
      <div className={`space-side-caption space-side-caption--right ${settled ? 'is-settled' : ''}`}>
        {SITE_CONFIG.tagline}
      </div>
      <div className={`space-counter ${settled ? 'is-settled' : ''}`}>
        {String(counter).padStart(3, '0')}
      </div>

      {/* High-Res Logo Tiles Suspended in a 3D Sphere */}
      <div className="space-scene">
        {GLOBE_NODES.map((node, i) => (
          <button
            key={node.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            type="button"
            className="space-card space-card--logo"
            style={{ background: node.project.logoBg }}
            aria-label={`Open ${node.project.title}`}
            onMouseEnter={(e) => {
              motionRef.current.pointerX = e.clientX;
              motionRef.current.pointerY = e.clientY;
              motionRef.current.cursorX = e.clientX;
              motionRef.current.cursorY = e.clientY;
              setHoveredProject(node.project);
            }}
            onMouseLeave={() => setHoveredProject(null)}
            onClick={(e) => handleCardClick(node.project, e.currentTarget)}
          >
            <img
              src={node.project.logo}
              alt={`${node.project.title} logo`}
              className={
                node.project.slug === 'hoot-pos' ? 'logo-img--padded' : 'logo-img--full'
              }
            />
          </button>
        ))}
      </div>

      {/* Floating Frosted Cursor Pill */}
      <div
        ref={cursorRef}
        className={`view-cursor ${hoveredProject && settled ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        {hoveredProject ? `View · ${hoveredProject.title}` : 'View'}
      </div>
    </section>
  );
}
