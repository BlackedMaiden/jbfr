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
  const navRef = useRef<HTMLElement | null>(null);
  const brandRef = useRef<HTMLButtonElement | null>(null);
  const wasIntroRef = useRef(isIntro);

  const isHome = route.type === 'home';
  const isProjects = route.type === 'projects' || route.type === 'project';
  const isAbout = route.type === 'about';

  // Physically center "jbfr" inside the intro Favicons ring using pure layout geometry
  // (immune to iOS WKWebView/Messenger stale getBoundingClientRect & late font-load shifts)
  useLayoutEffect(() => {
    const nav = navRef.current;
    const el = brandRef.current;
    if (!nav || !el) return;

    const placeAtCenter = () => {
      el.style.transition = 'none';
      const stage = document.querySelector<HTMLElement>('.space-root');
      const stageRect = stage?.getBoundingClientRect();
      const targetX = stageRect
        ? stageRect.left + stageRect.width / 2
        : nav.offsetWidth / 2;
      const targetY = stageRect
        ? stageRect.top + stageRect.height / 2
        : (window.visualViewport?.height ?? window.innerHeight) / 2;

      const elCenterX = el.offsetLeft + el.offsetWidth / 2;
      const elCenterY = nav.offsetTop + el.offsetTop + el.offsetHeight / 2;
      const dx = targetX - elCenterX;
      const dy = targetY - elCenterY;

      el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    };

    if (isIntro) {
      placeAtCenter();
      wasIntroRef.current = true;

      const ro = new ResizeObserver(placeAtCenter);
      ro.observe(nav);
      window.addEventListener('resize', placeAtCenter);
      window.visualViewport?.addEventListener('resize', placeAtCenter);
      document.fonts?.ready.then(() => {
        if (wasIntroRef.current) placeAtCenter();
      });

      return () => {
        ro.disconnect();
        window.removeEventListener('resize', placeAtCenter);
        window.visualViewport?.removeEventListener('resize', placeAtCenter);
      };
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
    <nav ref={navRef} className="top-nav" aria-label="Main">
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
            <span className="nav-pill__label">Favicons</span>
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
