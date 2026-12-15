import { ReactNode, useEffect, useId, useRef } from 'react';

interface SmoothScrollStageProps {
  children: ReactNode;
  resetKey: string;
  rememberScroll?: boolean;
  disabled?: boolean;
}

// Persistent per-view scroll memory so Back restores the exact previous scroll offset
const scrollMemory = new Map<string, number>();

const BLUR_LAYERS = [0, 1, 2, 3, 4, 5, 6];

// Generate a PNG cylindrical glass lens displacement map (sag(t) = 1 - sqrt(1 - t^2))
// PNG data URIs rasterize reliably inside Chromium's Skia backdrop-filter: url(#...) pipeline.
function buildCylindricalLensPngUri(isTop: boolean): string {
  if (typeof document === 'undefined') return '';
  const width = 4;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(width, height);
  const data = img.data;
  for (let y = 0; y < height; y++) {
    // t = 1 at outer viewport border, 0 at inner ~8% boundary (dsag/dt = 0 at seam)
    const u = y / (height - 1);
    const t = isTop ? 1 - u : u;
    const sag = 1 - Math.sqrt(Math.max(0, 1 - t * t));
    // Encode vertical displacement in Green channel (128 = neutral in sRGB)
    const g = isTop
      ? Math.min(255, Math.round(128 + sag * 127))
      : Math.max(0, Math.round(128 - sag * 127));
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = 128; // R: neutral X
      data[idx + 1] = g; // G: smooth cylindrical Y refraction
      data[idx + 2] = 128; // B: neutral
      data[idx + 3] = 255; // A: opaque
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

const TOP_LENS_URI = buildCylindricalLensPngUri(true);
const BOTTOM_LENS_URI = buildCylindricalLensPngUri(false);
// Chromium-based browsers (Chrome, Arc, Edge, Brave) render SVG backdrop-filter: url(#...)
const SUPPORTS_SVG_BACKDROP =
  typeof window !== 'undefined' &&
  'chrome' in window &&
  !/Firefox/i.test(navigator.userAgent);

export function SmoothScrollStage({
  children,
  resetKey,
  rememberScroll = false,
  disabled = false,
}: SmoothScrollStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const uid = useId().replace(/:/g, '');
  const topFilterId = `lens-top-${uid}`;
  const bottomFilterId = `lens-bottom-${uid}`;

  const initialY = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;

  const scrollState = useRef({
    targetY: initialY,
    currentY: initialY,
    smoothBoost: 0,
    touchLastY: 0,
    touchLastTime: 0,
    touchVel: 0,
    touchActive: false,
    lastWrittenY: -1,
    lastWrittenBoost: -1,
    disabled,
  });

  scrollState.current.disabled = disabled;

  useEffect(() => {
    const saved = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;
    scrollState.current.targetY = saved;
    scrollState.current.currentY = saved;
    scrollState.current.smoothBoost = 0;
    scrollState.current.touchVel = 0;
    scrollState.current.lastWrittenY = saved;
    scrollState.current.lastWrittenBoost = 0;
    if (contentRef.current) {
      contentRef.current.style.transform = `translate3d(0, ${-saved}px, 0)`;
    }
    if (viewportRef.current) {
      viewportRef.current.style.setProperty('--blur-boost', '0');
    }
  }, [resetKey, rememberScroll]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const getMaxScroll = () =>
      Math.max(0, content.scrollHeight - viewport.clientHeight);

    const clampTarget = () => {
      const max = getMaxScroll();
      if (scrollState.current.targetY < 0) scrollState.current.targetY = 0;
      if (scrollState.current.targetY > max) scrollState.current.targetY = max;
      if (scrollState.current.currentY < 0) scrollState.current.currentY = 0;
      if (scrollState.current.currentY > max) scrollState.current.currentY = max;
    };

    const onWheel = (e: WheelEvent) => {
      if (scrollState.current.disabled) return;
      e.preventDefault();
      scrollState.current.touchVel = 0;
      scrollState.current.targetY += e.deltaY * 1.05;
      clampTarget();
    };

    // Instant 1:1 mobile touch tracking + natural release inertia (no sluggish drag!)
    const onTouchStart = (e: TouchEvent) => {
      if (scrollState.current.disabled) return;
      scrollState.current.touchActive = true;
      scrollState.current.touchVel = 0;
      scrollState.current.touchLastY = e.touches[0].clientY;
      scrollState.current.touchLastTime = performance.now();
      scrollState.current.targetY = scrollState.current.currentY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!scrollState.current.touchActive || scrollState.current.disabled) return;
      const now = performance.now();
      const y = e.touches[0].clientY;
      const dy = scrollState.current.touchLastY - y;
      const dt = Math.max(8, now - scrollState.current.touchLastTime);
      scrollState.current.touchLastY = y;
      scrollState.current.touchLastTime = now;

      // Track finger 1:1 immediately
      scrollState.current.targetY += dy;
      scrollState.current.currentY = scrollState.current.targetY;
      clampTarget();

      // Velocity in pixels per 16ms frame
      const instVel = (dy / dt) * 16;
      scrollState.current.touchVel =
        scrollState.current.touchVel * 0.45 + instVel * 0.55;
    };

    const onTouchEnd = () => {
      if (!scrollState.current.touchActive) return;
      scrollState.current.touchActive = false;
      // Convert release velocity into smooth fling momentum
      if (Math.abs(scrollState.current.touchVel) > 0.8) {
        scrollState.current.targetY =
          scrollState.current.currentY + scrollState.current.touchVel * 14;
        clampTarget();
      }
      scrollState.current.touchVel = 0;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (scrollState.current.disabled) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const step = viewport.clientHeight * 0.72;
      if (e.key === 'ArrowDown') {
        scrollState.current.targetY += 120;
        clampTarget();
      } else if (e.key === 'ArrowUp') {
        scrollState.current.targetY -= 120;
        clampTarget();
      } else if (e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        scrollState.current.targetY += step;
        clampTarget();
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollState.current.targetY -= step;
        clampTarget();
      } else if (e.key === 'Home') {
        scrollState.current.targetY = 0;
      } else if (e.key === 'End') {
        scrollState.current.targetY = getMaxScroll();
      }
    };

    const onScrollTo = (e: Event) => {
      const y = (e as CustomEvent<number>).detail;
      if (typeof y === 'number' && !Number.isNaN(y)) {
        scrollState.current.targetY = y;
        clampTarget();
      }
    };

    viewport.addEventListener('wheel', onWheel, { passive: false });
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: true });
    viewport.addEventListener('touchend', onTouchEnd);
    viewport.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('smooth-scroll-to', onScrollTo);

    const ro = new ResizeObserver(() => {
      clampTarget();
      // Re-apply saved scroll offset once images finish sizing content
      if (rememberScroll) {
        const saved = scrollMemory.get(resetKey);
        if (saved && scrollState.current.currentY === 0 && getMaxScroll() > 0) {
          const clamped = Math.min(saved, getMaxScroll());
          scrollState.current.targetY = clamped;
          scrollState.current.currentY = clamped;
        }
      }
    });
    ro.observe(content);

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const st = scrollState.current;
      clampTarget();

      let speedSignal = 0;
      if (!st.touchActive) {
        const diff = st.targetY - st.currentY;
        st.currentY += diff * 0.095;
        if (Math.abs(diff) < 0.05) {
          st.currentY = st.targetY;
        }
        speedSignal = Math.abs(diff) / 240;
      } else {
        speedSignal = Math.abs(st.touchVel) / 22;
      }

      const targetBoost = Math.min(1, speedSignal);
      st.smoothBoost += (targetBoost - st.smoothBoost) * 0.14;
      if (st.smoothBoost < 0.002) st.smoothBoost = 0;

      if (rememberScroll && !st.disabled && getMaxScroll() > 0) {
        scrollMemory.set(resetKey, st.currentY);
      }

      const roundedY = Math.round(st.currentY * 20) / 20;
      if (roundedY !== st.lastWrittenY) {
        st.lastWrittenY = roundedY;
        content.style.transform = `translate3d(0, ${-roundedY}px, 0)`;
      }

      const roundedBoost = Math.round(st.smoothBoost * 1000) / 1000;
      if (roundedBoost !== st.lastWrittenBoost) {
        st.lastWrittenBoost = roundedBoost;
        viewport.style.setProperty('--blur-boost', String(roundedBoost));
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('smooth-scroll-to', onScrollTo);
    };
  }, [resetKey, rememberScroll]);

  return (
    <div ref={viewportRef} className="smooth-viewport">
      {/* Physical Cylindrical Glass Lens + 3-Channel Snell/Cauchy RGB Dispersion */}
      <svg className="refract-svg-defs" aria-hidden="true">
        <defs>
          {[
            { id: topFilterId, href: TOP_LENS_URI },
            { id: bottomFilterId, href: BOTTOM_LENS_URI },
          ].map(({ id, href }) => (
            <filter
              key={id}
              id={id}
              filterUnits="objectBoundingBox"
              primitiveUnits="objectBoundingBox"
              x="0"
              y="0"
              width="1"
              height="1"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={href}
                result="sagMap"
                preserveAspectRatio="none"
                x="0"
                y="0"
                width="1"
                height="1"
              />
              {/* Red wavelength (lowest refractive index — bends least) */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="sagMap"
                scale="0.048"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispR"
              />
              <feColorMatrix
                in="dispR"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="rChan"
              />
              {/* Green wavelength (medium refractive index) */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="sagMap"
                scale="0.068"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispG"
              />
              <feColorMatrix
                in="dispG"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="gChan"
              />
              {/* Blue wavelength (highest refractive index — bends most, ripping RGB apart) */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="sagMap"
                scale="0.092"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispB"
              />
              <feColorMatrix
                in="dispB"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="bChan"
              />
              <feBlend in="rChan" in2="gChan" mode="screen" result="rg" />
              <feBlend in="rg" in2="bChan" mode="screen" result="prism" />
              <feColorMatrix in="prism" type="saturate" values="1.16" result="vivid" />
              <feGaussianBlur in="vivid" stdDeviation="0.0005 0.015" />
            </filter>
          ))}
        </defs>
      </svg>

      <div ref={contentRef} className="smooth-content">
        {children}
      </div>

      {/* Viewport-Level Top & Bottom Optical Prism Glass Bevel (Chromium SVG Lens + Safari/Mobile Fallback) */}
      {!disabled && (
        <>
          <div className="edge-blur edge-blur--top" aria-hidden="true">
            {SUPPORTS_SVG_BACKDROP ? (
              <div
                className="edge-blur__refract edge-blur__refract--top"
                style={{
                  backdropFilter: `url(#${topFilterId})`,
                  WebkitBackdropFilter: `url(#${topFilterId})`,
                }}
              />
            ) : (
              BLUR_LAYERS.map((i) => (
                <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
              ))
            )}
          </div>

          <div className="edge-blur edge-blur--bottom" aria-hidden="true">
            {SUPPORTS_SVG_BACKDROP ? (
              <div
                className="edge-blur__refract edge-blur__refract--bottom"
                style={{
                  backdropFilter: `url(#${bottomFilterId})`,
                  WebkitBackdropFilter: `url(#${bottomFilterId})`,
                }}
              />
            ) : (
              BLUR_LAYERS.map((i) => (
                <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
