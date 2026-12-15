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

  const leadImage = project.images[0];
  const restImages = project.images.slice(1);
  const sections = project.sections ?? [];
  const ctaLabel = project.liveLabel ?? 'Visit Live Site ↗';

  // Group remaining standard images into alternating diptychs (2) and full-bleed (1)
  const galleryBlocks: Array<{ type: 'diptych' | 'full'; items: ProjectImage[] }> = [];
  let cursor = 0;
  let wantDiptych = true;
  while (cursor < restImages.length) {
    if (wantDiptych && cursor + 1 < restImages.length) {
      galleryBlocks.push({
        type: 'diptych',
        items: [restImages[cursor], restImages[cursor + 1]],
      });
      cursor += 2;
    } else {
      galleryBlocks.push({ type: 'full', items: [restImages[cursor]] });
      cursor += 1;
    }
    wantDiptych = !wantDiptych;
  }

  return (
    <div className="detail-root">
      {/* Top-Left Icon-Only Back Pill (always top-left on both desktop & mobile, never blocked) */}
      <button
        type="button"
        className="ui-pill detail-back-btn"
        onClick={onBack}
        aria-label="Go back"
        title="Back"
      >
        <svg
          width="15"
          height="15"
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

      {/* Self-Expanding Project Info Drawer (top-left beside Back on desktop; bottom-center on mobile) */}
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

      {/* Silky Smooth Scroll + Viewport Light-Bending Glass Monograph */}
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
          onClick={() => setLightbox(leadImage)}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${leadImage.caption}`}
          onKeyDown={(e) => e.key === 'Enter' && setLightbox(leadImage)}
        >
          <img src={leadImage.src} alt={leadImage.alt} />
        </div>

        {/* Standard Editorial Gallery Blocks */}
        {galleryBlocks.map((block, bIdx) =>
          block.type === 'diptych' ? (
            <div key={`block-${bIdx}`} className="detail-diptych">
              {block.items.map((img) => (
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
                    <img src={img.src} alt={img.alt} loading="lazy" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              key={`block-${bIdx}`}
              className="detail-full-media"
              style={{ background: project.matColor }}
              onClick={() => setLightbox(block.items[0])}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${block.items[0].caption}`}
              onKeyDown={(e) => e.key === 'Enter' && setLightbox(block.items[0])}
            >
              <img
                src={block.items[0].src}
                alt={block.items[0].alt}
                loading="lazy"
              />
            </div>
          ),
        )}

        {/* Structured Module / Portal Sections (Hoot POS 30 Tabs & Subtabs, SBE Admin, CROSSCOURT CMS & Cashier) */}
        {sections.map((section, sIdx) => (
          <section
            key={section.title}
            className="detail-sub-section"
            aria-label={section.title}
          >
            <div className="detail-sub-header">
              <span className="detail-sub-num">
                {String(sIdx + 1).padStart(2, '0')}
              </span>
              <h2 className="detail-hero__title">{section.title}</h2>
              <p className="detail-hero__disc">{section.subtitle}</p>
            </div>

            <div className="detail-diptych detail-diptych--annotated">
              {section.items.map((img) => (
                <article
                  key={img.src}
                  className="detail-annotated-card"
                  style={{ background: project.matColor }}
                >
                  <div
                    className="detail-mat-frame detail-mat-frame--clickable"
                    onClick={() => setLightbox(img)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${img.caption}`}
                    onKeyDown={(e) => e.key === 'Enter' && setLightbox(img)}
                  >
                    <img src={img.src} alt={img.alt} loading="lazy" />
                  </div>
                  <div className="detail-annotated-meta">
                    <h3 className="detail-annotated-title">{img.caption}</h3>
                    {img.description && (
                      <p className="detail-annotated-desc">{img.description}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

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
              <div className="lightbox__text">
                <span className="lightbox__title">{lightbox.caption}</span>
                {lightbox.description && (
                  <span className="lightbox__desc">{lightbox.description}</span>
                )}
              </div>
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
