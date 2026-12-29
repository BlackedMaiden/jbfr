import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ASSET_VERSION, Project, ProjectImage, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { playClose, playHover, playOpen, playSwipe } from '../utils/sound';
import { magneticHandlers } from '../utils/magnetic';
import { TextReveal } from './BeuiPrimitives';

interface ProjectDetailProps {
  project: Project;
  projects: Project[];
  isOutgoing?: boolean;
  enterDelayMs?: number;
  transitionClass?: string;
  onBack: () => void;
  onSelectProject: (slug: string) => void;
}

function handleCardKeyDown(e: React.KeyboardEvent, onOpen: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onOpen();
  }
}

// Apple WWDC 2018 Designing Fluid Interfaces: exponential momentum projection
function projectMomentum(velocityPxPerSec: number, decel = 0.992): number {
  return ((velocityPxPerSec / 1000) * decel) / (1 - decel);
}

// Apple progressive rubber-band damping past a soft boundary
function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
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
  enterDelayMs = 80,
  transitionClass = '',
  onBack,
  onSelectProject,
}: ProjectDetailProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [lightboxClosing, setLightboxClosing] = useState(false);
  const [lightboxDir, setLightboxDir] = useState<'open' | 'next' | 'prev'>('open');
  const drawerRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressPillRef = useRef<HTMLDivElement | null>(null);
  const progressNumRef = useRef<HTMLSpanElement | null>(null);
  const progressFillRef = useRef<HTMLSpanElement | null>(null);
  const [drawerHeight, setDrawerHeight] = useState<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const swipeResetTimersRef = useRef<number[]>([]);
  const lightboxElRef = useRef<HTMLDivElement | null>(null);
  const lightboxFigureRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    axis: 'none' | 'x' | 'y';
    dragged: boolean;
    samples: Array<{ x: number; y: number; t: number }>;
  } | null>(null);
  const suppressBackdropClickRef = useRef(false);

  const clearSwipeResetTimers = () => {
    for (const id of swipeResetTimersRef.current) window.clearTimeout(id);
    swipeResetTimersRef.current = [];
  };

  const resetLightboxSwipeStyles = (animateBack: boolean) => {
    clearSwipeResetTimers();
    const fig = lightboxFigureRef.current;
    const bg = lightboxElRef.current;
    if (fig) {
      fig.style.transition = animateBack
        ? 'transform 0.34s var(--ease-expo), opacity 0.28s var(--ease-out)'
        : '';
      fig.style.transform = animateBack ? 'translate3d(0, 0, 0) scale(1)' : '';
      fig.style.opacity = '';
      if (animateBack) {
        const tid = window.setTimeout(() => {
          if (lightboxFigureRef.current === fig && !touchStartRef.current) {
            fig.style.transition = '';
            fig.style.transform = '';
          }
        }, 360);
        swipeResetTimersRef.current.push(tid);
      }
    }
    if (bg) {
      bg.style.transition = animateBack ? 'background-color 0.28s var(--ease-out)' : '';
      bg.style.backgroundColor = '';
      if (animateBack) {
        const tid = window.setTimeout(() => {
          if (lightboxElRef.current === bg && !touchStartRef.current) {
            bg.style.transition = '';
          }
        }, 300);
        swipeResetTimersRef.current.push(tid);
      }
    }
  };

  const currentIdx = projects.findIndex((p) => p.slug === project.slug);
  const nextIdx = (currentIdx + 1) % projects.length;
  const nextProject = projects[nextIdx];
  const sections = project.sections ?? [];

  const allImages = useMemo<ProjectImage[]>(
    () => [...project.images, ...sections.flatMap((s) => s.items)],
    [project.images, sections],
  );

  const openLightbox = (img: ProjectImage) => {
    playOpen();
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
    playClose();
    setLightboxClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setLightboxIdx(null);
      setLightboxClosing(false);
      closeTimerRef.current = null;
    }, 300);
  };

  const stepLightbox = (delta: 1 | -1) => {
    if (lightboxIdx === null || allImages.length <= 1) return;
    playSwipe(delta);
    resetLightboxSwipeStyles(false);
    setLightboxDir(delta > 0 ? 'next' : 'prev');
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
    clearSwipeResetTimers();
    touchStartRef.current = null;
    setInfoOpen(false);
    setLightboxClosing(false);
    setLightboxIdx(null);
  }, [project.slug]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      clearSwipeResetTimers();
    };
  }, []);

  useEffect(() => {
    if (isOutgoing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIdx !== null) {
          e.preventDefault();
          closeLightbox();
        } else if (infoOpen) {
          e.preventDefault();
          playClose();
          setInfoOpen(false);
        }
      } else if (lightboxIdx !== null && allImages.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepLightbox(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepLightbox(-1);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOutgoing, lightboxIdx, lightboxClosing, infoOpen, allImages.length]);

  // Close overlays immediately when this detail layer is demoted underneath an incoming curtain
  useEffect(() => {
    if (!isOutgoing) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    clearSwipeResetTimers();
    touchStartRef.current = null;
    setInfoOpen(false);
    setLightboxClosing(false);
    setLightboxIdx(null);
  }, [isOutgoing]);

  // Preload 1-ahead and 1-behind lightbox screenshots (exact AVIF + cache-busting query)
  useEffect(() => {
    if (lightboxIdx === null || allImages.length <= 1) return;
    const toAvifUrl = (src: string) =>
      `${src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`;
    const nextSrc = allImages[(lightboxIdx + 1) % allImages.length]?.src;
    const prevSrc =
      allImages[(lightboxIdx - 1 + allImages.length) % allImages.length]?.src;
    if (nextSrc) {
      const img = new Image();
      img.src = toAvifUrl(nextSrc);
    }
    if (prevSrc && prevSrc !== nextSrc) {
      const img = new Image();
      img.src = toAvifUrl(prevSrc);
    }
  }, [lightboxIdx, allImages]);

  const measureDrawerHeight = useCallback(() => {
    const bodyEl = bodyRef.current;
    if (!bodyEl) return;
    const isMobile = window.innerWidth <= 900;
    const maxH = window.innerHeight - (isMobile ? 88 : 56);
    const triggerOpenH = window.innerWidth <= 380 ? 32 : isMobile ? 36 : 29;
    setDrawerHeight(Math.min(maxH, triggerOpenH + Math.ceil(bodyEl.scrollHeight)));
  }, []);

  useLayoutEffect(() => {
    measureDrawerHeight();
  }, [project.slug, measureDrawerHeight]);

  useEffect(() => {
    const bodyEl = bodyRef.current;
    if (!bodyEl) return;
    const ro = new ResizeObserver(() => measureDrawerHeight());
    ro.observe(bodyEl);
    window.addEventListener('resize', measureDrawerHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureDrawerHeight);
    };
  }, [measureDrawerHeight]);

  useEffect(() => {
    if (!infoOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        playClose();
        setInfoOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [infoOpen]);

  // Single-clock scroll-scrubbed inner-frame parallax + floating frame progress counter
  useEffect(() => {
    if (isOutgoing) return;
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const frames = Array.from(
      root.querySelectorAll<HTMLElement>('[data-parallax-frame]'),
    );
    const frameImgs = frames.map((f) =>
      f.dataset.parallaxFrame === 'static'
        ? null
        : f.querySelector<HTMLImageElement>('img'),
    );
    const totalFrames = frames.length;
    let lastFrameNum = 1;
    let hasScrolled = false;

    const update = (scrollY: number, maxScrollHint?: number) => {
      if (scrollY > 1) hasScrolled = true;
      // Skip expensive getBoundingClientRect() reflows at mount / during 1st-click FLIP
      if (!hasScrolled) return;

      const vh = window.innerHeight || 900;
      const maxScroll =
        typeof maxScrollHint === 'number'
          ? Math.max(1, maxScrollHint)
          : Math.max(1, document.documentElement.scrollHeight - vh);
      const pct = Math.max(0, Math.min(1, scrollY / maxScroll));

      // Update floating reading progress pill directly on DOM (zero React re-renders)
      const pill = progressPillRef.current;
      if (pill) {
        pill.classList.toggle('is-visible', scrollY > 180);
      }
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }

      let nearestIdx = 0;
      let nearestDist = Infinity;

      for (let i = 0; i < totalFrames; i++) {
        const frame = frames[i];
        const rect = frame.getBoundingClientRect();
        const centerDist = Math.abs(rect.top + rect.height * 0.5 - vh * 0.5);
        if (centerDist < nearestDist) {
          nearestDist = centerDist;
          nearestIdx = i;
        }

        if (prefersReduced) continue;
        const img = frameImgs[i];
        if (!img) continue;

        if (rect.bottom < -60 || rect.top > vh + 60) continue;
        const norm = Math.max(
          -1,
          Math.min(1, ((rect.top + rect.height * 0.5) / vh - 0.5) * 2),
        );
        const shift = -norm * 4.2;
        img.style.transform = `translate3d(0, ${shift.toFixed(2)}%, 0) scale(1.09)`;
      }

      const frameNum = nearestIdx + 1;
      if (frameNum !== lastFrameNum && progressNumRef.current) {
        lastFrameNum = frameNum;
        progressNumRef.current.textContent = `${String(frameNum).padStart(2, '0')} / ${String(totalFrames).padStart(2, '0')}`;
      }
    };

    const onScrollFrame = (e: Event) => {
      const { y, maxScroll } = (
        e as CustomEvent<{ y: number; velocity: number; maxScroll?: number }>
      ).detail;
      update(y, maxScroll);
    };

    update(0);
    window.addEventListener('smooth-scroll-frame', onScrollFrame);
    return () => {
      window.removeEventListener('smooth-scroll-frame', onScrollFrame);
      for (const img of frameImgs) {
        if (img) img.style.transform = '';
      }
    };
  }, [isOutgoing, project.slug]);

  const leadImage = project.images[0];
  const restImages = project.images.slice(1);
  const ctaLabel = project.liveLabel ?? 'Visit Live Site';

  // Group remaining standard images into alternating diptychs (2) and full-bleed (1)
  const galleryBlocks = groupAlternatingBlocks(restImages, false);

  return (
    <div ref={rootRef} className="detail-root">
      {/* Portaled above .edge-blur--transition (z-index 895) so Back & Project Info stay razor-sharp mid-transition */}
      {createPortal(
          <div
            className={`detail-chrome-portal ${
              isOutgoing ? 'detail-chrome-portal--exit' : transitionClass
            }`}
            aria-hidden={isOutgoing || undefined}
          >
            {/* Top-Left Icon-Only Back Pill (always top-left on both desktop & mobile, never blocked) */}
            <button
              type="button"
              className="ui-pill detail-back-btn"
              {...magneticHandlers(0.14, 2.5)}
              onClick={() => {
                onBack();
              }}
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
              style={
                infoOpen && drawerHeight !== null
                  ? { height: `${drawerHeight}px` }
                  : undefined
              }
              aria-label="Project information"
            >
        <button
          type="button"
          className="project-info-trigger"
          onClick={() => {
            measureDrawerHeight();
            if (infoOpen) playClose();
            else playOpen();
            setInfoOpen((o) => !o);
          }}
          aria-expanded={infoOpen}
          aria-label={infoOpen ? 'Close project information' : 'Project Info'}
        >
          <span className="project-info-trigger__idle" aria-hidden={infoOpen}>
            Project Info
          </span>
          <span className="project-info-trigger__close" aria-hidden={!infoOpen}>
            Close
          </span>
        </button>

        <div ref={bodyRef} className="project-info-body">
          <div className="project-info__title">{project.title}</div>
          <div className="project-info__disc">{project.discipline}</div>

          <p className="project-info__summary">{project.summary}</p>
          {project.footnote && (
            <p className="project-info__footnote">{project.footnote}</p>
          )}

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
          </div>,
          document.body,
        )}

      {/* Silky Smooth Scroll + Viewport Light-Bending Glass Monograph */}
      <SmoothScrollStage
        resetKey={`project-${project.slug}`}
        disabled={isOutgoing || Boolean(lightbox)}
      >
        <header className="detail-hero">
          <h1 className="detail-hero__title">
            <TextReveal
              key={project.slug}
              text={project.title}
              delay={enterDelayMs}
              stagger={48}
            />
          </h1>
          <p className="detail-hero__disc">{project.discipline}</p>
          {project.liveUrl && (
            <div className="detail-hero__action">
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="ui-pill detail-hero__link"
                {...magneticHandlers()}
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
          data-parallax-frame="static"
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
          <picture>
            <source
              srcSet={`${leadImage.src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
              type="image/avif"
            />
            <img
              src={`${leadImage.src}?v=${ASSET_VERSION}`}
              alt={leadImage.alt}
              decoding="sync"
              style={
                project.coverPosition && leadImage.src === project.cover
                  ? { objectPosition: project.coverPosition }
                  : undefined
              }
            />
          </picture>
        </div>

        {/* Editorial Monograph Overview Ledger */}
        <section className="detail-ledger" data-reveal="up" aria-label="Project overview">
          <dl className="detail-ledger__specs">
            <div className="detail-ledger__row">
              <dt>Year</dt>
              <dd>{project.year}</dd>
            </div>
            <div className="detail-ledger__row">
              <dt>Scope</dt>
              <dd>{project.discipline}</dd>
            </div>
            {project.credits.map((c) => (
              <div key={`${c.name}-${c.role}`} className="detail-ledger__row">
                <dt>{c.role}</dt>
                <dd>{c.name}</dd>
              </div>
            ))}
          </dl>
          <div className="detail-ledger__body">
            <p className="detail-ledger__summary">{project.valueProp}</p>
            {project.footnote && (
              <p className="detail-ledger__footnote">{project.footnote}</p>
            )}
          </div>
        </section>

        {/* Standard Editorial Gallery Blocks */}
        {galleryBlocks.map((block, bIdx) =>
          block.type === 'diptych' ? (
            <div key={`block-${bIdx}`} className="detail-diptych">
              {block.items.map((img, cIdx) => (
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
                  <div
                    className="detail-mat-frame"
                    data-reveal="media"
                    data-parallax-frame=""
                    style={cIdx === 1 ? { transitionDelay: '90ms' } : undefined}
                  >
                    <picture>
                      <source
                        srcSet={`${img.src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                        type="image/avif"
                      />
                      <img src={`${img.src}?v=${ASSET_VERSION}`} alt={img.alt} loading="lazy" />
                    </picture>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              key={`block-${bIdx}`}
              className="detail-full-media"
              data-reveal="media"
              data-parallax-frame=""
              style={{ background: project.matColor }}
              onClick={() => openLightbox(block.items[0])}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${block.items[0].caption}`}
              onKeyDown={(e) => handleCardKeyDown(e, () => openLightbox(block.items[0]))}
            >
              <picture>
                <source
                  srcSet={`${block.items[0].src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                  type="image/avif"
                />
                <img
                  src={`${block.items[0].src}?v=${ASSET_VERSION}`}
                  alt={block.items[0].alt}
                  loading="lazy"
                />
              </picture>
            </div>
          ),
        )}

        {/* Structured Portal Sections (SBE Admin, CROSSCOURT CMS & Cashier) */}
        {sections.map((section, sIdx) => {
          const sectionBlocks = groupAlternatingBlocks(
            section.items,
            section.items.length > 2,
          );
          return (
            <section
              key={section.title}
              className="detail-sub-section"
              aria-label={section.title}
            >
              <div className="detail-sub-header" data-reveal="up">
                <span className="detail-sub-num">
                  {String(sIdx + 1).padStart(2, '0')}
                </span>
                <h2 className="detail-hero__title">{section.title}</h2>
                <p className="detail-hero__disc">{section.subtitle}</p>
              </div>

              {sectionBlocks.map((block, bIdx) =>
                block.type === 'diptych' ? (
                  <div key={`${section.title}-b-${bIdx}`} className="detail-diptych">
                    {block.items.map((img, cIdx) => (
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
                        <div
                          className="detail-mat-frame"
                          data-reveal="media"
                          data-parallax-frame=""
                          style={cIdx === 1 ? { transitionDelay: '90ms' } : undefined}
                        >
                          <picture>
                            <source
                              srcSet={`${img.src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                              type="image/avif"
                            />
                            <img src={`${img.src}?v=${ASSET_VERSION}`} alt={img.alt} loading="lazy" />
                          </picture>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    key={`${section.title}-b-${bIdx}`}
                    className="detail-full-media"
                    data-reveal="media"
                    data-parallax-frame=""
                    style={{ background: project.matColor }}
                    onClick={() => openLightbox(block.items[0])}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${block.items[0].caption}`}
                    onKeyDown={(e) =>
                      handleCardKeyDown(e, () => openLightbox(block.items[0]))
                    }
                  >
                    <picture>
                      <source
                        srcSet={`${block.items[0].src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                        type="image/avif"
                      />
                      <img
                        src={`${block.items[0].src}?v=${ASSET_VERSION}`}
                        alt={block.items[0].alt}
                        loading="lazy"
                      />
                    </picture>
                  </div>
                ),
              )}
            </section>
          );
        })}

        {/* Full-Bleed Next Project Curtain Footer */}
        <section className="next-curtain-wrap" data-reveal="up" aria-label="Next project">
          <button
            type="button"
            className="next-curtain"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') playHover();
            }}
            onClick={() => onSelectProject(nextProject.slug)}
          >
            <div className="next-curtain__head">
              <span className="next-curtain__kicker">
                Next Project · {String(nextIdx + 1).padStart(2, '0')}
              </span>
              <span className="next-curtain__title-row">
                <span className="next-curtain__title">{nextProject.title}</span>
                <svg
                  className="next-curtain__arrow"
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 12H19M19 12L13 6M19 12L13 18"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="next-curtain__disc">{nextProject.discipline}</span>
            </div>

            <div
              className="next-curtain__preview"
              style={{
                background:
                  nextProject.slug === 'hoot-pos' ? '#ffffff' : nextProject.matColor,
              }}
            >
              <picture>
                <source
                  srcSet={`${nextProject.cover.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                  type="image/avif"
                />
                <img
                  src={`${nextProject.cover}?v=${ASSET_VERSION}`}
                  alt=""
                  loading="lazy"
                  style={
                    nextProject.coverPosition
                      ? { objectPosition: nextProject.coverPosition }
                      : undefined
                  }
                />
              </picture>
            </div>
          </button>
        </section>

        <footer className="editorial-footer editorial-footer--compact">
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

      {/* Quiet Floating Frame Counter & Scroll Progress Pill */}
      {!isOutgoing &&
        !lightbox &&
        allImages.length > 1 &&
        createPortal(
          <div
            ref={progressPillRef}
            className="ui-pill detail-progress-pill"
            aria-hidden="true"
          >
            <span ref={progressNumRef} className="detail-progress-pill__num">
              01 / {String(allImages.length).padStart(2, '0')}
            </span>
            <span className="detail-progress-pill__track">
              <span
                ref={progressFillRef}
                className="detail-progress-pill__fill"
              />
            </span>
          </div>,
          document.body,
        )}

      {/* Gallery-White Frosted Lightbox with Stationary Grid Controls */}
      {!isOutgoing &&
        lightbox &&
        lightboxIdx !== null &&
        createPortal(
          <div
            ref={lightboxElRef}
            className={`lightbox ${lightboxClosing ? 'is-closing' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.caption}
            onClick={() => {
              if (suppressBackdropClickRef.current) {
                suppressBackdropClickRef.current = false;
                return;
              }
              closeLightbox();
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              if ((e.target as HTMLElement | null)?.closest('.lightbox__bar')) return;

              // Interruptible close (§3): grabbing a closing lightbox catches it smoothly
              if (lightboxClosing) {
                if (closeTimerRef.current !== null) {
                  window.clearTimeout(closeTimerRef.current);
                  closeTimerRef.current = null;
                }
                setLightboxClosing(false);
              }

              clearSwipeResetTimers();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              const now = performance.now();
              touchStartRef.current = {
                pointerId: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                axis: 'none',
                dragged: false,
                samples: [{ x: e.clientX, y: e.clientY, t: now }],
              };
            }}
            onPointerMove={(e) => {
              const start = touchStartRef.current;
              if (!start || start.pointerId !== e.pointerId) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              const now = performance.now();
              start.samples.push({ x: e.clientX, y: e.clientY, t: now });
              while (start.samples.length > 1 && now - start.samples[0].t > 85) {
                start.samples.shift();
              }

              if (start.axis === 'none' && Math.hypot(dx, dy) > 8) {
                start.dragged = true;
                start.axis = Math.abs(dx) > Math.abs(dy) * 1.1 ? 'x' : 'y';
              }

              const fig = lightboxFigureRef.current;
              const bg = lightboxElRef.current;
              if (!fig || start.axis === 'none') return;

              if (start.axis === 'x') {
                const moveX =
                  allImages.length > 1
                    ? dx * 0.92
                    : rubberband(dx, window.innerWidth * 0.5, 0.55);
                fig.style.transition = 'none';
                fig.style.transform = `translate3d(${moveX.toFixed(1)}px, 0, 0)`;
                fig.style.opacity = String(Math.max(0.45, 1 - Math.abs(moveX) / 520));
              } else if (start.axis === 'y') {
                if (dy >= 0) {
                  const scale = Math.max(0.86, 1 - dy / 900);
                  fig.style.transition = 'none';
                  fig.style.transform = `translate3d(0, ${(dy * 0.92).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
                  if (bg) {
                    const alpha = 0.94 * Math.max(0.28, 1 - dy / 420);
                    const rgb =
                      document.documentElement.dataset.theme === 'bleu'
                        ? '0, 47, 167'
                        : '255, 255, 255';
                    bg.style.transition = 'none';
                    bg.style.backgroundColor = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                  }
                } else {
                  // Upward soft rubber-band resistance (§9) instead of hard stop
                  const rb = rubberband(dy, window.innerHeight * 0.5, 0.55);
                  fig.style.transition = 'none';
                  fig.style.transform = `translate3d(0, ${rb.toFixed(1)}px, 0)`;
                }
              }
            }}
            onPointerUp={(e) => {
              const start = touchStartRef.current;
              if (!start || start.pointerId !== e.pointerId) return;
              touchStartRef.current = null;
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }

              if (start.dragged) {
                suppressBackdropClickRef.current = true;
                window.setTimeout(() => {
                  suppressBackdropClickRef.current = false;
                }, 40);
              }

              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              const first = start.samples[0];
              const last = start.samples[start.samples.length - 1];
              const dt = Math.max(12, last.t - first.t);
              const vx = ((last.x - first.x) / dt) * 1000;
              const vy = ((last.y - first.y) / dt) * 1000;

              if (
                start.axis === 'x' &&
                allImages.length > 1 &&
                Math.abs(dx + projectMomentum(vx, 0.99)) > 72
              ) {
                const projectedDir = dx + projectMomentum(vx, 0.99);
                resetLightboxSwipeStyles(false);
                stepLightbox(projectedDir < 0 ? 1 : -1);
              } else if (
                start.axis === 'y' &&
                dy > 14 &&
                dy + projectMomentum(vy, 0.992) > 110
              ) {
                const fig = lightboxFigureRef.current;
                const bg = lightboxElRef.current;
                if (fig) {
                  fig.style.transition =
                    'transform 0.28s var(--ease-out), opacity 0.24s var(--ease-out)';
                  fig.style.transform = `translate3d(0, ${(dy + Math.min(260, Math.max(120, vy * 0.14))).toFixed(1)}px, 0) scale(0.84)`;
                  fig.style.opacity = '0';
                }
                if (bg) {
                  bg.style.transition = 'opacity 0.26s var(--ease-out)';
                }
                closeLightbox();
              } else if (start.axis !== 'none') {
                resetLightboxSwipeStyles(true);
              }
            }}
            onPointerCancel={(e) => {
              const start = touchStartRef.current;
              if (!start || start.pointerId !== e.pointerId) return;
              touchStartRef.current = null;
              if (start.axis !== 'none') resetLightboxSwipeStyles(true);
            }}
          >
            <div className="lightbox__stage">
              <figure
                ref={lightboxFigureRef}
                key={lightbox.src}
                className={`lightbox__figure lightbox__figure--${lightboxDir}`}
                onClick={(e) => e.stopPropagation()}
              >
                <picture>
                  <source
                    srcSet={`${lightbox.src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                    type="image/avif"
                  />
                  <img
                    src={`${lightbox.src}?v=${ASSET_VERSION}`}
                    alt={lightbox.alt}
                    draggable={false}
                  />
                </picture>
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
