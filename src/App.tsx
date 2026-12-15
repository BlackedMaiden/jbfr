import { useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS } from './data/portfolio';
import { ActiveRoute, TopNav } from './components/TopNav';
import { CreativeSpace, TileFlipPayload } from './components/CreativeSpace';
import { ProjectsIndex } from './components/ProjectsIndex';
import { ProjectDetail } from './components/ProjectDetail';
import { AboutPage } from './components/AboutPage';

function parseHash(): ActiveRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === '/projects') return { type: 'projects' };
  if (hash === '/about') return { type: 'about' };
  if (hash.startsWith('/projects/')) {
    const slug = hash.slice('/projects/'.length);
    if (PROJECTS.some((p) => p.slug === slug)) {
      return { type: 'project', slug };
    }
  }
  return { type: 'home' };
}

function toHash(route: ActiveRoute): string {
  if (route.type === 'projects') return '#/projects';
  if (route.type === 'about') return '#/about';
  if (route.type === 'project') return `#/projects/${route.slug}`;
  return '#/';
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
  logoSrc?: string;
  logoBg?: string;
  logoPadded?: boolean;
  phase: 'init' | 'expanding' | 'choreograph' | 'landed' | 'settled';
}

interface SlideState {
  outgoing: ActiveRoute;
  direction: 'forward' | 'backward';
  active: boolean;
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseHash());
  const [slide, setSlide] = useState<SlideState | null>(null);
  const [introDone, setIntroDone] = useState(() => parseHash().type !== 'home');
  const [flip, setFlip] = useState<FlipExpansionState | null>(null);

  const flipTimersRef = useRef<number[]>([]);
  const slideTimerRef = useRef<number | null>(null);
  const routeRef = useRef<ActiveRoute>(route);
  const returnTabRef = useRef<'home' | 'projects'>('projects');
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
  };

  const navigate = useCallback(
    (next: ActiveRoute, mode?: 'flip' | 'instant', fromHashEvent = false) => {
      const prev = routeRef.current;
      if (routeKeyOf(prev) === routeKeyOf(next)) return;

      setIntroDone(true);
      if (!fromHashEvent) {
        const targetHash = toHash(next);
        if (window.location.hash !== targetHash) {
          window.history.pushState(null, '', targetHash);
        }
      }

      clearSlideTimer();

      if (prev.type === 'home' || prev.type === 'projects') {
        if (next.type === 'project') {
          returnTabRef.current = prev.type;
        }
      }

      if (mode === 'flip' || mode === 'instant') {
        setSlide(null);
        setRoute(next);
        return;
      }

      clearFlipTimers();
      setFlip(null);

      const direction =
        routeOrder(next) >= routeOrder(prev) ? 'forward' : 'backward';

      setRoute(next);
      setSlide({ outgoing: prev, direction, active: false });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSlide((cur) => (cur ? { ...cur, active: true } : null));
        });
      });

      slideTimerRef.current = window.setTimeout(() => {
        setSlide(null);
        slideTimerRef.current = null;
      }, 800);
    },
    [],
  );

  // Zero-Pop FLIP Card -> Full-Screen Monograph Expansion with Staggered Text & Chrome
  const handleTileFlipToProject = useCallback(
    (payload: TileFlipPayload) => {
      const outgoing = routeRef.current;
      clearFlipTimers();
      clearSlideTimer();
      setSlide(null);

      const targetProject = PROJECTS.find((p) => p.slug === payload.slug);
      const isFaviconMorph = Boolean(payload.logoSrc);
      const crossfadeOnLand =
        !isFaviconMorph &&
        Boolean(targetProject) &&
        targetProject!.images[0].src !== payload.imageSrc;

      setFlip({
        src: payload.imageSrc,
        outgoing,
        left: payload.rect.left,
        top: payload.rect.top,
        width: payload.rect.width,
        height: payload.rect.height,
        borderRadius: outgoing.type === 'home' ? 10 : 0,
        objectPosition: payload.objectPosition ?? 'center top',
        crossfadeOnLand,
        logoSrc: payload.logoSrc,
        logoBg: payload.logoBg,
        logoPadded: payload.logoPadded,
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

          // 1. Once white veil covers outgoing grid/sphere, reveal page canvas & start staggered text/button entrances
          const choreographId = window.setTimeout(
            () => {
              setFlip((prev) => (prev ? { ...prev, phase: 'choreograph' } : null));
            },
            isFaviconMorph ? 460 : 430,
          );

          // 2. Once ghost glide finishes at exact hero coords, turn real #detail-hero-media opaque underneath
          const landedId = window.setTimeout(
            () => {
              setFlip((prev) => (prev ? { ...prev, phase: 'landed' } : null));
            },
            isFaviconMorph ? 810 : 760,
          );

          // 3. Remove ghost invisibly over identical opaque hero (or after smooth crossfade if cover !== hero)
          const settledId = window.setTimeout(
            () => {
              setFlip((prev) => (prev ? { ...prev, phase: 'settled' } : null));
            },
            crossfadeOnLand ? 1060 : isFaviconMorph ? 870 : 820,
          );

          // 4. Clean up flip state after all staggered entrances finish
          const clearId = window.setTimeout(
            () => {
              setFlip(null);
            },
            isFaviconMorph ? 1560 : 1480,
          );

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
    return () => window.removeEventListener('wheel', onScrollAttempt);
  }, [flip]);

  useEffect(() => {
    const onHashChange = () => {
      navigate(parseHash(), undefined, true);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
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
          onSelectTile={handleTileFlipToProject}
        />
      );
    }
    if (r.type === 'projects') {
      return (
        <ProjectsIndex
          projects={PROJECTS}
          onSelectProject={handleTileFlipToProject}
        />
      );
    }
    if (r.type === 'about') {
      return <AboutPage />;
    }
    const proj = PROJECTS.find((p) => p.slug === r.slug) ?? PROJECTS[0];
    return (
      <ProjectDetail
        project={proj}
        projects={PROJECTS}
        onBack={() => navigate({ type: returnTabRef.current })}
        onSelectProject={(slug) => navigate({ type: 'project', slug })}
      />
    );
  };

  const slideEase = 'transform 0.76s cubic-bezier(0.76, 0, 0.24, 1)';
  const incomingStyle = slide
    ? {
        transform: slide.active
          ? 'translate3d(0, 0, 0)'
          : slide.direction === 'forward'
            ? 'translate3d(100vw, 0, 0)'
            : 'translate3d(-100vw, 0, 0)',
        transition: slide.active ? slideEase : 'none',
        willChange: 'transform' as const,
      }
    : undefined;

  const outgoingStyle = slide
    ? {
        transform: slide.active
          ? slide.direction === 'forward'
            ? 'translate3d(-100vw, 0, 0)'
            : 'translate3d(100vw, 0, 0)'
          : 'translate3d(0, 0, 0)',
        transition: slide.active ? slideEase : 'none',
        willChange: 'transform' as const,
      }
    : undefined;

  const showFlipOutgoing =
    flip && (flip.phase === 'init' || flip.phase === 'expanding');
  const showFlipGhost = flip && flip.phase !== 'settled';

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
        onNavigate={(next) => navigate(next)}
      />

      <main className="route-viewport">
        {/* Keep outgoing page visible behind white veil during FLIP expansion */}
        {showFlipOutgoing && (
          <div
            key={`flip-out-${routeKeyOf(flip.outgoing)}`}
            className={`route-layer route-layer--flip-bg ${
              flip.logoSrc && flip.phase === 'expanding'
                ? 'route-layer--flip-sphere-recede'
                : ''
            }`}
            aria-hidden="true"
          >
            {renderPage(flip.outgoing, true)}
          </div>
        )}

        {/* Simultaneous horizontal outgoing slide during tab switches */}
        {slide && routeKeyOf(slide.outgoing) !== routeKeyOf(route) && (
          <div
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
          key={routeKeyOf(route)}
          className={`route-layer ${activeFlipClass}`}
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
          className={`flip-ghost ${flip.logoSrc ? 'flip-ghost--favicon' : ''} ${
            flip.phase !== 'init' ? 'is-expanded' : ''
          } ${
            flip.phase === 'landed' && flip.crossfadeOnLand ? 'is-crossfading' : ''
          }`}
          style={{
            left: flip.left,
            top: flip.top,
            width: flip.width,
            height: flip.height,
            borderRadius: flip.borderRadius,
            background: flip.logoBg ?? '#ffffff',
          }}
          aria-hidden="true"
        >
          <img
            src={flip.src}
            alt=""
            className={flip.logoSrc ? 'flip-ghost__hero' : undefined}
            style={{ objectPosition: flip.objectPosition }}
          />
          {flip.logoSrc && (
            <div
              className="flip-ghost__logo-layer"
              style={{ background: flip.logoBg ?? '#ffffff' }}
            >
              <img
                src={flip.logoSrc}
                alt=""
                className={
                  flip.logoPadded ? 'logo-img--padded' : 'logo-img--full'
                }
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
