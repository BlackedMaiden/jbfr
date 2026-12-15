import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Project, ProjectImage, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';

interface ProjectDetailProps {
  project: Project;
  projects: Project[];
  onBack: () => void;
  onSelectProject: (slug: string) => void;
}

export function ProjectDetail({
  project,
  projects,
  onBack,
  onSelectProject,
}: ProjectDetailProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [lightbox, setLightbox] = useState<ProjectImage | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  const currentIdx = projects.findIndex((p) => p.slug === project.slug);
  const nextProject = projects[(currentIdx + 1) % projects.length];

  useEffect(() => {
    setInfoOpen(false);
    setLightbox(null);
  }, [project.slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) setLightbox(null);
        else if (infoOpen) setInfoOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, infoOpen]);

  useEffect(() => {
    if (!infoOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setInfoOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [infoOpen]);

  const [img0, img1, img2, img3, img4, img5] = project.images;
  const adminImages = project.adminImages ?? [];
  const ctaLabel = project.liveLabel ?? 'Visit Live Site ↗';

  return (
    <div className="detail-root">
      {/* Top-Left Icon Back Pill (always unobstructed) + Self-Expanding Project Info Drawer */}
      <div className="detail-top-left">
        <button
          type="button"
          className="ui-pill detail-back-btn"
          onClick={onBack}
          aria-label="Go back"
          title="Back"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M10.25 3.5L5.75 8L10.25 12.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <aside
          ref={drawerRef}
          className={`project-info-wrap ${infoOpen ? 'is-open' : ''}`}
          aria-label="Project information"
        >
          <button
            type="button"
            className="project-info-trigger"
            onClick={() => setInfoOpen((o) => !o)}
            aria-expanded={infoOpen}
          >
            {infoOpen ? 'Close' : 'Project Info'}
          </button>

          <div className="project-info-body">
            <div className="project-info__title">{project.title}</div>
            <div className="project-info__disc">{project.discipline}</div>

            <p className="project-info__summary">{project.summary}</p>

            <div className="project-info__credits-label">Credits</div>
            {project.credits.map((c) => (
              <div key={`${c.name}-${c.role}`} className="project-info__credit-row">
                {c.name}, {c.role}
              </div>
            ))}

            {project.liveUrl && (
              <div className="project-info__cta-group">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="project-info__live"
                >
                  {ctaLabel}
                </a>
                {project.availabilityNote && (
                  <span className="project-info__note">
                    {project.availabilityNote}
                  </span>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Silky Smooth Scroll + Viewport Progressive Blur Monograph */}
      <SmoothScrollStage
        resetKey={`project-${project.slug}`}
        disabled={Boolean(lightbox)}
      >
        <header className="detail-hero">
          <h1 className="detail-hero__title">{project.title}</h1>
          <p className="detail-hero__disc">{project.discipline}</p>
          {project.liveUrl && (
            <div className="detail-hero__action">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="ui-pill detail-hero__link"
              >
                {ctaLabel}
              </a>
              {project.availabilityNote && (
                <span className="detail-hero__note">
                  {project.availabilityNote}
                </span>
              )}
            </div>
          )}
        </header>

        {/* Lead Full-Bleed Landscape Spread */}
        <div
          id="detail-hero-media"
          className="detail-full-media"
          style={{ background: project.matColor }}
          onClick={() => setLightbox(img0)}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${img0.caption}`}
          onKeyDown={(e) => e.key === 'Enter' && setLightbox(img0)}
        >
          <img src={img0.src} alt={img0.alt} />
        </div>

        {/* First 2-Column Matted Editorial Spread */}
        <div className="detail-diptych">
          {[img1, img2].map((img) => (
            <div
              key={img.src}
              className="detail-mat-cell"
              style={{ background: project.matColor }}
              onClick={() => setLightbox(img)}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${img.caption}`}
              onKeyDown={(e) => e.key === 'Enter' && setLightbox(img)}
            >
              <div className="detail-mat-frame">
                <img src={img.src} alt={img.alt} />
              </div>
            </div>
          ))}
        </div>

        {/* Second Full-Bleed Landscape Spread */}
        <div
          className="detail-full-media"
          style={{ background: project.matColor }}
          onClick={() => setLightbox(img3)}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${img3.caption}`}
          onKeyDown={(e) => e.key === 'Enter' && setLightbox(img3)}
        >
          <img src={img3.src} alt={img3.alt} />
        </div>

        {/* Second 2-Column Matted Editorial Spread */}
        <div className="detail-diptych">
          {[img4, img5].map((img) => (
            <div
              key={img.src}
              className="detail-mat-cell"
              style={{ background: project.matColor }}
              onClick={() => setLightbox(img)}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${img.caption}`}
              onKeyDown={(e) => e.key === 'Enter' && setLightbox(img)}
            >
              <div className="detail-mat-frame">
                <img src={img.src} alt={img.alt} />
              </div>
            </div>
          ))}
        </div>

        {/* Optional Admin Portal Section (USC SBE Store) */}
        {adminImages.length > 0 && (
          <section className="detail-sub-section" aria-label="Admin Portal">
            <div className="detail-sub-header">
              <h2 className="detail-hero__title">Admin Portal</h2>
              <p className="detail-hero__disc">
                Order Fulfillment, Inventory &amp; Treasury Operations (Figures Redacted)
              </p>
            </div>

            <div className="detail-diptych">
              {adminImages.map((img) => (
                <div
                  key={img.src}
                  className="detail-mat-cell"
                  style={{ background: project.matColor }}
                  onClick={() => setLightbox(img)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${img.caption}`}
                  onKeyDown={(e) => e.key === 'Enter' && setLightbox(img)}
                >
                  <div className="detail-mat-frame">
                    <img src={img.src} alt={img.alt} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="editorial-footer">
          <button
            type="button"
            className="ui-pill next-link"
            onClick={() => onSelectProject(nextProject.slug)}
          >
            <span className="next-link__label">Next —</span>
            <span className="next-link__title">{nextProject.title}</span>
          </button>
          <p className="footer-copy">{SITE_CONFIG.copyright}</p>
        </footer>
      </SmoothScrollStage>

      {/* Gallery-White Frosted Lightbox (portaled to body above TopNav) */}
      {lightbox &&
        createPortal(
          <div
            className="lightbox"
            role="dialog"
            aria-modal="true"
            onClick={() => setLightbox(null)}
          >
            <img
              src={lightbox.src}
              alt={lightbox.alt}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
              <span>{lightbox.caption}</span>
              <button
                type="button"
                className="ui-pill lightbox__close"
                onClick={() => setLightbox(null)}
              >
                Close
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
