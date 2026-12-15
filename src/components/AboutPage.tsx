import { useEffect, useRef, useState } from 'react';
import { ABOUT_CV, SITE_CONFIG } from '../data/portfolio';
import { SmoothScrollStage } from './SmoothScrollStage';

export function AboutPage() {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.email);
    } catch {
      const el = document.createElement('textarea');
      el.value = SITE_CONFIG.email;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  return (
    <SmoothScrollStage resetKey="about-page">
      <div className="about-monograph">
        {/* Full-Height Swiss-Editorial Opening Statement */}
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
        </section>

        {/* Connected Editorial Monograph Index */}
        <div className="ed-index">
          {/* 01 — Practice & Disciplines */}
          <section className="ed-section">
            <div className="ed-section__kicker">
              <span className="ed-num">01</span>
              <h2 className="ed-label">Practice</h2>
            </div>

            <div className="ed-section__content">
              <p className="ed-lead">{ABOUT_CV.summary}</p>
              <p className="ed-disciplines">
                {ABOUT_CV.skills.join('  ·  ')}
              </p>
            </div>
          </section>

          {/* 02 — Experience & Leadership */}
          <section className="ed-section">
            <div className="ed-section__kicker">
              <span className="ed-num">02</span>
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

          {/* 03 — Education & Honors */}
          <section className="ed-section">
            <div className="ed-section__kicker">
              <span className="ed-num">03</span>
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

          {/* 04 — Credentials & Direct Contact */}
          <section className="ed-section">
            <div className="ed-section__kicker">
              <span className="ed-num">04</span>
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

          {/* 05 — Contact */}
          <section className="ed-section ed-section--contact">
            <div className="ed-section__kicker">
              <span className="ed-num">05</span>
              <h2 className="ed-label">Inquiries</h2>
            </div>

            <div className="ed-section__content">
              <nav className="ed-contacts" aria-label="Contact links">
                <div className="ed-contact-row">
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="ed-contact-link"
                  >
                    {SITE_CONFIG.email}
                  </a>
                  <button
                    type="button"
                    className={`ui-pill ed-copy-btn ${copied ? 'is-copied' : ''}`}
                    onClick={handleCopyEmail}
                    aria-live="polite"
                  >
                    {copied ? (
                      <>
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
                        <span>Copied</span>
                      </>
                    ) : (
                      <span>Copy</span>
                    )}
                  </button>
                </div>
                <a href={SITE_CONFIG.phoneHref} className="ed-contact-link">
                  {SITE_CONFIG.phone}
                </a>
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
              </nav>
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
