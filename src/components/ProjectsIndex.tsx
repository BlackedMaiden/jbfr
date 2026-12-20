import { useEffect, useRef, useState } from 'react';
import { ASSET_VERSION, Project, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { TextReveal } from './TextReveal';
import { TileFlipPayload } from './CreativeSpace';
import { playClick, playHover } from '../utils/sound';

interface ProjectsIndexProps {
  projects: Project[];
  isOutgoing?: boolean;
  onSelectProject: (payload: TileFlipPayload) => void;
}

export function ProjectsIndex({
  projects,
  isOutgoing = false,
  onSelectProject,
}: ProjectsIndexProps) {
  const [hovered, setHovered] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const cursorPosRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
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
  }, []);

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
          <TextReveal
            immediate
            staggerMs={46}
            delayMs={30}
            lines={[
              [
                {
                  text: 'A Curated Selection of',
                  className: 'projects-intro__sans',
                },
                {
                  text: 'Web, Commerce & Digital Systems',
                  className: 'projects-intro__serif',
                },
              ],
            ]}
          />
        </div>

        <div className="projects-grid">
          {projects.map((project, idx) => (
            <button
              key={project.id}
              type="button"
              className="project-card"
              data-reveal="up"
              style={{ transitionDelay: `${60 + idx * 65}ms` }}
              onMouseEnter={(e) => {
                playHover();
                cursorPosRef.current = {
                  tx: e.clientX,
                  ty: e.clientY,
                  cx: e.clientX,
                  cy: e.clientY,
                };
                setHovered(true);
              }}
              onMouseLeave={() => setHovered(false)}
              onPointerDown={() => setHovered(false)}
              onClick={(e) => handleCardClick(project, e.currentTarget)}
            >
              <div
                className="project-card__media"
                style={{ background: project.matColor }}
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
          <p className="footer-copy">{SITE_CONFIG.copyright}</p>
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
