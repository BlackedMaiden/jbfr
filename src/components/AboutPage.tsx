import { useEffect, useRef, useState } from 'react';
import { ABOUT_CV, PROJECTS, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';

interface AboutPageProps {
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

export function AboutPage({ onSelectProject }: AboutPageProps) {
  const [copiedKey, setCopiedKey] = useState<'email' | 'phone' | null>(null);
  const [cebuTime, setCebuTime] = useState<string>(() => formatCebuTime());
  const copyTimerRef = useRef<number | null>(null);
  const inquiriesRef = useRef<HTMLElement | null>(null);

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
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const scrollToInquiries = () => {
    if (!inquiriesRef.current) return;
    window.dispatchEvent(
      new CustomEvent('smooth-scroll-to', {
        detail: Math.max(0, inquiriesRef.current.offsetTop - 72),
      }),
    );
  };

  const renderCheckIcon = () => (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.25 8.5L6.5 11.75L12.75 4.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  return (
    <SmoothScrollStage resetKey="about-page">
      <div className="about-monograph">
        {/* Swiss-Editorial Opening Statement */}
        <section className="about-hero" aria-label="About jbfr">
          <h1 className="about-statement">
            {ABOUT_CV.statementLead}
            <br />
            {ABOUT_CV.statementMid}
            <br />
            {ABOUT_CV.statementEnd} — <em>{SITE_CONFIG.tagline}.</em>
          </h1>

          <div className="about-byline">
            <span className="about-byline__name">{SITE_CONFIG.fullName}</span>
            <span className="about-byline__meta">
              University of San Carlos · {SITE_CONFIG.location}
            </span>
          </div>

          <button
            type="button"
            className="ui-pill about-hero__cta"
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
        </section>

        {/* Quiet 4-Column Swiss-Editorial Proof Strip */}
        <dl className="detail-proof-strip about-proof-strip" aria-label="Highlights">
          {ABOUT_CV.highlights.map((item) => (
            <div key={item.value} className="detail-proof-item">
              <dt className="detail-proof-value">{item.value}</dt>
              <dd className="detail-proof-label">{item.label}</dd>
            </div>
          ))}
        </dl>

        {/* Connected Editorial Monograph Index */}
        <div className="ed-index">
          {/* 01 — Practice & Dual Pillars */}
          <section className="ed-section">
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
          <section className="ed-section">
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
                  onClick={() => onSelectProject(proj.slug)}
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
          <section className="ed-section">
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
          <section className="ed-section">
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
          <section className="ed-section">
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

          {/* 06 — Inquiries & Presence */}
          <section
            ref={inquiriesRef}
            className="ed-section ed-section--contact"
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
                    <button
                      type="button"
                      className={`ui-pill ed-copy-btn ${copiedKey === 'email' ? 'is-copied' : ''}`}
                      onClick={() => handleCopy('email', SITE_CONFIG.email)}
                      aria-live="polite"
                    >
                      {copiedKey === 'email' ? (
                        <>
                          {renderCheckIcon()}
                          <span>Copied</span>
                        </>
                      ) : (
                        <span>Copy</span>
                      )}
                    </button>
                  </div>
                </div>

                <div className="ed-contact-item">
                  <span className="ed-contact-label">Phone</span>
                  <div className="ed-contact-row">
                    <a href={SITE_CONFIG.phoneHref} className="ed-contact-link">
                      {SITE_CONFIG.phone}
                    </a>
                    <button
                      type="button"
                      className={`ui-pill ed-copy-btn ${copiedKey === 'phone' ? 'is-copied' : ''}`}
                      onClick={() => handleCopy('phone', SITE_CONFIG.phone)}
                      aria-live="polite"
                    >
                      {copiedKey === 'phone' ? (
                        <>
                          {renderCheckIcon()}
                          <span>Copied</span>
                        </>
                      ) : (
                        <span>Copy</span>
                      )}
                    </button>
                  </div>
                </div>

                <div className="ed-contact-item">
                  <span className="ed-contact-label">Social</span>
                  <div className="ed-contact-row">
                    <a
                      href={SITE_CONFIG.facebook}
                      target="_blank"
                      rel="noreferrer"
                      className="ed-contact-link"
                    >
                      <span>Facebook</span>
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

        <footer className="editorial-footer">
          <p className="footer-copy">{SITE_CONFIG.copyright}</p>
        </footer>
      </div>
    </SmoothScrollStage>
  );
}
