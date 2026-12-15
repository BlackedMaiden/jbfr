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

interface FlipGhostState {
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
  opacity: number;
}

interface SlideState {
  outgoing: ActiveRoute;
  direction: 'forward' | 'backward';
  active: boolean; // false on first paint (prep offsets), true on next rAF (animate)
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseHash());
  const [slide, setSlide] = useState<SlideState | null>(null);
  const [introDone, setIntroDone] = useState(() => parseHash().type !== 'home');
  const [flipGhost, setFlipGhost] = useState<FlipGhostState | null>(null);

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

  // Simultaneous horizontal sibling slide — incoming panel keeps stable React key & NEVER remounts!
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

      if (prev.type === 'home' || prev.type === 'projects') {
        if (next.type === 'project') {
          returnTabRef.current = prev.type;
        }
      }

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

  // Shared-element FLIP tile expansion animation into Project Detail hero
  const handleTileFlipToProject = useCallback(
    (payload: TileFlipPayload) => {
      clearFlipTimers();
      setFlipGhost({
        src: payload.imageSrc,
        left: payload.rect.left,
        top: payload.rect.top,
        width: payload.rect.width,
        height: payload.rect.height,
        borderRadius: 6,
        opacity: 1,
      });

      navigate({ type: 'project', slug: payload.slug }, 'flip');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const dest = document.getElementById('detail-hero-media');
          const targetRect = dest
            ? dest.getBoundingClientRect()
            : {
                left: 0,
                top: 295,
                width: window.innerWidth,
                height: (window.innerWidth * 10) / 16,
              };

          setFlipGhost((prev) =>
            prev
              ? {
                  ...prev,
                  left: targetRect.left,
                  top: targetRect.top,
                  width: targetRect.width,
                  height: targetRect.height,
                  borderRadius: 0,
                }
              : null,
          );

          const fadeId = window.setTimeout(() => {
            setFlipGhost((prev) => (prev ? { ...prev, opacity: 0 } : null));
          }, 440);

          const clearId = window.setTimeout(() => {
            setFlipGhost(null);
          }, 640);

          flipTimersRef.current.push(fadeId, clearId);
        });
      });
    },
    [navigate],
  );

  useEffect(() => {
    if (!flipGhost) return;
    const onScrollAttempt = () => {
      clearFlipTimers();
      setFlipGhost(null);
    };
    window.addEventListener('wheel', onScrollAttempt, { passive: true, once: true });
    return () => window.removeEventListener('wheel', onScrollAttempt);
  }, [flipGhost]);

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

  // Compute simultaneous slide transforms for outgoing & incoming sibling layers
  const slideEase = 'transform 0.76s cubic-bezier(0.76, 0, 0.24, 1)';
  const incomingStyle = slide
    ? {
        transform: slide.active
          ? 'translate3d(0, 0, 0)'
          : slide.direction === 'forward'
            ? 'translate3d(100vw, 0, 0)'
            : 'translate3d(-100vw, 0, 0)',
        transition: slide.active ? slideEase : 'none',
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
      }
    : undefined;

  return (
    <>
      <TopNav
        route={route}
        isIntro={route.type === 'home' && !introDone}
        onNavigate={(next) => navigate(next)}
      />

      <main className="route-viewport">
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

        <div
          key={routeKeyOf(route)}
          className="route-layer"
          style={incomingStyle}
        >
          {renderPage(route)}
        </div>
      </main>

      {/* FLIP Shared-Element Tile Expansion Ghost */}
      {flipGhost && (
        <div
          className="flip-ghost"
          style={{
            left: flipGhost.left,
            top: flipGhost.top,
            width: flipGhost.width,
            height: flipGhost.height,
            borderRadius: flipGhost.borderRadius,
            opacity: flipGhost.opacity,
          }}
          aria-hidden="true"
        >
          <img src={flipGhost.src} alt="" />
        </div>
      )}
    </>
  );
}
