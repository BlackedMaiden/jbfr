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

interface StackLayer {
  uid: number;
  route: ActiveRoute;
  role: 'idle' | 'entering' | 'exiting' | 'favicon-in' | 'favicon-out';
  active: boolean;
  startY: number;
  durationMs: number;
}

const MAX_STACK_LAYERS = 4;

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseRouteFromLocation());
  const [stack, setStack] = useState<StackLayer[]>(() => [
    {
      uid: 1,
      route: parseRouteFromLocation(),
      role: 'idle',
      active: true,
      startY: 0,
      durationMs: 980,
    },
  ]);
  const [introDone, setIntroDone] = useState(
    () => parseRouteFromLocation().type !== 'home',
  );
  const [flip, setFlip] = useState<FlipExpansionState | null>(null);

  const flipTimersRef = useRef<number[]>([]);
  const stackTimersRef = useRef<number[]>([]);
  const nextUidRef = useRef(2);
  const routeRef = useRef<ActiveRoute>(route);
  routeRef.current = route;

  const clearFlipTimers = () => {
    for (const id of flipTimersRef.current) window.clearTimeout(id);
    flipTimersRef.current = [];
  };

  const clearStackTimers = () => {
    for (const id of stackTimersRef.current) window.clearTimeout(id);
    stackTimersRef.current = [];
  };

  const navigate = useCallback(
    (
      next: ActiveRoute,
      mode?: 'flip' | 'instant' | 'favicon-rise',
      fromHashEvent = false,
      _origin?: NavPillRect,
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

      if (mode === 'flip' || mode === 'instant') {
        clearStackTimers();
        const uid = nextUidRef.current++;
        setRoute(next);
        setStack([
          {
            uid,
            route: next,
            role: 'idle',
            active: true,
            startY: 0,
            durationMs: 980,
          },
        ]);
        return;
      }

      clearFlipTimers();
      setFlip(null);

      const isFavicon = mode === 'favicon-rise';
      const uid = nextUidRef.current++;
      const vh = window.innerHeight || 900;
      const durationMs = isFavicon ? 1480 : 980;

      setRoute(next);

      if (isFavicon) {
        clearStackTimers();
        setStack((cur) => {
          const top = cur[cur.length - 1];
          const exiting: StackLayer = top
            ? { ...top, role: 'favicon-out', active: false }
            : {
                uid: nextUidRef.current++,
                route: prev,
                role: 'favicon-out',
                active: false,
                startY: 0,
                durationMs: 420,
              };
          return [
            exiting,
            {
              uid,
              route: next,
              role: 'favicon-in',
              active: false,
              startY: 0,
              durationMs,
            },
          ];
        });
      } else {
        // Stacked Curtain Cascade: existing layers keep gliding down & darkening underneath while new curtain drops on top
        setStack((cur) => {
          const demoted = cur.map((layer) =>
            layer.role === 'exiting'
              ? layer
              : {
                  ...layer,
                  role: 'exiting' as const,
                  active: false,
                  durationMs: 980,
                },
          );
          const nextLayer: StackLayer = {
            uid,
            route: next,
            role: 'entering',
            active: false,
            startY: -vh,
            durationMs,
          };
          return [...demoted, nextLayer].slice(-MAX_STACK_LAYERS);
        });
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setStack((cur) =>
            cur.map((layer) =>
              layer.uid === uid || layer.role === 'exiting' || layer.role === 'favicon-out'
                ? { ...layer, active: true }
                : layer,
            ),
          );
        });
      });

      const timerId = window.setTimeout(() => {
        setStack((cur) => {
          // Prune every layer strictly beneath this newly settled curtain
          const idx = cur.findIndex((l) => l.uid === uid);
          if (idx === -1) return cur;
          const isLatest = idx === cur.length - 1;
          return cur
            .slice(idx)
            .map((l) =>
              l.uid === uid && isLatest ? { ...l, role: 'idle', active: true } : l,
            );
        });
      }, durationMs + 60);

      stackTimersRef.current.push(timerId);
    },
    [],
  );

  // Zero-Pop FLIP Card -> Full-Screen Monograph Expansion (Projects Grid)
  const handleTileFlipToProject = useCallback(
    (payload: TileFlipPayload) => {
      const outgoing = routeRef.current;
      clearFlipTimers();
      clearStackTimers();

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
      clearStackTimers();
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

  const sphereExitEase =
    'transform 0.42s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.42s cubic-bezier(0.23, 1, 0.32, 1)';

  const isFaviconRise = stack.some((l) => l.role === 'favicon-in');
  const isStackTransitioning = stack.length > 1 || stack.some((l) => l.role !== 'idle');

  const showFlipOutgoing =
    flip && (flip.phase === 'init' || flip.phase === 'expanding');
  const showFlipGhost = flip && flip.phase !== 'settled';
  const isTransitioning = isStackTransitioning || Boolean(showFlipGhost);

  const activeFlipClass = !flip
    ? ''
    : flip.phase === 'init' || flip.phase === 'expanding'
      ? 'route-layer--flip-hidden'
      : flip.phase === 'choreograph'
        ? 'route-layer--flip-entering route-layer--flip-hide-hero'
        : 'route-layer--flip-entering';

  const getLayerStyle = (layer: StackLayer, index: number) => {
    const zIndex = index + 1;
    const ease = `transform ${layer.durationMs}ms cubic-bezier(0.76, 0, 0.24, 1)`;

    if (layer.role === 'favicon-out') {
      return {
        zIndex,
        transform: layer.active ? 'scale(0.96)' : 'scale(1)',
        opacity: layer.active ? 0 : 1,
        transition: layer.active ? sphereExitEase : 'none',
        willChange: 'transform, opacity' as const,
      };
    }

    if (layer.role === 'exiting') {
      return {
        zIndex,
        transform: layer.active ? 'translate3d(0, 20rem, 0)' : undefined,
        transition: ease,
        willChange: 'transform' as const,
      };
    }

    if (layer.role === 'entering') {
      return {
        zIndex,
        transform: layer.active
          ? 'translate3d(0, 0px, 0)'
          : `translate3d(0, ${layer.startY.toFixed(1)}px, 0)`,
        transition: layer.active ? ease : 'none',
        willChange: 'transform' as const,
      };
    }

    return { zIndex };
  };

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

        {/* Stacked Curtain Cascade: multiple live layers smoothly descending & darkening simultaneously */}
        {stack.map((layer, index) => {
          const isTop = index === stack.length - 1;
          const isOut = !isTop || layer.role === 'exiting' || layer.role === 'favicon-out';
          const classes = [
            'route-layer',
            isTop ? activeFlipClass : '',
            layer.role === 'favicon-in' ? 'route-layer--favicon-rise' : '',
            layer.role === 'exiting' ? 'route-layer--outgoing route-layer--pda-out' : '',
            layer.role === 'favicon-out' ? 'route-layer--outgoing' : '',
            layer.role === 'entering' ? 'route-layer--pda-in' : '',
            layer.active ? 'is-active' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={layer.uid}
              className={classes}
              style={getLayerStyle(layer, index)}
              aria-hidden={isOut || undefined}
            >
              {renderPage(layer.route, isOut)}
            </div>
          );
        })}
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
