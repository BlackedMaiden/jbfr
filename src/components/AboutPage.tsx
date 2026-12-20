import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ABOUT_CV, ASSET_VERSION, Project, PROJECTS, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';
import { TextReveal } from './TextReveal';
import { playClick, playConfirm, playHover } from '../utils/sound';

interface AboutPageProps {
  isOutgoing?: boolean;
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
  inverted = false,
}: {
  bg: string;
  fill: string;
  inverted?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    let curBend = inverted ? 160 : -40;
    let velOffset = 0;
    let rafId = 0;

    const onFrame = (e: Event) => {
      const vel = (e as CustomEvent<{ y: number; velocity: number }>).detail.velocity;
      velOffset = Math.max(-55, Math.min(55, -vel * 0.35));
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      velOffset *= 0.88;

      let posProgress = 0;
      if (wrapRef.current) {
        const top = wrapRef.current.getBoundingClientRect().top;
        const vh = window.innerHeight || 900;
        posProgress = Math.max(0, Math.min(1, 1 - top / (vh * 0.65)));
      }

      if (inverted) {
        const baseBend = 180 - posProgress * 160; // 180 (deep downward dip) -> 20 (flat)
        const targetBend = Math.max(
          16,
          Math.min(200, baseBend - velOffset * (1 - posProgress * 0.85)),
        );
        curBend += (targetBend - curBend) * 0.18;
        if (pathRef.current) {
          pathRef.current.setAttribute(
            'd',
            `M 0 20 Q 720 ${curBend.toFixed(2)} 1440 20 L 1440 160 L 0 160 Z`,
          );
        }
      } else {
        const baseBend = -48 + posProgress * 188; // -48 (dramatic arch) -> 140 (flat)
        const targetBend = Math.max(
          -90,
          Math.min(144, baseBend + velOffset * (1 - posProgress * 0.85)),
        );
        curBend += (targetBend - curBend) * 0.18;
        if (pathRef.current) {
          pathRef.current.setAttribute(
            'd',
            `M 0 140 Q 720 ${curBend.toFixed(2)} 1440 140 L 1440 160 L 0 160 Z`,
          );
        }
      }
    };

    window.addEventListener('smooth-scroll-frame', onFrame);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('smooth-scroll-frame', onFrame);
    };
  }, [inverted]);

  return (
    <div ref={wrapRef} className="about-curve" style={{ background: bg }} aria-hidden="true">
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="about-curve__svg"
      >
        <path
          ref={pathRef}
          d={
            inverted
              ? 'M 0 20 Q 720 180 1440 20 L 1440 160 L 0 160 Z'
              : 'M 0 140 Q 720 -48 1440 140 L 1440 160 L 0 160 Z'
          }
          fill={fill}
        />
      </svg>
    </div>
  );
}

export function AboutPage({ isOutgoing = false, onSelectProject }: AboutPageProps) {
  const [copiedKey, setCopiedKey] = useState<'email' | 'phone' | null>(null);
  const [cebuTime, setCebuTime] = useState<string>(() => formatCebuTime());
  const [hoveredProj, setHoveredProj] = useState<Project | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const inquiriesRef = useRef<HTMLElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewPos = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    let rafId = 0;
    const onMove = (e: PointerEvent) => {
      previewPos.current.tx = e.clientX;
      previewPos.current.ty = e.clientY;
    };
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const p = previewPos.current;
      p.cx += (p.tx - p.cx) * 0.18;
      p.cy += (p.ty - p.cy) * 0.18;
      if (previewRef.current) {
        const x = Math.min(window.innerWidth - 268, p.cx + 24);
        const y = Math.max(16, Math.min(window.innerHeight - 176, p.cy - 75));
        previewRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener('pointermove', onMove);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setCebuTime(formatCebuTime()), 30_000);
    return () => {
      window.clearInterval(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async (key: 'email' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.createElement('textarea');
      el.value = value;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedKey(key);
    playConfirm();
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const scrollToInquiries = () => {
    if (!inquiriesRef.current) return;
    playClick();
    window.dispatchEvent(
      new CustomEvent('smooth-scroll-to', {
        detail: Math.max(0, inquiriesRef.current.offsetTop - 72),
      }),
    );
  };

  const renderCopyButton = (key: 'email' | 'phone', value: string, label: string) => {
    const isCopied = copiedKey === key;
    return (
      <button
        type="button"
        className={`ui-pill ed-copy-btn ${isCopied ? 'is-copied' : ''}`}
        onClick={() => handleCopy(key, value)}
        aria-label={isCopied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        aria-live="polite"
      >
        <span className="ed-copy-btn__stack">
          <span className="ed-copy-btn__layer ed-copy-btn__layer--idle" aria-hidden={isCopied}>
            Copy
          </span>
          <span className="ed-copy-btn__layer ed-copy-btn__layer--done" aria-hidden={!isCopied}>
            <svg
              className="ed-copy-check"
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="ed-copy-check__path"
                d="M3.25 8.5L6.5 11.75L12.75 4.75"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Copied</span>
          </span>
        </span>
      </button>
    );
  };

  return (
    <>
    <SmoothScrollStage resetKey="about-page" disabled={isOutgoing}>
      <div className="about-monograph">
        {/* Black 100dvh Landing Hero + Café Troebel-style Display Wordmark */}
        <section className="about-hero" aria-label="About jbfr">
          <div className="about-hero__center">
            <h1 className="about-statement">
              <TextReveal
                immediate
                staggerMs={55}
                delayMs={40}
                lines={[
                  [{ text: ABOUT_CV.statementLead }],
                  [
                    { text: `${ABOUT_CV.statementMid} —` },
                    {
                      text: `${SITE_CONFIG.tagline}.`,
                      italic: true,
                      className: 'sacre-accent',
                    },
                  ],
                ]}
              />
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
                  onMouseEnter={(e) => {
                    playHover();
                    previewPos.current = {
                      tx: e.clientX,
                      ty: e.clientY,
                      cx: e.clientX,
                      cy: e.clientY,
                    };
                    setHoveredProj(proj);
                  }}
                  onMouseLeave={() => setHoveredProj(null)}
                  onClick={() => {
                    playClick();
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
                        src={proj.logo}
                        alt=""
                        className={
                          proj.slug === 'hoot-pos'
                            ? 'logo-img--padded'
                            : 'logo-img--full'
                        }
                      />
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

        </div>

        <ElasticCurveDivider bg="#ffffff" fill="#000000" />

        {/* Black Inquiries Footer + Display Wordmark */}
        <footer className="about-footer">
          <div className="ed-index">
            <section
              ref={inquiriesRef}
              className="ed-section ed-section--contact"
              data-reveal="up"
            >
              <div className="ed-section__kicker">
                <span className="ed-num">06</span>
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
                      {renderCopyButton('email', SITE_CONFIG.email, 'Email')}
                    </div>
                  </div>

                  <div className="ed-contact-item">
                    <span className="ed-contact-label">Phone</span>
                    <div className="ed-contact-row">
                      <a href={SITE_CONFIG.phoneHref} className="ed-contact-link">
                        {SITE_CONFIG.phone}
                      </a>
                      {renderCopyButton('phone', SITE_CONFIG.phone, 'Phone')}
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
            <div className="about-wordmark" data-reveal="wordmark">
              <span className="about-wordmark__first">JOHN BRYAN F. </span>RACOMA
            </div>
          </div>
        </footer>
      </div>
    </SmoothScrollStage>

      {!isOutgoing &&
        createPortal(
          <div
            ref={previewRef}
            className={`ed-hover-preview ${hoveredProj ? 'is-visible' : ''}`}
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
    </>
  );
}
