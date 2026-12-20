import { useEffect, useMemo, useRef, useState } from 'react';
import { ASSET_VERSION, Project, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { TileFlipPayload } from './CreativeSpace';
import { playClick, playHover, playTick } from '../utils/sound';
import { ChromaticTextReveal, TextReveal } from './BeuiPrimitives';

interface ProjectsIndexProps {
  projects: Project[];
  isOutgoing?: boolean;
  enterDelayMs?: number;
  onSelectProject: (payload: TileFlipPayload) => void;
}

export function ProjectsIndex({
  projects,
  isOutgoing = false,
  enterDelayMs = 80,
  onSelectProject,
}: ProjectsIndexProps) {
  const [hovered, setHovered] = useState(false);
  const [scrubState, setScrubState] = useState<Record<string, number>>({});
  const scrubIdxRef = useRef<Record<string, number>>({});
  const preloadedRef = useRef<Set<string>>(new Set());
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const cursorPosRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  const projectFrames = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const p of projects) {
      const seen = new Set<string>([p.cover]);
      const list = [p.cover];
      for (const img of p.images) {
        if (!seen.has(img.src) && list.length < 5) {
          seen.add(img.src);
          list.push(img.src);
        }
      }
      map[p.id] = list;
    }
    return map;
  }, [projects]);

  const preloadFrames = (projectId: string) => {
    if (preloadedRef.current.has(projectId)) return;
    preloadedRef.current.add(projectId);
    const frames = projectFrames[projectId] ?? [];
    for (let i = 1; i < frames.length; i++) {
      const img = new Image();
      img.src = `${frames[i].replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`;
    }
  };

  useEffect(() => {
    if (isOutgoing) return;
    const hasFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches;
    if (!hasFinePointer) return;

    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      cursorPosRef.current.tx = e.clientX;
      cursorPosRef.current.ty = e.clientY;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const p = cursorPosRef.current;
      p.cx += (p.tx - p.cx) * 0.3;
      p.cy += (p.ty - p.cy) * 0.3;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${p.cx + 16}px, ${p.cy - 16}px, 0)`;
      }
    };

    window.addEventListener('pointermove', onMove);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [isOutgoing]);

  const handleCardClick = (project: Project, btn: HTMLButtonElement) => {
    playClick();
    const mediaBox = btn.querySelector<HTMLElement>('.project-card__media');
    const rect = (mediaBox ?? btn).getBoundingClientRect();
    const frames = projectFrames[project.id] ?? [project.cover];
    const activeIdx = scrubState[project.id] ?? 0;
    const activeSrc = frames[activeIdx] ?? project.cover;
    setHovered(false);
    onSelectProject({
      slug: project.slug,
      imageSrc: activeSrc,
      rect,
      objectPosition:
        activeIdx === 0 ? (project.coverPosition ?? 'center top') : 'center top',
    });
  };

  return (
    <>
      <SmoothScrollStage
        resetKey="projects-index"
        rememberScroll
        disabled={isOutgoing}
      >
        <div className="projects-intro">
          <span className="projects-intro__sans">
            <TextReveal text="A Curated Selection of" delay={enterDelayMs} stagger={48} />{' '}
          </span>
          <ChromaticTextReveal
            className="projects-intro__serif"
            words={['Websites', 'Commerce', 'Retail ERP', 'Systems']}
            startDelayMs={enterDelayMs + 220}
            pauseMs={1500}
            paused={isOutgoing}
          />
        </div>

        <div className="projects-grid">
          {projects.map((project) => {
            const frames = projectFrames[project.id] ?? [project.cover];
            const activeIdx = scrubState[project.id] ?? 0;
            const activeSrc = frames[activeIdx] ?? project.cover;
            const isScrubbing = scrubState[project.id] !== undefined;

            return (
              <button
                key={project.id}
                type="button"
                className="project-card"
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  playHover();
                  preloadFrames(project.id);
                  cursorPosRef.current = {
                    tx: e.clientX,
                    ty: e.clientY,
                    cx: e.clientX,
                    cy: e.clientY,
                  };
                  setHovered(true);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType !== 'mouse' || frames.length <= 1) return;
                  const media = e.currentTarget.querySelector<HTMLElement>('.project-card__media');
                  if (!media) return;
                  const rect = media.getBoundingClientRect();
                  const pct = Math.max(
                    0,
                    Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)),
                  );
                  const nextIdx = Math.floor(pct * frames.length);
                  if (scrubIdxRef.current[project.id] !== nextIdx) {
                    scrubIdxRef.current[project.id] = nextIdx;
                    playTick(0.92 + nextIdx * 0.05, 0.36);
                    setScrubState((prev) => ({ ...prev, [project.id]: nextIdx }));
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  setHovered(false);
                  delete scrubIdxRef.current[project.id];
                  setScrubState((prev) => {
                    if (prev[project.id] === undefined) return prev;
                    const next = { ...prev };
                    delete next[project.id];
                    return next;
                  });
                }}
                onPointerDown={() => setHovered(false)}
                onClick={(e) => handleCardClick(project, e.currentTarget)}
              >
                <div
                  className="project-card__media"
                  style={{
                    background:
                      project.slug === 'hoot-pos' && activeIdx === 0
                        ? '#ffffff'
                        : project.matColor,
                  }}
                >
                  {project.badge && (
                    <span className="project-card__badge">{project.badge}</span>
                  )}
                  <picture>
                    <source
                      srcSet={`${activeSrc.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                      type="image/avif"
                    />
                    <img
                      src={`${activeSrc}?v=${ASSET_VERSION}`}
                      alt={project.images[0].alt}
                      className="project-card__img"
                      decoding="sync"
                      style={
                        activeIdx === 0 && project.coverPosition
                          ? { objectPosition: project.coverPosition }
                          : undefined
                      }
                    />
                  </picture>
                  {frames.length > 1 && (
                    <span
                      className={`project-card__scrub ${isScrubbing ? 'is-active' : ''}`}
                      aria-hidden="true"
                    >
                      {frames.map((src, fIdx) => (
                        <span
                          key={src}
                          className={`project-card__scrub-seg ${fIdx === activeIdx ? 'is-on' : ''}`}
                        />
                      ))}
                    </span>
                  )}
                </div>

                <div className="project-card__meta">
                  <span className="project-card__title">{project.title}</span>
                  <span className="project-card__disc">{project.cardDesc}</span>
                </div>
              </button>
            );
          })}
        </div>

        <footer className="editorial-footer">
          <p className="footer-copy">
            jbfr ©2026 ·{' '}
            <button
              type="button"
              className="sacre-bleu-trigger"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                window.dispatchEvent(
                  new CustomEvent('jbfr-toggle-bleu', {
                    detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
                  }),
                );
              }}
            >
              {SITE_CONFIG.tagline}
            </button>
          </p>
        </footer>
      </SmoothScrollStage>

      <div
        ref={cursorRef}
        className={`view-cursor ${hovered ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        View
      </div>
    </>
  );
}
