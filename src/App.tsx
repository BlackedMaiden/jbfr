import { useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_VERSION, PROJECTS } from './data/portfolio';
import { ActiveRoute, NavPillRect, TopNav } from './components/TopNav';
import { CreativeSpace, TileFlipPayload } from './components/CreativeSpace';
import { ProjectsIndex } from './components/ProjectsIndex';
import { ProjectDetail } from './components/ProjectDetail';
import { AboutPage } from './components/AboutPage';

function parseRouteFromLocation(): ActiveRoute {
  // Support legacy /#/... links seamlessly as well as clean History API paths
  const rawHash = window.location.hash.replace(/^#/, '');
  const path = (rawHash.startsWith('/') ? rawHash : window.location.pathname).replace(
    /\/+$/,
    '',
  ) || '/';

  if (path === '/projects') return { type: 'projects' };
  if (path === '/about') return { type: 'about' };
  if (path.startsWith('/projects/')) {
    const slug = path.slice('/projects/'.length);
    if (PROJECTS.some((p) => p.slug === slug)) {
      return { type: 'project', slug };
    }
  }
  return { type: 'home' };
}

function toPath(route: ActiveRoute): string {
  if (route.type === 'projects') return '/projects';
  if (route.type === 'about') return '/about';
  if (route.type === 'project') return `/projects/${route.slug}`;
  return '/';
}

function titleForRoute(route: ActiveRoute): string {
  if (route.type === 'projects') return 'Projects — jbfr';
  if (route.type === 'about') return 'About — jbfr';
  if (route.type === 'project') {
    const proj = PROJECTS.find((p) => p.slug === route.slug);
    return proj ? `${proj.title} — jbfr` : 'jbfr — sacré bleu';
  }
  return 'jbfr — sacré bleu';
}

function routeKeyOf(route: ActiveRoute): string {
  return route.type === 'project' ? `project-${route.slug}` : route.type;
}

function routeOrder(route: ActiveRoute): number {
  if (route.type === 'home') return 0;
  if (route.type === 'projects') return 1;
  if (route.type === 'project') return 2;
  return 3;
}

interface FlipExpansionState {
  src: string;
  outgoing: ActiveRoute;
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
  objectPosition: string;
  crossfadeOnLand: boolean;
  phase: 'init' | 'expanding' | 'choreograph' | 'landed' | 'settled';
}

interface SlideState {
  outgoing: ActiveRoute;
  direction: 'forward' | 'backward' | 'favicon-rise';
  active: boolean;
  origin?: NavPillRect;
  outgoingStartX: number;
  incomingStartX: number;
  durationMs: number;
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseRouteFromLocation());
  const [slide, setSlide] = useState<SlideState | null>(null);
  const [introDone, setIntroDone] = useState(
    () => parseRouteFromLocation().type !== 'home',
  );
  const [flip, setFlip] = useState<FlipExpansionState | null>(null);

  const flipTimersRef = useRef<number[]>([]);
  const slideTimerRef = useRef<number | null>(null);
  const slideRafRef = useRef<number | null>(null);
  const slideStateRef = useRef<SlideState | null>(null);
  slideStateRef.current = slide;
  const incomingLayerRef = useRef<HTMLDivElement | null>(null);
  const outgoingLayerRef = useRef<HTMLDivElement | null>(null);
  const routeRef = useRef<ActiveRoute>(route);
  routeRef.current = route;

  const clearFlipTimers = () => {
    for (const id of flipTimersRef.current) window.clearTimeout(id);
    flipTimersRef.current = [];
  };

  const clearSlideTimer = () => {
    if (slideTimerRef.current !== null) {
      window.clearTimeout(slideTimerRef.current);
      slideTimerRef.current = null;
    }
    if (slideRafRef.current !== null) {
      cancelAnimationFrame(slideRafRef.current);
      slideRafRef.current = null;
    }
  };

  const readLiveTranslateX = (el: HTMLElement | null): number => {
    if (!el) return 0;
    const tf = getComputedStyle(el).transform;
    if (!tf || tf === 'none') return 0;
    try {
      return new DOMMatrixReadOnly(tf).m41;
    } catch {
      return 0;
    }
  };

  const navigate = useCallback(
    (
      next: ActiveRoute,
      mode?: 'flip' | 'instant' | 'favicon-rise',
      fromHashEvent = false,
      origin?: NavPillRect,
    ) => {
      const prev = routeRef.current;
      if (routeKeyOf(prev) === routeKeyOf(next)) return;

      setIntroDone(true);
      if (!fromHashEvent) {
        const targetPath = toPath(next);
        if (window.location.pathname !== targetPath || window.location.hash) {
          window.history.pushState(null, '', targetPath);
        }
      }

      clearSlideTimer();

      if (mode === 'flip' || mode === 'instant') {
        setSlide(null);
        setRoute(next);
        return;
      }

      clearFlipTimers();
      setFlip(null);

      const direction: SlideState['direction'] =
        mode === 'favicon-rise'
          ? 'favicon-rise'
          : routeOrder(next) >= routeOrder(prev)
            ? 'forward'
            : 'backward';

      // Interruptible mid-flight handoff: capture live pixel positions so rapid tab switches continue seamlessly from in-between state
      const vw = window.innerWidth || 1;
      const curSlide = slideStateRef.current;
      const liveInX =
        curSlide && curSlide.direction !== 'favicon-rise'
          ? readLiveTranslateX(incomingLayerRef.current)
          : 0;
      const liveOutX =
        curSlide && curSlide.direction !== 'favicon-rise'
          ? readLiveTranslateX(outgoingLayerRef.current)
          : 0;

      let outgoingStartX = 0;
      let incomingStartX = direction === 'forward' ? vw : -vw;
      let durationMs = 760;

      if (direction !== 'favicon-rise' && Math.abs(liveInX) > 1) {
        outgoingStartX = liveInX;
        const isReversing =
          Boolean(curSlide) && routeKeyOf(next) === routeKeyOf(curSlide!.outgoing);
        incomingStartX = isReversing
          ? liveOutX
          : direction === 'forward'
            ? liveInX + vw
            : liveInX - vw;
        durationMs = Math.round(
          Math.max(360, Math.min(820, (Math.abs(incomingStartX) / vw) * 760)),
        );
      }

      setRoute(next);
      setSlide({
        outgoing: prev,
        direction,
        active: false,
        origin,
        outgoingStartX,
        incomingStartX,
        durationMs,
      });

      slideRafRef.current = requestAnimationFrame(() => {
        slideRafRef.current = requestAnimationFrame(() => {
          slideRafRef.current = null;
          setSlide((cur) => (cur ? { ...cur, active: true } : null));
        });
      });

      slideTimerRef.current = window.setTimeout(
        () => {
          setSlide(null);
          slideTimerRef.current = null;
        },
        direction === 'favicon-rise' ? 1480 : durationMs + 40,
      );
    },
    [],
  );

  // Zero-Pop FLIP Card -> Full-Screen Monograph Expansion (Projects Grid)
  const handleTileFlipToProject = useCallback(
    (payload: TileFlipPayload) => {
      const outgoing = routeRef.current;
      clearFlipTimers();
      clearSlideTimer();
      setSlide(null);

      const targetProject = PROJECTS.find((p) => p.slug === payload.slug);
      const crossfadeOnLand =
        Boolean(targetProject) && targetProject!.images[0].src !== payload.imageSrc;

      setFlip({
        src: payload.imageSrc,
        outgoing,
        left: payload.rect.left,
        top: payload.rect.top,
        width: payload.rect.width,
        height: payload.rect.height,
        borderRadius: 0,
        objectPosition: payload.objectPosition ?? 'center top',
        crossfadeOnLand,
        phase: 'init',
      });

      // Mount destination ProjectDetail hidden underneath veil so we measure exact hero rect
      navigate({ type: 'project', slug: payload.slug }, 'flip');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const dest = document.getElementById('detail-hero-media');
          const targetRect = dest
            ? dest.getBoundingClientRect()
            : {
                left: 0,
                top: 310,
                width: window.innerWidth,
                height: (window.innerWidth * 10) / 16,
              };

          setFlip((prev) =>
            prev
              ? {
                  ...prev,
                  left: targetRect.left,
                  top: targetRect.top,
                  width: targetRect.width,
                  height: targetRect.height,
                  borderRadius: 0,
                  objectPosition:
                    !crossfadeOnLand && targetProject?.coverPosition
                      ? targetProject.coverPosition
                      : 'center top',
                  phase: 'expanding',
                }
              : null,
          );

          // 1. Once white veil covers outgoing grid, reveal page canvas & start staggered text/button entrances
          const choreographId = window.setTimeout(() => {
            setFlip((prev) => (prev ? { ...prev, phase: 'choreograph' } : null));
          }, 430);

          // 2. Once ghost glide finishes at exact hero coords, turn real #detail-hero-media opaque underneath
          const landedId = window.setTimeout(() => {
            setFlip((prev) => (prev ? { ...prev, phase: 'landed' } : null));
          }, 760);

          // 3. Remove ghost invisibly over identical opaque hero (or after smooth crossfade if cover !== hero)
          const settledId = window.setTimeout(
            () => {
              setFlip((prev) => (prev ? { ...prev, phase: 'settled' } : null));
            },
            crossfadeOnLand ? 1060 : 820,
          );

          // 4. Clean up flip state after all staggered entrances finish
          const clearId = window.setTimeout(() => {
            setFlip(null);
          }, 1480);

          flipTimersRef.current.push(choreographId, landedId, settledId, clearId);
        });
      });
    },
    [navigate],
  );

  useEffect(() => {
    if (!flip || flip.phase === 'settled') return;
    const onScrollAttempt = () => {
      clearFlipTimers();
      setFlip(null);
    };
    window.addEventListener('wheel', onScrollAttempt, { passive: true, once: true });
    window.addEventListener('touchstart', onScrollAttempt, { passive: true, once: true });
    return () => {
      window.removeEventListener('wheel', onScrollAttempt);
      window.removeEventListener('touchstart', onScrollAttempt);
    };
  }, [flip]);

  // Keep document.title synced and normalize legacy /#/... or unknown URLs to clean paths
  useEffect(() => {
    document.title = titleForRoute(route);
    const canonical = toPath(route);
    if (window.location.hash.startsWith('#/') || window.location.pathname !== canonical) {
      window.history.replaceState(null, '', canonical);
    }
  }, [route]);

  useEffect(() => {
    const onLocationChange = () => {
      navigate(parseRouteFromLocation(), undefined, true);
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
      clearFlipTimers();
      clearSlideTimer();
    };
  }, [navigate]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const renderPage = (r: ActiveRoute, isOutgoing = false) => {
    if (r.type === 'home') {
      return (
        <CreativeSpace
          skipIntro={isOutgoing || introDone}
          onIntroComplete={handleIntroComplete}
          onSelectFavicon={(slug) =>
            navigate({ type: 'project', slug }, 'favicon-rise')
          }
        />
      );
    }
    if (r.type === 'projects') {
      return (
        <ProjectsIndex
          projects={PROJECTS}
          isOutgoing={isOutgoing}
          onSelectProject={handleTileFlipToProject}
        />
      );
    }
    if (r.type === 'about') {
      return (
        <AboutPage
          isOutgoing={isOutgoing}
          onSelectProject={(slug) => navigate({ type: 'project', slug })}
        />
      );
    }
    const proj = PROJECTS.find((p) => p.slug === r.slug) ?? PROJECTS[0];
    return (
      <ProjectDetail
        project={proj}
        projects={PROJECTS}
        isOutgoing={isOutgoing}
        transitionClass={
          isOutgoing
            ? ''
            : `${activeFlipClass} ${isFaviconRise ? 'route-layer--favicon-rise' : ''}`.trim()
        }
        onBack={() => navigate({ type: 'projects' })}
        onSelectProject={(slug) => navigate({ type: 'project', slug })}
      />
    );
  };

  const slideEase = slide
    ? `transform ${slide.durationMs}ms cubic-bezier(0.76, 0, 0.24, 1)`
    : 'transform 760ms cubic-bezier(0.76, 0, 0.24, 1)';
  const sphereExitEase =
    'transform 0.42s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.42s cubic-bezier(0.23, 1, 0.32, 1)';

  const isFaviconRise = slide?.direction === 'favicon-rise';

  const incomingStyle =
    slide && !isFaviconRise
      ? {
          transform: slide.active
            ? 'translate3d(0px, 0, 0)'
            : `translate3d(${slide.incomingStartX.toFixed(1)}px, 0, 0)`,
          transition: slide.active ? slideEase : 'none',
          willChange: 'transform' as const,
        }
      : undefined;

  const outgoingStyle = slide
    ? isFaviconRise
      ? {
          transform: slide.active ? 'scale(0.96)' : 'scale(1)',
          opacity: slide.active ? 0 : 1,
          transition: slide.active ? sphereExitEase : 'none',
          willChange: 'transform, opacity' as const,
        }
      : {
          transform: slide.active
            ? slide.direction === 'forward'
              ? 'translate3d(-100vw, 0, 0)'
              : 'translate3d(100vw, 0, 0)'
            : `translate3d(${slide.outgoingStartX.toFixed(1)}px, 0, 0)`,
          transition: slide.active ? slideEase : 'none',
          willChange: 'transform' as const,
        }
    : undefined;

  const showFlipOutgoing =
    flip && (flip.phase === 'init' || flip.phase === 'expanding');
  const showFlipGhost = flip && flip.phase !== 'settled';
  const isTransitioning = Boolean(slide) || Boolean(showFlipGhost);

  const activeFlipClass = !flip
    ? ''
    : flip.phase === 'init' || flip.phase === 'expanding'
      ? 'route-layer--flip-hidden'
      : flip.phase === 'choreograph'
        ? 'route-layer--flip-entering route-layer--flip-hide-hero'
        : 'route-layer--flip-entering';

  return (
    <>
      <TopNav
        route={route}
        isIntro={route.type === 'home' && !introDone}
        onNavigate={(next, origin) => navigate(next, undefined, false, origin)}
      />

      <main
        className={`route-viewport ${isTransitioning ? 'is-transitioning' : ''}`}
      >
        {/* Keep outgoing page visible behind white veil during FLIP expansion */}
        {showFlipOutgoing && (
          <div
            key={`flip-out-${routeKeyOf(flip.outgoing)}`}
            className="route-layer route-layer--flip-bg"
            aria-hidden="true"
          >
            {renderPage(flip.outgoing, true)}
          </div>
        )}

        {/* Simultaneous horizontal outgoing slide during tab switches */}
        {slide && routeKeyOf(slide.outgoing) !== routeKeyOf(route) && (
          <div
            ref={outgoingLayerRef}
            key={routeKeyOf(slide.outgoing)}
            className="route-layer route-layer--outgoing"
            style={outgoingStyle}
            aria-hidden="true"
          >
            {renderPage(slide.outgoing, true)}
          </div>
        )}

        {/* Active route layer (stable React key — never remounts on transition end) */}
        <div
          ref={incomingLayerRef}
          key={routeKeyOf(route)}
          className={`route-layer ${activeFlipClass} ${
            isFaviconRise ? 'route-layer--favicon-rise' : ''
          }`}
          style={incomingStyle}
        >
          {renderPage(route)}
        </div>
      </main>

      {/* Smooth Gallery-White Veil + Pixel-Matched Expanding Shared-Element Image */}
      {showFlipOutgoing && (
        <div
          className={`flip-veil ${flip.phase === 'expanding' ? 'is-opaque' : ''}`}
          aria-hidden="true"
        />
      )}
      {showFlipGhost && (
        <div
          className={`flip-ghost ${flip.phase !== 'init' ? 'is-expanded' : ''} ${
            flip.phase === 'landed' && flip.crossfadeOnLand ? 'is-crossfading' : ''
          }`}
          style={{
            left: flip.left,
            top: flip.top,
            width: flip.width,
            height: flip.height,
            borderRadius: flip.borderRadius,
          }}
          aria-hidden="true"
        >
          <picture>
            <source
              srcSet={`${flip.src.replace(/\.webp$/, '.avif')}?v=${ASSET_VERSION}`}
              type="image/avif"
            />
            <img
              src={`${flip.src}?v=${ASSET_VERSION}`}
              alt=""
              style={{ objectPosition: flip.objectPosition }}
            />
          </picture>
        </div>
      )}
      {/* Keep top & bottom progressive edge blur active mid-transition above FLIP ghost & sliding pages */}
      {isTransitioning && (
        <>
          <div
            className="edge-blur edge-blur--top edge-blur--transition"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
            ))}
          </div>
          <div
            className="edge-blur edge-blur--bottom edge-blur--transition"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
