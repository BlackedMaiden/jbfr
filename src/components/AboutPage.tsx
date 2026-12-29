import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ABOUT_CV, ASSET_VERSION, PROJECTS, Project, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { playClick, playHover } from '../utils/sound';
import { magneticHandlers } from '../utils/magnetic';
import { BouncyAccordion, CopyMorphButton, TextReveal } from './BeuiPrimitives';

interface AboutPageProps {
  isOutgoing?: boolean;
  enterDelayMs?: number;
  onSelectProject: (slug: string) => void;
}

function formatCebuTime(): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return '';
  }
}

function ElasticCurveDivider({
  bg,
  fill,
  disabled = false,
}: {
  bg: string;
  fill: string;
  disabled?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    if (disabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let curBend = -40;
    let bendVel = 0;
    let lastWritten = NaN;
    let velOffset = 0;
    let rafId = 0;

    // Subtle damped harmonic spring so fast scrolls rebound softly into rest
    const stiffness = 0.085;
    const damping = 0.72;
    let posProgress = 0;

    const readProgress = () => {
      if (!wrapRef.current) return;
      const top = wrapRef.current.getBoundingClientRect().top;
      const vh = window.innerHeight || 900;
      posProgress = Math.max(0, Math.min(1, 1 - top / (vh * 0.65)));
    };

    const tick = () => {
      velOffset *= 0.86;

      const baseBend = -48 + posProgress * 188;
      const targetBend = Math.max(
        -90,
        Math.min(144, baseBend + velOffset * (1 - posProgress * 0.85)),
      );

      bendVel = (bendVel + (targetBend - curBend) * stiffness) * damping;
      curBend += bendVel;

      if (
        pathRef.current &&
        (Math.abs(curBend - lastWritten) > 0.06 || Math.abs(bendVel) > 0.06)
      ) {
        lastWritten = curBend;
        pathRef.current.setAttribute(
          'd',
          `M 0 140 Q 720 ${curBend.toFixed(2)} 1440 140 L 1440 162 L 0 162 Z`,
        );
      }

      if (
        Math.abs(targetBend - curBend) > 0.08 ||
        Math.abs(bendVel) > 0.05 ||
        Math.abs(velOffset) > 0.08
      ) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onFrame = (e: Event) => {
      const vel = (e as CustomEvent<{ y: number; velocity: number }>).detail.velocity;
      velOffset = Math.max(-55, Math.min(55, -vel * 0.35));
      readProgress();
      wake();
    };

    const onResize = () => {
      readProgress();
      wake();
    };

    readProgress();
    wake();
    window.addEventListener('smooth-scroll-frame', onFrame);
    window.addEventListener('resize', onResize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('smooth-scroll-frame', onFrame);
      window.removeEventListener('resize', onResize);
    };
  }, [disabled]);

  return (
    <div ref={wrapRef} className="about-curve" style={{ background: bg }} aria-hidden="true">
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="about-curve__svg"
      >
        <path
          ref={pathRef}
          d="M 0 140 Q 720 -48 1440 140 L 1440 162 L 0 162 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}

export function AboutPage({
  isOutgoing = false,
  enterDelayMs = 80,
  onSelectProject,
}: AboutPageProps) {
  const [cebuTime, setCebuTime] = useState<string>(() => formatCebuTime());
  const [hoveredProj, setHoveredProj] = useState<Project | null>(null);
  const inquiriesRef = useRef<HTMLElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewPosRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    const id = window.setInterval(() => setCebuTime(formatCebuTime()), 30_000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (isOutgoing) {
      setHoveredProj(null);
      return;
    }
    if (!hoveredProj) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;

    let rafId = 0;
    const onMove = (e: PointerEvent) => {
      previewPosRef.current.tx = e.clientX;
      previewPosRef.current.ty = e.clientY;
    };
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const p = previewPosRef.current;
      p.cx += (p.tx - p.cx) * 0.22;
      p.cy += (p.ty - p.cy) * 0.22;
      if (previewRef.current) {
        const vw = window.innerWidth || 1280;
        const clampedX = Math.min(vw - 240, p.cx + 26);
        const clampedY = Math.max(56, Math.min(window.innerHeight - 168, p.cy - 76));
        previewRef.current.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener('pointermove', onMove);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [hoveredProj, isOutgoing]);

  const scrollToInquiries = () => {
    const el = inquiriesRef.current;
    if (!el) return;
    playClick();
    const content = el.closest<HTMLElement>('.smooth-content');
    const y = content
      ? el.getBoundingClientRect().top - content.getBoundingClientRect().top
      : el.offsetTop;
    window.dispatchEvent(
      new CustomEvent('smooth-scroll-to', {
        detail: Math.max(0, y - 72),
      }),
    );
  };

  return (
    <SmoothScrollStage resetKey="about-page" disabled={isOutgoing}>
      <div className="about-monograph">
        {/* Editorial About Hero */}
        <section className="about-hero" aria-label="About jbfr">
          <div className="about-hero__center">
            <h1 className="about-statement">
              <TextReveal text={ABOUT_CV.statementLead} delay={enterDelayMs} stagger={52} />
              <br />
              <TextReveal
                text={`${ABOUT_CV.statementMid} —`}
                delay={enterDelayMs + 160}
                stagger={52}
              />{' '}
              <button
                type="button"
                className="sacre-bleu-trigger sacre-bleu-trigger--hero"
                title="Toggle International Klein Blue edition"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  window.dispatchEvent(
                    new CustomEvent('jbfr-toggle-bleu', {
                      detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
                    }),
                  );
                }}
              >
                <TextReveal
                  text={`${SITE_CONFIG.tagline}.`}
                  delay={enterDelayMs + 340}
                  stagger={56}
                  italic
                />
              </button>
            </h1>

            <div
              className="about-byline"
              data-reveal="up"
              style={{ transitionDelay: '90ms' }}
            >
              <span className="about-byline__name">{SITE_CONFIG.fullName}</span>
              <span className="about-byline__meta">
                University of San Carlos · {SITE_CONFIG.location}
              </span>
            </div>

            <button
              type="button"
              className="ui-pill about-hero__cta"
              data-reveal="up"
              style={{ transitionDelay: '165ms' }}
              {...magneticHandlers()}
              onClick={scrollToInquiries}
            >
              <span>Inquiries</span>
              <svg
                className="down-icon"
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 3.5V12.5M8 12.5L4.25 8.75M8 12.5L11.75 8.75"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </section>

        {/* Connected Editorial Monograph Index */}
        <div className="ed-index">
          {/* 01 — Practice & Dual Pillars */}
          <section className="ed-section" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">01</span>
              <h2 className="ed-label">Practice</h2>
            </div>

            <div className="ed-section__content">
              <p className="ed-lead">{ABOUT_CV.summary}</p>
              <div className="ed-pillars">
                {ABOUT_CV.pillars.map((pillar) => (
                  <div key={pillar.title} className="ed-pillar">
                    <h3 className="ed-pillar__title">{pillar.title}</h3>
                    <p className="ed-pillar__list">
                      {pillar.items.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 02 — Selected Systems (Direct Links to Shipped Projects) */}
          <section className="ed-section" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">02</span>
              <h2 className="ed-label">Selected Systems</h2>
            </div>

            <div className="ed-section__content ed-ledger">
              {PROJECTS.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  className="ed-project-row"
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    playHover();
                    previewPosRef.current = {
                      tx: e.clientX,
                      ty: e.clientY,
                      cx: e.clientX,
                      cy: e.clientY,
                    };
                    if (previewRef.current) {
                      const vw = window.innerWidth || 1280;
                      const cx = Math.min(vw - 240, e.clientX + 26);
                      const cy = Math.max(56, Math.min(window.innerHeight - 168, e.clientY - 76));
                      previewRef.current.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
                    }
                    setHoveredProj(proj);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    setHoveredProj((cur) => (cur?.id === proj.id ? null : cur));
                  }}
                  onPointerDown={() => setHoveredProj(null)}
                  onClick={() => {
                    setHoveredProj(null);
                    onSelectProject(proj.slug);
                  }}
                >
                  <div className="ed-project-row__left">
                    <span
                      className="ed-project-row__icon"
                      style={{ background: proj.logoBg }}
                      aria-hidden="true"
                    >
                      <img
                        src={`${proj.logo}?v=${ASSET_VERSION}`}
                        alt=""
                        className={
                          proj.slug === 'hoot-pos'
                            ? 'logo-img--padded'
                            : 'logo-img--full'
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
                    <div className="ed-project-row__text">
                      <span className="ed-row__title">{proj.title}</span>
                      <span className="ed-row__sub">{proj.discipline}</span>
                    </div>
                  </div>
                  <div className="ed-project-row__right">
                    <span className="ed-row__date">{proj.year}</span>
                    <svg
                      className="ext-icon"
                      width="13"
                      height="13"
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
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 03 — Experience & Leadership */}
          <section className="ed-section" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">03</span>
              <h2 className="ed-label">Experience</h2>
            </div>

            <div className="ed-section__content ed-ledger">
              {ABOUT_CV.experience.map((item) => (
                <article key={`${item.role}-${item.org}`} className="ed-row">
                  <div className="ed-row__main">
                    <div className="ed-row__title">{item.role}</div>
                    <div className="ed-row__sub">{item.org}</div>
                    <p className="ed-row__desc">{item.summary}</p>
                  </div>
                  <div className="ed-row__date">{item.period}</div>
                </article>
              ))}
            </div>
          </section>

          {/* 04 — Education & Honors */}
          <section className="ed-section" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">04</span>
              <h2 className="ed-label">Education</h2>
            </div>

            <div className="ed-section__content ed-ledger">
              {ABOUT_CV.education.map((edu) => (
                <article key={edu.degree} className="ed-row">
                  <div className="ed-row__main">
                    <div className="ed-row__title">{edu.degree}</div>
                    <div className="ed-row__sub">{edu.school}</div>
                    <p className="ed-row__desc">{edu.note}</p>
                  </div>
                  <div className="ed-row__date">{edu.period}</div>
                </article>
              ))}
            </div>
          </section>

          {/* 05 — Credentials */}
          <section className="ed-section" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">05</span>
              <h2 className="ed-label">Credentials</h2>
            </div>

            <div className="ed-section__content ed-ledger">
              {ABOUT_CV.certifications.map((cert) => (
                <article key={cert.title} className="ed-row ed-row--compact">
                  <div className="ed-row__main">
                    <div className="ed-row__title">{cert.title}</div>
                    <div className="ed-row__sub">{cert.issuer}</div>
                  </div>
                  <div className="ed-row__date">{cert.date}</div>
                </article>
              ))}
            </div>
          </section>

          {/* 06 — FAQs (beUI Bouncy Accordion) */}
          <section className="ed-section ed-section--faqs" data-reveal="up">
            <div className="ed-section__kicker">
              <span className="ed-num">06</span>
              <h2 className="ed-label">FAQs</h2>
            </div>

            <div className="ed-section__content">
              <BouncyAccordion items={ABOUT_CV.faqs} />
            </div>
          </section>

        </div>

        <ElasticCurveDivider bg="var(--bg)" fill="#000000" disabled={isOutgoing} />

        {/* Black Inquiries Footer + Display Wordmark */}
        <footer className="about-footer">
          <div className="ed-index">
            <section
              ref={inquiriesRef}
              className="ed-section ed-section--contact"
              data-reveal="up"
            >
              <div className="ed-section__kicker">
                <span className="ed-num">07</span>
                <h2 className="ed-label">Inquiries</h2>
              </div>

              <div className="ed-section__content">
                <nav className="ed-contact-grid" aria-label="Contact links">
                  <div className="ed-contact-item">
                    <span className="ed-contact-label">Email</span>
                    <div className="ed-contact-row">
                      <a
                        href={`mailto:${SITE_CONFIG.email}`}
                        className="ed-contact-link"
                      >
                        {SITE_CONFIG.email}
                      </a>
                      <CopyMorphButton value={SITE_CONFIG.email} label="Email" className="ed-copy-btn" />
                    </div>
                  </div>

                  <div className="ed-contact-item">
                    <span className="ed-contact-label">Phone</span>
                    <div className="ed-contact-row">
                      <a href={SITE_CONFIG.phoneHref} className="ed-contact-link">
                        {SITE_CONFIG.phone}
                      </a>
                      <CopyMorphButton value={SITE_CONFIG.phone} label="Phone" className="ed-copy-btn" />
                    </div>
                  </div>

                  <div className="ed-contact-item">
                    <span className="ed-contact-label">Social</span>
                    <div className="ed-contact-row ed-social-row">
                      {SITE_CONFIG.socials.map((social) => (
                        <a
                          key={social.label}
                          href={social.href}
                          target="_blank"
                          rel="noreferrer"
                          className="ed-contact-link"
                        >
                          <span>{social.label}</span>
                          <svg
                            className="ext-icon"
                            width="15"
                            height="15"
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                              stroke="currentColor"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </a>
                      ))}
                    </div>
                  </div>
                </nav>

                <p className="ed-presence">
                  {SITE_CONFIG.location}
                  {cebuTime ? ` · ${cebuTime} PHT` : ''} · {ABOUT_CV.availability}
                </p>
              </div>
            </section>
          </div>

          <div className="about-wordmark-wrap about-wordmark-wrap--footer" aria-hidden="true">
            <div className="about-wordmark" data-reveal="wordmark">RACOMA</div>
          </div>
        </footer>
      </div>
      {!isOutgoing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={previewRef}
            className={`ed-hover-preview ${hoveredProj ? 'is-visible' : ''}`}
            style={
              hoveredProj
                ? {
                    background:
                      hoveredProj.slug === 'hoot-pos'
                        ? '#ffffff'
                        : hoveredProj.matColor,
                  }
                : undefined
            }
            aria-hidden="true"
          >
            {hoveredProj && (
              <picture>
                <source
                  srcSet={`${hoveredProj.cover.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
                  type="image/avif"
                />
                <img
                  src={`${hoveredProj.cover}?v=${ASSET_VERSION}`}
                  alt=""
                  style={
                    hoveredProj.coverPosition
                      ? { objectPosition: hoveredProj.coverPosition }
                      : undefined
                  }
                />
              </picture>
            )}
          </div>,
          document.body,
        )}
    </SmoothScrollStage>
  );
}
