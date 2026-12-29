import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ASSET_VERSION, PROJECTS } from './data/portfolio';
import { ActiveRoute, TopNav } from './components/TopNav';
import { CreativeSpace, TileFlipPayload } from './components/CreativeSpace';
import { ProjectsIndex } from './components/ProjectsIndex';
import { ProjectDetail } from './components/ProjectDetail';
import { AboutPage } from './components/AboutPage';
import { WaveRevealOverlay } from './components/WaveRevealOverlay';
import {
  playHover,
  playNavigate,
  playReveal,
  playSwipe,
  playWaveBurst,
  playWaveGather,
  setAmbientScene,
} from './utils/sound';

function parseRouteFromLocation(): ActiveRoute {
  // Support legacy /#/... links seamlessly as well as clean History API paths
  const rawHash = window.location.hash.replace(/^#/, '');
  const path =
    (rawHash.startsWith('/') ? rawHash : window.location.pathname).replace(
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
  if (route.type === 'projects') return 'Projects — John Bryan Racoma (jbfr)';
  if (route.type === 'about') return 'About — John Bryan Racoma (jbfr)';
  if (route.type === 'project') {
    const proj = PROJECTS.find((p) => p.slug === route.slug);
    return proj
      ? `${proj.title} — John Bryan Racoma (jbfr)`
      : 'John Bryan Racoma (jbfr) — Web Systems, Retail POS & Accountancy';
  }
  return 'John Bryan Racoma (jbfr) — Web Systems, Retail POS & Accountancy';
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
  startTransform?: string;
  startClipPath?: string;
  objectPosition: string;
  crossfadeOnLand: boolean;
  phase: 'init' | 'expanding' | 'choreograph' | 'landed' | 'settled';
}

type LayerRole =
  | 'idle'
  | 'entering'
  | 'exiting'
  | 'slide-in'
  | 'slide-out'
  | 'favicon-in'
  | 'favicon-out';

interface StackLayer {
  uid: number;
  route: ActiveRoute;
  role: LayerRole;
  durationMs: number;
}

const MAX_STACK_LAYERS = 4;
const CURTAIN_DURATION_MS = 860;
const SLIDE_DURATION_MS = 760;
const CURTAIN_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
const FAVICON_EXIT_EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const BLUR_LAYERS = [0, 1, 2, 3, 4, 5, 6];

function readLiveTranslateY(el: HTMLElement): number {
  const tf = getComputedStyle(el).transform;
  if (!tf || tf === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(tf).m42;
  } catch {
    return 0;
  }
}

function readLiveTranslateX(el: HTMLElement): number {
  const tf = getComputedStyle(el).transform;
  if (!tf || tf === 'none') return 0;
  try {
    return new DOMMatrixReadOnly(tf).m41;
  } catch {
    return 0;
  }
}

function readLiveOpacity(el: HTMLElement): number {
  const val = parseFloat(getComputedStyle(el).opacity);
  return Number.isFinite(val) ? val : 0;
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => parseRouteFromLocation());
  const [stack, setStack] = useState<StackLayer[]>(() => [
    {
      uid: 1,
      route: parseRouteFromLocation(),
      role: 'idle',
      durationMs: CURTAIN_DURATION_MS,
    },
  ]);
  const [introDone, setIntroDone] = useState(
    () => parseRouteFromLocation().type !== 'home',
  );
  const [flip, setFlip] = useState<FlipExpansionState | null>(null);
  const [bleuMode, setBleuMode] = useState(false);
  const [bleuWave, setBleuWave] = useState<{
    x: number;
    y: number;
    mode: 'center';
    variant: 'bleu';
    wipeColor: [number, number, number];
    nextMode: boolean;
  } | null>(null);
  const bleuModeRef = useRef(bleuMode);
  bleuModeRef.current = bleuMode;
  const bleuWaveRef = useRef(bleuWave);
  bleuWaveRef.current = bleuWave;
  const [bleuHovered, setBleuHovered] = useState(false);
  const bleuCursorRef = useRef<HTMLDivElement | null>(null);
  const bleuCursorPosRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  const flipTimersRef = useRef<number[]>([]);
  const flipRafsRef = useRef<number[]>([]);
  const stackTimersRef = useRef<Map<number, number>>(new Map());
  const layerElsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const veilElsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const flipGhostRef = useRef<HTMLDivElement | null>(null);
  const flipAnimRef = useRef<Animation | null>(null);
  const bottomBlurRef = useRef<HTMLDivElement | null>(null);
  const layerAnimsRef = useRef<Map<number, Animation[]>>(new Map());
  const startedAnimsRef = useRef<Set<string>>(new Set());
  const nextUidRef = useRef(2);
  const projectOriginRef = useRef<'home' | 'projects' | 'about'>('projects');
  const routeRef = useRef<ActiveRoute>(route);
  routeRef.current = route;

  const cancelLayerAnims = (uid: number) => {
    const anims = layerAnimsRef.current.get(uid);
    if (anims) {
      for (const a of anims) {
        try {
          a.cancel();
        } catch {
          // ignore
        }
      }
      layerAnimsRef.current.delete(uid);
    }
  };

  const clearFlipTimers = () => {
    for (const id of flipTimersRef.current) window.clearTimeout(id);
    flipTimersRef.current = [];
    for (const id of flipRafsRef.current) cancelAnimationFrame(id);
    flipRafsRef.current = [];
    if (flipAnimRef.current) {
      flipAnimRef.current.cancel();
      flipAnimRef.current = null;
    }
  };

  const clearStackTimers = () => {
    for (const id of stackTimersRef.current.values()) window.clearTimeout(id);
    stackTimersRef.current.clear();
  };

  const clearAllAnims = () => {
    for (const uid of Array.from(layerAnimsRef.current.keys())) {
      cancelLayerAnims(uid);
    }
    startedAnimsRef.current.clear();
  };

  // Drive every stack curtain transition directly via Web Animations API on the GPU compositor:
  // - Entering curtains start at -100vh with zero rAF delay
  // - Mid-flight demoted curtains capture their exact live m42 Y & opacity and glide seamlessly to +20rem (never snapping to 0px!)
  // - Already-exiting curtains keep running undisturbed until pruned
  useLayoutEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1280;
    const activeUids = new Set(stack.map((l) => l.uid));

    // Clean up animation bookkeeping for pruned layers
    for (const uid of Array.from(layerAnimsRef.current.keys())) {
      if (!activeUids.has(uid)) {
        cancelLayerAnims(uid);
        for (const key of Array.from(startedAnimsRef.current)) {
          if (key.startsWith(`${uid}:`)) startedAnimsRef.current.delete(key);
        }
      }
    }

    for (const layer of stack) {
      const el = layerElsRef.current.get(layer.uid);
      if (!el) continue;

      const animKey = `${layer.uid}:${layer.role}`;
      if (startedAnimsRef.current.has(animKey)) continue;
      startedAnimsRef.current.add(animKey);

      if (layer.role === 'idle') {
        cancelLayerAnims(layer.uid);
        el.style.transform = '';
        el.style.opacity = '';
        continue;
      }

      if (prefersReduced) {
        cancelLayerAnims(layer.uid);
        el.style.transform =
          layer.role === 'exiting' ? 'translate3d(0, 0, 0)' : '';
        el.style.opacity = layer.role === 'favicon-out' ? '0' : '1';
        continue;
      }

      if (layer.role === 'entering') {
        cancelLayerAnims(layer.uid);
        const anim = el.animate(
          [
            { transform: `translate3d(0, ${-vh}px, 0)` },
            { transform: 'translate3d(0, 0px, 0)' },
          ],
          {
            duration: layer.durationMs,
            easing: CURTAIN_EASE,
            fill: 'forwards',
          },
        );
        layerAnimsRef.current.set(layer.uid, [anim]);
      } else if (layer.role === 'exiting') {
        // Read exact in-flight pixel offset BEFORE cancelling previous animation — zero snap!
        const liveY = readLiveTranslateY(el);
        const veilEl = veilElsRef.current.get(layer.uid);
        const liveVeilOpacity = veilEl ? readLiveOpacity(veilEl) : 0;

        cancelLayerAnims(layer.uid);
        const targetY = 320; // 20rem parallax push-down matching PDA
        // Lock outgoing push-down & veil darkening to the EXACT same curve and progress as the incoming curtain
        const anims: Animation[] = [
          el.animate(
            [
              { transform: `translate3d(0, ${liveY.toFixed(2)}px, 0)` },
              { transform: `translate3d(0, ${targetY}px, 0)` },
            ],
            {
              duration: layer.durationMs,
              easing: CURTAIN_EASE,
              fill: 'forwards',
            },
          ),
        ];

        if (veilEl) {
          anims.push(
            veilEl.animate(
              [
                { opacity: liveVeilOpacity },
                { opacity: 0.42 },
              ],
              {
                duration: layer.durationMs,
                easing: CURTAIN_EASE,
                fill: 'forwards',
              },
            ),
          );
        }
        layerAnimsRef.current.set(layer.uid, anims);
      } else if (layer.role === 'slide-in') {
        cancelLayerAnims(layer.uid);
        const anim = el.animate(
          [
            { transform: `translate3d(${vw}px, 0, 0)` },
            { transform: 'translate3d(0px, 0, 0)' },
          ],
          {
            duration: layer.durationMs,
            easing: CURTAIN_EASE,
            fill: 'forwards',
          },
        );
        layerAnimsRef.current.set(layer.uid, [anim]);
      } else if (layer.role === 'slide-out') {
        const liveX = readLiveTranslateX(el);
        cancelLayerAnims(layer.uid);
        const anim = el.animate(
          [
            { transform: `translate3d(${liveX.toFixed(2)}px, 0, 0)` },
            { transform: `translate3d(${-vw}px, 0, 0)` },
          ],
          {
            duration: layer.durationMs,
            easing: CURTAIN_EASE,
            fill: 'forwards',
          },
        );
        layerAnimsRef.current.set(layer.uid, [anim]);
      } else if (layer.role === 'favicon-out') {
        cancelLayerAnims(layer.uid);
        const anim = el.animate(
          [
            { transform: 'scale(1)', opacity: 1 },
            { transform: 'scale(0.96)', opacity: 0 },
          ],
          {
            duration: 420,
            easing: FAVICON_EXIT_EASE,
            fill: 'forwards',
          },
        );
        layerAnimsRef.current.set(layer.uid, [anim]);
      }
    }
  }, [stack]);

  const navigate = useCallback(
    (
      next: ActiveRoute,
      mode?: 'flip' | 'instant' | 'favicon-rise' | 'side-next',
      fromHashEvent = false,
    ) => {
      const prev = routeRef.current;
      if (routeKeyOf(prev) === routeKeyOf(next)) return;

      if (next.type === 'project' && prev.type !== 'project') {
        projectOriginRef.current = prev.type;
      }

      setIntroDone(true);
      if (!fromHashEvent) {
        const targetPath = toPath(next);
        if (window.location.pathname !== targetPath || window.location.hash) {
          window.history.pushState(null, '', targetPath);
        }
      }

      if (mode === 'flip' || mode === 'instant') {
        clearStackTimers();
        clearAllAnims();
        const uid = nextUidRef.current++;
        setRoute(next);
        setStack([
          {
            uid,
            route: next,
            role: 'idle',
            durationMs: CURTAIN_DURATION_MS,
          },
        ]);
        return;
      }

      if (mode === 'favicon-rise') {
        playReveal();
      } else if (mode === 'side-next') {
        playSwipe(1);
      } else {
        playNavigate();
      }

      clearFlipTimers();
      setFlip(null);

      const isFavicon = mode === 'favicon-rise';
      const isSideNext = mode === 'side-next';
      const uid = nextUidRef.current++;
      const durationMs = isFavicon
        ? 1480
        : isSideNext
          ? SLIDE_DURATION_MS
          : CURTAIN_DURATION_MS;

      setRoute(next);

      if (isFavicon) {
        clearStackTimers();
        setStack((cur) => {
          const top = cur[cur.length - 1];
          const exiting: StackLayer = top
            ? { ...top, role: 'favicon-out', durationMs: 420 }
            : {
                uid: nextUidRef.current++,
                route: prev,
                role: 'favicon-out',
                durationMs: 420,
              };
          return [
            exiting,
            {
              uid,
              route: next,
              role: 'favicon-in',
              durationMs,
            },
          ];
        });
      } else if (isSideNext) {
        setStack((cur) => {
          const demoted = cur.map((layer) =>
            layer.role === 'exiting' || layer.role === 'slide-out'
              ? layer
              : {
                  ...layer,
                  role: 'slide-out' as const,
                  durationMs: SLIDE_DURATION_MS,
                },
          );
          const nextLayer: StackLayer = {
            uid,
            route: next,
            role: 'slide-in',
            durationMs,
          };
          return [...demoted, nextLayer].slice(-MAX_STACK_LAYERS);
        });
      } else {
        // Stacked Curtain Cascade: already-exiting layers stay untouched; current top glides down from its live Y
        setStack((cur) => {
          const demoted = cur.map((layer) =>
            layer.role === 'exiting' || layer.role === 'slide-out'
              ? layer
              : {
                  ...layer,
                  role: 'exiting' as const,
                  durationMs: CURTAIN_DURATION_MS,
                },
          );
          const nextLayer: StackLayer = {
            uid,
            route: next,
            role: 'entering',
            durationMs,
          };
          return [...demoted, nextLayer].slice(-MAX_STACK_LAYERS);
        });
      }

      const timerId = window.setTimeout(() => {
        stackTimersRef.current.delete(uid);
        setStack((cur) => {
          const idx = cur.findIndex((l) => l.uid === uid);
          if (idx === -1) return cur;
          const isLatest = idx === cur.length - 1;
          // Prune strictly older layers beneath this settled curtain
          const pruned = cur.slice(idx);
          for (const removed of cur.slice(0, idx)) {
            const oldTimer = stackTimersRef.current.get(removed.uid);
            if (oldTimer !== undefined) {
              window.clearTimeout(oldTimer);
              stackTimersRef.current.delete(removed.uid);
            }
          }
          return pruned.map((l) =>
            l.uid === uid && isLatest ? { ...l, role: 'idle' } : l,
          );
        });
      }, durationMs + 40);

      stackTimersRef.current.set(uid, timerId);
    },
    [],
  );

  // Zero-Pop FLIP Card -> Full-Screen Monograph Expansion (Projects Grid)
  const handleTileFlipToProject = useCallback(
    (payload: TileFlipPayload) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        navigate({ type: 'project', slug: payload.slug }, 'instant');
        return;
      }
      const outgoing = routeRef.current;
      clearFlipTimers();
      clearStackTimers();

      const targetProject = PROJECTS.find((p) => p.slug === payload.slug);
      const crossfadeOnLand =
        Boolean(targetProject) && targetProject!.images[0].src !== payload.imageSrc;
      const objPos =
        !crossfadeOnLand && targetProject?.coverPosition
          ? targetProject.coverPosition
          : (payload.objectPosition ?? 'center top');
      const startRect = payload.rect;

      setFlip({
        src: payload.imageSrc,
        outgoing,
        left: startRect.left,
        top: startRect.top,
        width: startRect.width,
        height: startRect.height,
        objectPosition: objPos,
        crossfadeOnLand,
        phase: 'init',
      });

      // Mount destination ProjectDetail hidden underneath veil so we measure exact hero rect
      navigate({ type: 'project', slug: payload.slug }, 'flip');

      const raf1 = requestAnimationFrame(() => {
        const dest = document.getElementById('detail-hero-media');
        const targetRect = dest
          ? dest.getBoundingClientRect()
          : {
              left: 0,
              top: 310,
              width: window.innerWidth,
              height: (window.innerWidth * 10) / 16,
            };

        const DW = Math.max(1, targetRect.width);
        const DH = Math.max(1, targetRect.height);
        const SW = Math.max(1, startRect.width);
        const SH = Math.max(1, startRect.height);
        const s = Math.max(SW / DW, SH / DH);
        const VW = DW * s;
        const VH = DH * s;
        const isCenterY = !objPos.includes('top');
        const boxLeft = startRect.left + (SW - VW) / 2;
        const boxTop = isCenterY
          ? startRect.top + (SH - VH) / 2
          : startRect.top;
        const tx = boxLeft - targetRect.left;
        const ty = boxTop - targetRect.top;
        const clipX = Math.max(0, (VW - SW) / (2 * s));
        const clipTop = isCenterY ? Math.max(0, (VH - SH) / (2 * s)) : 0;
        const clipBottom = isCenterY ? clipTop : Math.max(0, (VH - SH) / s);

        setFlip((prev) =>
          prev
            ? {
                ...prev,
                left: targetRect.left,
                top: targetRect.top,
                width: DW,
                height: DH,
                startTransform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(5)})`,
                startClipPath: `inset(${clipTop.toFixed(2)}px ${clipX.toFixed(2)}px ${clipBottom.toFixed(2)}px ${clipX.toFixed(2)}px)`,
                phase: 'expanding',
              }
            : null,
        );

        const choreographId = window.setTimeout(() => {
          setFlip((prev) => (prev ? { ...prev, phase: 'choreograph' } : null));
        }, 430);

        const landedId = window.setTimeout(() => {
          setFlip((prev) => (prev ? { ...prev, phase: 'landed' } : null));
        }, 760);

        const settledId = window.setTimeout(
          () => {
            setFlip((prev) => (prev ? { ...prev, phase: 'settled' } : null));
          },
          crossfadeOnLand ? 1060 : 820,
        );

        const clearId = window.setTimeout(() => {
          setFlip(null);
        }, 1480);

        flipTimersRef.current.push(choreographId, landedId, settledId, clearId);
      });
      flipRafsRef.current.push(raf1);
    },
    [navigate],
  );

  // Run 100% GPU-composited FLIP expansion (transform + clip-path, zero layout reflows on Firefox/Zen)
  useLayoutEffect(() => {
    if (!flip || flip.phase !== 'expanding' || !flip.startTransform || !flip.startClipPath) {
      return;
    }
    const el = flipGhostRef.current;
    if (!el) return;
    if (flipAnimRef.current) {
      flipAnimRef.current.cancel();
      flipAnimRef.current = null;
    }
    flipAnimRef.current = el.animate(
      [
        {
          transform: flip.startTransform,
          clipPath: flip.startClipPath,
        },
        {
          transform: 'translate3d(0px, 0px, 0) scale(1)',
          clipPath: 'inset(0px 0px 0px 0px)',
        },
      ],
      {
        duration: 720,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    );
  }, [flip?.phase, flip?.startTransform, flip?.startClipPath]);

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

  // Keep document.title, ambient room tone, theme-color, canonical, and meta description synced
  useEffect(() => {
    document.title = titleForRoute(route);
    setAmbientScene(bleuMode ? 'bleu' : route.type);
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.content = bleuMode ? '#002fa7' : '#ffffff';
    }
    const canonical = toPath(route);
    const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.href = `https://jbfr.vercel.app${canonical}`;
    }
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDesc) {
      if (route.type === 'project') {
        const proj = PROJECTS.find((p) => p.slug === route.slug);
        if (proj) metaDesc.content = `${proj.title} — ${proj.cardDesc}`;
      } else if (route.type === 'projects') {
        metaDesc.content =
          'Selected websites, e-commerce stores, booking platforms, and retail POS systems built by John Bryan F. Racoma, NCB.';
      } else if (route.type === 'about') {
        metaDesc.content =
          'About John Bryan F. Racoma, NCB — BS Accountancy student at USC building web systems, workflow automations, and retail tools in Cebu.';
      } else {
        metaDesc.content =
          'jbfr — Portfolio of John Bryan F. Racoma, NCB. BS Accountancy, automation workflows, e-commerce, retail ERP, and digital systems. sacré bleu.';
      }
    }
    if (window.location.hash.startsWith('#/') || window.location.pathname !== canonical) {
      window.history.replaceState(null, '', canonical);
    }
  }, [route, bleuMode]);

  // Floating pill cursor ("Klein Blue" / "Gallery White") when hovering any sacré bleu trigger on desktop
  useEffect(() => {
    const hasFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches;
    if (!hasFinePointer) return;

    let rafId = 0;
    let activeTrigger: Element | null = null;

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const p = bleuCursorPosRef.current;
      p.cx += (p.tx - p.cx) * 0.3;
      p.cy += (p.ty - p.cy) * 0.3;
      if (bleuCursorRef.current) {
        bleuCursorRef.current.style.transform = `translate3d(${p.cx + 16}px, ${p.cy - 16}px, 0)`;
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || bleuWaveRef.current) return;
      const trigger = (e.target as Element | null)?.closest('.sacre-bleu-trigger');
      if (!trigger || trigger === activeTrigger) return;
      activeTrigger = trigger;
      playHover();
      bleuCursorPosRef.current = {
        tx: e.clientX,
        ty: e.clientY,
        cx: e.clientX,
        cy: e.clientY,
      };
      if (bleuCursorRef.current) {
        bleuCursorRef.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY - 16}px, 0)`;
      }
      setBleuHovered(true);
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeTrigger || e.pointerType !== 'mouse') return;
      bleuCursorPosRef.current.tx = e.clientX;
      bleuCursorPosRef.current.ty = e.clientY;
    };

    const hideCursor = () => {
      if (!activeTrigger) return;
      activeTrigger = null;
      setBleuHovered(false);
      stopLoop();
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!activeTrigger) return;
      const next = (e.relatedTarget as Element | null)?.closest('.sacre-bleu-trigger');
      if (next === activeTrigger) return;
      hideCursor();
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', hideCursor);
    return () => {
      stopLoop();
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', hideCursor);
    };
  }, []);

  useEffect(() => {
    setBleuHovered(false);
    bottomBlurRef.current?.classList.remove('is-at-bottom');
  }, [route, bleuWave]);

  // Listen for "sacré bleu" Yves Klein Blue easter egg triggers
  useEffect(() => {
    const onToggleBleu = (e: Event) => {
      if (bleuWaveRef.current) return;
      const detail = (e as CustomEvent<{ x: number; y: number } | undefined>).detail;
      const next = !bleuModeRef.current;
      if (next) {
        void document.fonts?.load('18px "VT323"').catch(() => {});
      }
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        playWaveBurst();
        setBleuMode(next);
        document.documentElement.dataset.theme = next ? 'bleu' : '';
        return;
      }
      playWaveGather();
      setBleuWave({
        x: detail?.x ?? window.innerWidth / 2,
        y: detail?.y ?? window.innerHeight / 2,
        mode: 'center',
        variant: 'bleu',
        // Incoming color fills inside the expanding wave (Klein Blue or Gallery White)
        wipeColor: next ? [0, 47 / 255, 167 / 255] : [1, 1, 1],
        nextMode: next,
      });
    };
    window.addEventListener('jbfr-toggle-bleu', onToggleBleu);
    const onEscBleu = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && bleuModeRef.current && !bleuWaveRef.current) {
        window.dispatchEvent(new CustomEvent('jbfr-toggle-bleu'));
      }
    };
    window.addEventListener('keydown', onEscBleu);
    const onScrollEdge = (e: Event) => {
      const el = bottomBlurRef.current;
      if (!el) return;
      const detail = (e as CustomEvent<{ y: number; maxScroll?: number }>).detail;
      if (typeof detail.maxScroll === 'number') {
        const atBottom =
          detail.maxScroll <= 12 || detail.y >= detail.maxScroll - 24;
        el.classList.toggle('is-at-bottom', atBottom);
      }
    };
    window.addEventListener('smooth-scroll-frame', onScrollEdge);
    return () => {
      window.removeEventListener('jbfr-toggle-bleu', onToggleBleu);
      window.removeEventListener('keydown', onEscBleu);
      window.removeEventListener('smooth-scroll-frame', onScrollEdge);
    };
  }, []);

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
      clearAllAnims();
    };
  }, [navigate]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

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

  // Keep single persistent progressive edge blur active on scrollable routes & mid-transition (never remounting 14 blur textures per click!)
  const hasScrollableContent =
    route.type !== 'home' || stack.some((l) => l.route.type !== 'home');
  const showEdgeBlur = hasScrollableContent || Boolean(showFlipGhost);

  const enterDelayOf = (role?: LayerRole, hasFlip = false): number => {
    if (hasFlip) return 480;
    if (role === 'entering') return 740;
    if (role === 'slide-in') return 660;
    if (role === 'favicon-in') return 560;
    return 80;
  };

  const renderPage = (
    r: ActiveRoute,
    isOutgoing = false,
    layerRole?: LayerRole,
  ) => {
    if (r.type === 'home') {
      return (
        <CreativeSpace
          skipIntro={isOutgoing || introDone}
          isOutgoing={isOutgoing}
          onIntroComplete={handleIntroComplete}
          onSelectFavicon={(slug) =>
            navigate({ type: 'project', slug }, 'favicon-rise')
          }
        />
      );
    }
    const textEnterDelay = isOutgoing ? 0 : enterDelayOf(layerRole, Boolean(flip));
    if (r.type === 'projects') {
      return (
        <ProjectsIndex
          projects={PROJECTS}
          isOutgoing={isOutgoing}
          enterDelayMs={textEnterDelay}
          onSelectProject={handleTileFlipToProject}
        />
      );
    }
    if (r.type === 'about') {
      return (
        <AboutPage
          isOutgoing={isOutgoing}
          enterDelayMs={textEnterDelay}
          onSelectProject={(slug) => navigate({ type: 'project', slug })}
        />
      );
    }
    const proj = PROJECTS.find((p) => p.slug === r.slug) ?? PROJECTS[0];
    const layerTransitionClass = isOutgoing
      ? ''
      : `${activeFlipClass} ${layerRole === 'favicon-in' ? 'route-layer--favicon-rise' : ''} ${layerRole === 'entering' || layerRole === 'slide-in' ? 'route-layer--curtain-chrome' : ''}`.trim();
    return (
      <ProjectDetail
        project={proj}
        projects={PROJECTS}
        isOutgoing={isOutgoing}
        enterDelayMs={textEnterDelay}
        transitionClass={layerTransitionClass}
        onBack={() => navigate({ type: projectOriginRef.current })}
        onSelectProject={(slug) => navigate({ type: 'project', slug }, 'side-next')}
      />
    );
  };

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
            className="route-layer route-layer--flip-bg"
            aria-hidden="true"
          >
            {renderPage(flip.outgoing, true)}
          </div>
        )}

        {/* Stacked Curtain Cascade: GPU-composited WAAPI layers */}
        {stack.map((layer, index) => {
          const isTop = index === stack.length - 1;
          const isOut =
            !isTop ||
            layer.role === 'exiting' ||
            layer.role === 'slide-out' ||
            layer.role === 'favicon-out';
          const classes = [
            'route-layer',
            isTop ? activeFlipClass : '',
            layer.role === 'favicon-in' ? 'route-layer--favicon-rise' : '',
            layer.role === 'exiting' ? 'route-layer--outgoing route-layer--pda-out' : '',
            layer.role === 'slide-out' ? 'route-layer--outgoing route-layer--slide-out' : '',
            layer.role === 'slide-in' ? 'route-layer--slide-in' : '',
            layer.role === 'favicon-out' ? 'route-layer--outgoing' : '',
            layer.role === 'entering' ? 'route-layer--pda-in' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={layer.uid}
              ref={(el) => {
                if (el) layerElsRef.current.set(layer.uid, el);
                else layerElsRef.current.delete(layer.uid);
              }}
              className={classes}
              style={{ zIndex: index + 1 }}
              aria-hidden={isOut || undefined}
            >
              {renderPage(layer.route, isOut, layer.role)}
              {layer.role === 'exiting' && (
                <div
                  ref={(el) => {
                    if (el) veilElsRef.current.set(layer.uid, el);
                    else veilElsRef.current.delete(layer.uid);
                  }}
                  className="route-layer__veil"
                  aria-hidden="true"
                />
              )}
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
          ref={flipGhostRef}
          className={`flip-ghost ${flip.phase !== 'init' ? 'is-expanded' : ''} ${
            flip.phase === 'landed' && flip.crossfadeOnLand ? 'is-crossfading' : ''
          }`}
          style={{
            left: flip.left,
            top: flip.top,
            width: flip.width,
            height: flip.height,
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
              decoding="sync"
              style={{ objectPosition: flip.objectPosition }}
            />
          </picture>
        </div>
      )}

      {/* Single Persistent Progressive Edge Blur Shell (Zero GPU Texture Reallocation During Drops) */}
      <div
        className={`edge-blur edge-blur--top edge-blur--shell ${showEdgeBlur ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        {BLUR_LAYERS.map((i) => (
          <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
        ))}
      </div>
      <div
        ref={bottomBlurRef}
        className={`edge-blur edge-blur--bottom edge-blur--shell ${showEdgeBlur ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        {BLUR_LAYERS.map((i) => (
          <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
        ))}
      </div>

      {/* Floating dot cursor pill for sacré bleu triggers */}
      <div
        ref={bleuCursorRef}
        className={`view-cursor view-cursor--bleu ${bleuHovered && !bleuWave ? 'is-visible' : ''}`}
        aria-hidden="true"
      >
        <span className={`bleu-cursor-dot ${bleuMode ? 'is-white' : ''}`} />
      </div>

      {/* Wayfinding exit pill for sacré bleu CRT mode (§16) */}
      {bleuMode && !bleuWave && (
        <button
          type="button"
          className="ui-pill bleu-exit-pill"
          aria-label="Exit sacré bleu CRT mode"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            window.dispatchEvent(
              new CustomEvent('jbfr-toggle-bleu', {
                detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
              }),
            );
          }}
        >
          Exit CRT
        </button>
      )}

      {/* Yves Klein International Blue ("sacré bleu") WebGL Wave Edition Wash */}
      {bleuWave && (
        <WaveRevealOverlay
          trigger={bleuWave}
          zIndexClass="beui-wave-bleu"
          onRelease={playWaveBurst}
          onCovered={() => {
            setBleuMode(bleuWave.nextMode);
            document.documentElement.dataset.theme = bleuWave.nextMode ? 'bleu' : '';
          }}
          onComplete={() => setBleuWave(null)}
        />
      )}
    </>
  );
}
