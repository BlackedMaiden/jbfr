import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Project, ProjectImage, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';

interface ProjectDetailProps {
  project: Project;
  projects: Project[];
  isOutgoing?: boolean;
  onBack: () => void;
  onSelectProject: (slug: string) => void;
}

function handleCardKeyDown(e: React.KeyboardEvent, onOpen: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onOpen();
  }
}

function groupAlternatingBlocks(
  items: ProjectImage[],
  startWithFull: boolean,
): Array<{ type: 'diptych' | 'full'; items: ProjectImage[] }> {
  const blocks: Array<{ type: 'diptych' | 'full'; items: ProjectImage[] }> = [];
  let cursor = 0;
  let wantFull = startWithFull;
  while (cursor < items.length) {
    if (!wantFull && cursor + 1 < items.length) {
      blocks.push({ type: 'diptych', items: [items[cursor], items[cursor + 1]] });
      cursor += 2;
    } else {
      blocks.push({ type: 'full', items: [items[cursor]] });
      cursor += 1;
    }
    wantFull = !wantFull;
  }
  return blocks;
}

export function ProjectDetail({
  project,
  projects,
  isOutgoing = false,
  onBack,
  onSelectProject,
}: ProjectDetailProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [lightboxClosing, setLightboxClosing] = useState(false);
  const [lightboxDir, setLightboxDir] = useState<'open' | 'next' | 'prev' | 'instant'>('open');
  const [activeTab, setActiveTab] = useState<number | 'all'>(0);
  const [tabSwitchTick, setTabSwitchTick] = useState(0);
  const drawerRef = useRef<HTMLElement | null>(null);
  const tabsWrapRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const selectTab = (tab: number | 'all') => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setTabSwitchTick((t) => t + 1);
  };

  const selectTabFromBottom = (tab: number | 'all') => {
    selectTab(tab);
    if (tabsWrapRef.current) {
      window.dispatchEvent(
        new CustomEvent('smooth-scroll-to', {
          detail: Math.max(0, tabsWrapRef.current.offsetTop - 52),
        }),
      );
    }
  };

  const currentIdx = projects.findIndex((p) => p.slug === project.slug);
  const nextProject = projects[(currentIdx + 1) % projects.length];
  const sections = project.sections ?? [];
  const hasTabs = Boolean(project.sectionTabs && sections.length > 1);

  const allImages = useMemo<ProjectImage[]>(
    () => [...project.images, ...sections.flatMap((s) => s.items)],
    [project.images, sections],
  );

  const openLightbox = (img: ProjectImage) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const idx = allImages.findIndex((item) => item.src === img.src);
    setLightboxClosing(false);
    setLightboxDir('open');
    setLightboxIdx(idx >= 0 ? idx : 0);
  };

  const closeLightbox = () => {
    if (lightboxIdx === null || lightboxClosing) return;
    setLightboxClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setLightboxIdx(null);
      setLightboxClosing(false);
      closeTimerRef.current = null;
    }, 180);
  };

  const stepLightbox = (delta: 1 | -1, viaKeyboard = false) => {
    if (lightboxIdx === null || allImages.length <= 1) return;
    setLightboxDir(viaKeyboard ? 'instant' : delta > 0 ? 'next' : 'prev');
    setLightboxIdx((i) =>
      i === null ? null : (i + delta + allImages.length) % allImages.length,
    );
  };

  const lightbox = lightboxIdx !== null ? (allImages[lightboxIdx] ?? null) : null;

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setInfoOpen(false);
    setLightboxClosing(false);
    setLightboxIdx(null);
    setActiveTab(0);
    setTabSwitchTick(0);
  }, [project.slug]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isOutgoing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIdx !== null) closeLightbox();
        else if (infoOpen) setInfoOpen(false);
      } else if (lightboxIdx !== null && allImages.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepLightbox(1, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepLightbox(-1, true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOutgoing, lightboxIdx, lightboxClosing, infoOpen, allImages.length]);

  // Preload 1-ahead and 1-behind lightbox screenshots so flipping feels instantaneous
  useEffect(() => {
    if (lightboxIdx === null || allImages.length <= 1) return;
    const nextSrc = allImages[(lightboxIdx + 1) % allImages.length]?.src;
    const prevSrc =
      allImages[(lightboxIdx - 1 + allImages.length) % allImages.length]?.src;
    if (nextSrc) {
      const img = new Image();
      img.src = nextSrc;
    }
    if (prevSrc && prevSrc !== nextSrc) {
      const img = new Image();
      img.src = prevSrc;
    }
  }, [lightboxIdx, allImages]);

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
  const ctaLabel = project.liveLabel ?? 'Visit Live Site';
  const totalSectionItems = sections.reduce((sum, s) => sum + s.items.length, 0);

  const visibleSections = hasTabs
    ? activeTab === 'all'
      ? sections.map((section, idx) => ({ section, idx }))
      : sections[activeTab]
        ? [{ section: sections[activeTab], idx: activeTab }]
        : []
    : sections.map((section, idx) => ({ section, idx }));

  // Group remaining standard images into alternating diptychs (2) and full-bleed (1)
  const galleryBlocks = groupAlternatingBlocks(restImages, false);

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

          <div className="project-info__credits">
            <div className="project-info__credits-label">Credits</div>
            {project.credits.map((c) => (
              <div key={`${c.name}-${c.role}`} className="project-info__credit-row">
                {c.name}, {c.role}
              </div>
            ))}
          </div>

          {project.liveUrl && (
            <div className="project-info__cta-group">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="project-info__live"
              >
                <span>{ctaLabel}</span>
                <svg
                  className="ext-icon"
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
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
        disabled={isOutgoing || Boolean(lightbox)}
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
                <span>{ctaLabel}</span>
                <svg
                  className="ext-icon"
                  width="12"
                  height="12"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                    stroke="currentColor"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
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
          style={{
            background:
              project.slug === 'hoot-pos'
                ? '#ffffff'
                : project.slug === 'crosscourt'
                  ? '#fbf9f5'
                  : project.matColor,
          }}
          onClick={() => openLightbox(leadImage)}
          role="button"
          tabIndex={0}
          aria-label={`Inspect ${leadImage.caption}`}
          onKeyDown={(e) => handleCardKeyDown(e, () => openLightbox(leadImage))}
        >
          <img
            src={leadImage.src}
            alt={leadImage.alt}
            style={
              project.coverPosition && leadImage.src === project.cover
                ? { objectPosition: project.coverPosition }
                : undefined
            }
          />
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
                  onClick={() => openLightbox(img)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${img.caption}`}
                  onKeyDown={(e) => handleCardKeyDown(e, () => openLightbox(img))}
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
              onClick={() => openLightbox(block.items[0])}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${block.items[0].caption}`}
              onKeyDown={(e) => handleCardKeyDown(e, () => openLightbox(block.items[0]))}
            >
              <img
                src={block.items[0].src}
                alt={block.items[0].alt}
                loading="lazy"
              />
            </div>
          ),
        )}

        {/* Unified .ui-pill Module Segmented Tabs (for deep multi-module suites like Hoot POS) */}
        {hasTabs && (
          <div ref={tabsWrapRef} className="detail-tabs-wrap">
            <div
              className="detail-section-tabs"
              role="tablist"
              aria-label={`${project.title} modules`}
            >
              {sections.map((section, idx) => {
                const isActive = activeTab === idx;
                return (
                  <button
                    key={section.title}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`ui-pill detail-tab-pill ${isActive ? 'is-active' : ''}`}
                    onClick={() => selectTab(idx)}
                  >
                    <span className="detail-tab-pill__label">{section.title}</span>
                    <sup className="detail-tab-pill__count">
                      {section.items.length}
                    </sup>
                  </button>
                );
              })}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`ui-pill detail-tab-pill ${activeTab === 'all' ? 'is-active' : ''}`}
                onClick={() => selectTab('all')}
              >
                <span className="detail-tab-pill__label">All</span>
                <sup className="detail-tab-pill__count">{totalSectionItems}</sup>
              </button>
            </div>
          </div>
        )}

        {/* Structured Module / Portal Sections (Hoot POS Modules, SBE Admin, CROSSCOURT CMS & Cashier) */}
        {visibleSections.map(({ section, idx: sIdx }) => {
          const sectionBlocks = groupAlternatingBlocks(
            section.items,
            section.items.length > 2,
          );
          return (
            <section
              key={`${section.title}-${tabSwitchTick}`}
              className={`detail-sub-section ${hasTabs ? 'detail-sub-section--tabbed' : ''} ${
                hasTabs && tabSwitchTick > 0 ? 'detail-sub-section--enter' : ''
              }`}
              aria-label={section.title}
            >
              <div className="detail-sub-header">
                <span className="detail-sub-num">
                  {String(sIdx + 1).padStart(2, '0')}
                </span>
                <h2 className="detail-hero__title">{section.title}</h2>
                <p className="detail-hero__disc">{section.subtitle}</p>
              </div>

              {sectionBlocks.map((block, bIdx) =>
                block.type === 'diptych' ? (
                  <div key={`${section.title}-b-${bIdx}`} className="detail-diptych">
                    {block.items.map((img) => (
                      <div
                        key={img.src}
                        className="detail-mat-cell"
                        style={{ background: project.matColor }}
                        onClick={() => openLightbox(img)}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect ${img.caption}`}
                        onKeyDown={(e) => handleCardKeyDown(e, () => openLightbox(img))}
                      >
                        <div className="detail-mat-frame detail-mat-frame--clickable">
                          <img src={img.src} alt={img.alt} loading="lazy" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    key={`${section.title}-b-${bIdx}`}
                    className="detail-full-media"
                    style={{ background: project.matColor }}
                    onClick={() => openLightbox(block.items[0])}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${block.items[0].caption}`}
                    onKeyDown={(e) =>
                      handleCardKeyDown(e, () => openLightbox(block.items[0]))
                    }
                  >
                    <img
                      src={block.items[0].src}
                      alt={block.items[0].alt}
                      loading="lazy"
                    />
                  </div>
                ),
              )}

              {/* Clean sequential module switcher at the foot of a single active tab */}
              {hasTabs && activeTab !== 'all' && (
                <div className="detail-tab-next-bar">
                  {sections.map((sec, idx) => (
                    <button
                      key={sec.title}
                      type="button"
                      className={`ui-pill detail-tab-pill ${activeTab === idx ? 'is-active' : ''}`}
                      onClick={() => selectTabFromBottom(idx)}
                    >
                      <span className="detail-tab-pill__label">{sec.title}</span>
                      <sup className="detail-tab-pill__count">{sec.items.length}</sup>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}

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

      {/* Gallery-White Frosted Lightbox with Stationary Grid Controls */}
      {lightbox &&
        lightboxIdx !== null &&
        createPortal(
          <div
            className={`lightbox ${lightboxClosing ? 'is-closing' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.caption}
            onClick={closeLightbox}
            onTouchStart={(e) => {
              if (e.touches.length === 1) {
                touchStartRef.current = {
                  x: e.touches[0].clientX,
                  y: e.touches[0].clientY,
                };
              }
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              touchStartRef.current = null;
              if (!start || e.changedTouches.length === 0) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                stepLightbox(dx < 0 ? 1 : -1);
              } else if (dy > 72 && dy > Math.abs(dx) * 1.35) {
                closeLightbox();
              }
            }}
          >
            <div className="lightbox__stage">
              <figure
                key={lightbox.src}
                className={`lightbox__figure lightbox__figure--${lightboxDir}`}
                onClick={(e) => e.stopPropagation()}
              >
                <img src={lightbox.src} alt={lightbox.alt} />
                <figcaption className="lightbox__text">
                  <span className="lightbox__title">{lightbox.caption}</span>
                  {lightbox.description && (
                    <span className="lightbox__desc">{lightbox.description}</span>
                  )}
                </figcaption>
              </figure>
            </div>

            <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
              <div className="lightbox__slot-left">
                {allImages.length > 1 && (
                  <div className="lightbox__nav">
                    <button
                      type="button"
                      className="ui-pill lightbox__arrow"
                      aria-label="Previous screen"
                      onClick={() => stepLightbox(-1)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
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
                    <span className="lightbox__counter">
                      {String(lightboxIdx + 1).padStart(2, '0')} /{' '}
                      {String(allImages.length).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      className="ui-pill lightbox__arrow"
                      aria-label="Next screen"
                      onClick={() => stepLightbox(1)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M5.75 3.5L10.25 8L5.75 12.5"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                )}
              </div>

              <div className="lightbox__slot-right">
                <button
                  type="button"
                  className="ui-pill lightbox__close"
                  onClick={closeLightbox}
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
