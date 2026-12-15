import { useEffect, useLayoutEffect, useRef } from 'react';
import { SITE_CONFIG } from '../data/portfolio';

export type ActiveRoute =
  | { type: 'home' }
  | { type: 'projects' }
  | { type: 'about' }
  | { type: 'project'; slug: string };

interface TopNavProps {
  route: ActiveRoute;
  isIntro: boolean;
  onNavigate: (next: ActiveRoute) => void;
}

export function TopNav({ route, isIntro, onNavigate }: TopNavProps) {
  const brandRef = useRef<HTMLButtonElement | null>(null);
  const wasIntroRef = useRef(isIntro);

  const isHome = route.type === 'home';
  const isProjects = route.type === 'projects' || route.type === 'project';
  const isAbout = route.type === 'about';

  // Physically glide "jbfr works" from viewport center into its exact top-nav slot when 001->100 finishes
  useLayoutEffect(() => {
    const el = brandRef.current;
    if (!el) return;

    const placeAtCenter = () => {
      el.style.transition = 'none';
      el.style.transform = 'none';
      const rect = el.getBoundingClientRect();
      const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
      const dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    };

    if (isIntro) {
      placeAtCenter();
      wasIntroRef.current = true;
      window.addEventListener('resize', placeAtCenter);
      return () => window.removeEventListener('resize', placeAtCenter);
    }

    if (wasIntroRef.current) {
      wasIntroRef.current = false;
      // Start from exact center, then glide smoothly up into top-nav resting position
      requestAnimationFrame(() => {
        el.style.transition = 'transform 0.92s cubic-bezier(0.76, 0, 0.24, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
    } else {
      el.style.transition = '';
      el.style.transform = '';
    }
  }, [isIntro]);

  // Clear inline transition after glide settles so hover/layout stays crisp
  useEffect(() => {
    if (isIntro) return;
    const id = window.setTimeout(() => {
      if (brandRef.current) {
        brandRef.current.style.transition = '';
        brandRef.current.style.transform = '';
      }
    }, 980);
    return () => window.clearTimeout(id);
  }, [isIntro]);

  return (
    <nav className="top-nav" aria-label="Main">
      <button
        ref={brandRef}
        type="button"
        className={`ui-pill brand-mark ${isIntro ? 'is-intro-center' : ''}`}
        onClick={() => onNavigate({ type: 'home' })}
      >
        {SITE_CONFIG.brandMark}
      </button>

      <div className={`nav-pills ${isIntro ? 'is-intro-hidden' : ''}`}>
        <button
          type="button"
          className={`ui-pill nav-pill ${isHome ? 'is-active' : ''}`}
          onClick={() => onNavigate({ type: 'home' })}
          aria-current={isHome ? 'page' : undefined}
        >
          <span className="nav-pill__label-wrap">
            <span className="nav-pill__label">Creative Space</span>
          </span>
          <span className="nav-pill__num">1</span>
        </button>

        <button
          type="button"
          className={`ui-pill nav-pill ${isProjects ? 'is-active' : ''}`}
          onClick={() => onNavigate({ type: 'projects' })}
          aria-current={isProjects ? 'page' : undefined}
        >
          <span className="nav-pill__label-wrap">
            <span className="nav-pill__label">Projects</span>
          </span>
          <span className="nav-pill__num">2</span>
        </button>

        <button
          type="button"
          className={`ui-pill nav-pill ${isAbout ? 'is-active' : ''}`}
          onClick={() => onNavigate({ type: 'about' })}
          aria-current={isAbout ? 'page' : undefined}
        >
          <span className="nav-pill__label-wrap">
            <span className="nav-pill__label">About</span>
          </span>
          <span className="nav-pill__num">3</span>
        </button>
      </div>
    </nav>
  );
}
