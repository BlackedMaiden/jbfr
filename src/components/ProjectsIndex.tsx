import { useEffect, useRef, useState } from 'react';
import { ASSET_VERSION, Project, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { TileFlipPayload } from './CreativeSpace';
import { playClick, playHover } from '../utils/sound';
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
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const cursorPosRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    if (isOutgoing || !hovered) return;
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
  }, [isOutgoing, hovered]);

  const handleCardClick = (project: Project, btn: HTMLButtonElement) => {
    playClick();
    const mediaBox = btn.querySelector<HTMLElement>('.project-card__media');
    const rect = (mediaBox ?? btn).getBoundingClientRect();
    setHovered(false);
    onSelectProject({
      slug: project.slug,
      imageSrc: project.cover,
      rect,
      objectPosition: project.coverPosition ?? 'center top',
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
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              className="project-card"
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                playHover();
                cursorPosRef.current = {
                  tx: e.clientX,
                  ty: e.clientY,
                  cx: e.clientX,
                  cy: e.clientY,
                };
                if (cursorRef.current) {
                  cursorRef.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY - 16}px, 0)`;
                }
                setHovered(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                setHovered(false);
              }}
              onPointerDown={() => setHovered(false)}
              onClick={(e) => handleCardClick(project, e.currentTarget)}
            >
              <div
                className="project-card__media"
                style={{
                  background:
                    project.slug === 'hoot-pos' ? '#ffffff' : project.matColor,
                }}
              >
                {project.badge && (
                  <span className="project-card__badge">{project.badge}</span>
                )}
                <picture>
                  <source
                    srcSet={`${project.cover.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                    type="image/avif"
                  />
                  <img
                    src={`${project.cover}?v=${ASSET_VERSION}`}
                    alt={project.images[0].alt}
                    className="project-card__img"
                    decoding="sync"
                    style={
                      project.coverPosition
                        ? { objectPosition: project.coverPosition }
                        : undefined
                    }
                  />
                </picture>
              </div>

              <div className="project-card__meta">
                <span className="project-card__title">{project.title}</span>
                <span className="project-card__disc">{project.cardDesc}</span>
              </div>
            </button>
          ))}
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
