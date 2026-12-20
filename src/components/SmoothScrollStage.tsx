import { ReactNode, useEffect, useRef } from 'react';

interface SmoothScrollStageProps {
  children: ReactNode;
  resetKey: string;
  rememberScroll?: boolean;
  disabled?: boolean;
}

// Persistent per-view scroll memory so Back restores the exact previous scroll offset
const scrollMemory = new Map<string, number>();

const BLUR_LAYERS = [0, 1, 2, 3, 4, 5, 6];

export function SmoothScrollStage({
  children,
  resetKey,
  rememberScroll = false,
  disabled = false,
}: SmoothScrollStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  const initialY = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;

  const scrollState = useRef({
    targetY: initialY,
    currentY: initialY,
    touchLastY: 0,
    touchLastTime: 0,
    touchVel: 0,
    touchActive: false,
    lastWrittenY: -1,
    disabled,
    tween: null as null | { from: number; to: number; start: number; dur: number },
  });

  scrollState.current.disabled = disabled;

  useEffect(() => {
    const saved = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;
    scrollState.current.targetY = saved;
    scrollState.current.currentY = saved;
    scrollState.current.touchVel = 0;
    scrollState.current.lastWrittenY = saved;
    if (contentRef.current) {
      contentRef.current.style.transform = `translate3d(0, ${-saved}px, 0)`;
    }
  }, [resetKey, rememberScroll]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const isDesktopSmooth = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const updateProgress = (y: number, max: number) => {
      if (!progressRef.current) return;
      const pct = max > 20 ? Math.max(0, Math.min(1, y / max)) : 0;
      progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      progressRef.current.style.opacity = pct > 0.004 ? '1' : '0';
    };

    const parallaxNodes =
      isDesktopSmooth && !reducedMotion
        ? Array.from(content.querySelectorAll<HTMLElement>('[data-parallax]'))
        : [];

    const updateParallax = () => {
      if (parallaxNodes.length === 0) return;
      const vpRect = viewport.getBoundingClientRect();
      const vpCenter = vpRect.top + vpRect.height * 0.5;
      const halfH = vpRect.height * 0.5 || 1;
      for (const el of parallaxNodes) {
        const parent =
          el.closest<HTMLElement>('.detail-mat-frame, .detail-full-media') ??
          el.parentElement;
        if (!parent) continue;
        const r = parent.getBoundingClientRect();
        if (r.bottom < vpRect.top - 120 || r.top > vpRect.bottom + 120) continue;
        const center = r.top + r.height * 0.5;
        const norm = Math.max(-1, Math.min(1, (center - vpCenter) / halfH));
        const shiftY = norm * -16;
        const scale = 1.055 - Math.abs(norm) * 0.015;
        el.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
    };

    let pendingReveals: HTMLElement[] = Array.from(
      content.querySelectorAll<HTMLElement>('[data-reveal]'),
    );

    const checkReveals = () => {
      if (pendingReveals.length === 0) return;
      const vpRect = viewport.getBoundingClientRect();
      const threshold = vpRect.top + vpRect.height * 0.94;
      const next: HTMLElement[] = [];
      for (const el of pendingReveals) {
        if (el.getBoundingClientRect().top <= threshold) {
          el.classList.add('is-revealed');
        } else {
          next.push(el);
        }
      }
      pendingReveals = next;
    };

    // Mobile / touch devices: native OS momentum scroll (no JS touch hijacking)
    if (!isDesktopSmooth) {
      content.style.transform = '';
      const saved = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;
      if (saved > 0) viewport.scrollTop = saved;

      let prevY = viewport.scrollTop;
      const onMobileScroll = () => {
        const y = viewport.scrollTop;
        const velocity = y - prevY;
        prevY = y;
        if (rememberScroll && !scrollState.current.disabled) {
          scrollMemory.set(resetKey, y);
        }
        const max = Math.max(0, content.scrollHeight - viewport.clientHeight);
        updateProgress(y, max);
        checkReveals();
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: { y, velocity },
          }),
        );
      };

      const onMobileScrollTo = (e: Event) => {
        if (scrollState.current.disabled) return;
        const y = (e as CustomEvent<number>).detail;
        if (typeof y === 'number' && !Number.isNaN(y)) {
          viewport.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      };

      const ro = new ResizeObserver(() => {
        if (rememberScroll && viewport.scrollTop === 0) {
          const mem = scrollMemory.get(resetKey);
          if (mem && mem > 0) viewport.scrollTop = mem;
        }
        checkReveals();
      });
      ro.observe(content);
      requestAnimationFrame(checkReveals);

      viewport.addEventListener('scroll', onMobileScroll, { passive: true });
      window.addEventListener('smooth-scroll-to', onMobileScrollTo);
      return () => {
        ro.disconnect();
        viewport.removeEventListener('scroll', onMobileScroll);
        window.removeEventListener('smooth-scroll-to', onMobileScrollTo);
      };
    }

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
      scrollState.current.tween = null;
      scrollState.current.targetY += e.deltaY * 1.05;
      clampTarget();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (scrollState.current.disabled) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const isInteractiveControl =
        tag === 'BUTTON' ||
        tag === 'A' ||
        target?.getAttribute('role') === 'button';
      const step = viewport.clientHeight * 0.72;
      scrollState.current.tween = null;
      if (e.key === 'ArrowDown') {
        scrollState.current.targetY += 120;
        clampTarget();
      } else if (e.key === 'ArrowUp') {
        scrollState.current.targetY -= 120;
        clampTarget();
      } else if (e.key === 'PageDown' || (e.key === ' ' && !isInteractiveControl)) {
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
      if (scrollState.current.disabled) return;
      const y = (e as CustomEvent<number>).detail;
      if (typeof y === 'number' && !Number.isNaN(y)) {
        const to = Math.min(Math.max(0, y), getMaxScroll());
        const from = scrollState.current.currentY;
        scrollState.current.tween = {
          from,
          to,
          start: performance.now(),
          dur: Math.min(1500, 750 + Math.abs(to - from) * 0.4),
        };
      }
    };

    // Absorb any browser-initiated native scroll (e.g. Tab focus / scrollIntoView)
    const onNativeScroll = () => {
      if (viewport.scrollTop !== 0) {
        const delta = viewport.scrollTop;
        viewport.scrollTop = 0;
        if (!scrollState.current.disabled) {
          scrollState.current.targetY += delta;
          clampTarget();
        }
      }
      if (viewport.scrollLeft !== 0) {
        viewport.scrollLeft = 0;
      }
    };

    viewport.addEventListener('scroll', onNativeScroll, { passive: true });
    viewport.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('smooth-scroll-to', onScrollTo);

    const ro = new ResizeObserver(() => {
      clampTarget();
      if (rememberScroll) {
        const saved = scrollMemory.get(resetKey);
        if (saved && scrollState.current.currentY === 0 && getMaxScroll() > 0) {
          const clamped = Math.min(saved, getMaxScroll());
          scrollState.current.targetY = clamped;
          scrollState.current.currentY = clamped;
        }
      }
      checkReveals();
    });
    ro.observe(content);
    requestAnimationFrame(() => {
      checkReveals();
      updateParallax();
      updateProgress(scrollState.current.currentY, getMaxScroll());
    });

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const st = scrollState.current;
      clampTarget();

      if (st.tween) {
        const t = Math.min(1, (performance.now() - st.tween.start) / st.tween.dur);
        const e = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
        st.currentY = st.targetY = st.tween.from + (st.tween.to - st.tween.from) * e;
        if (t >= 1) st.tween = null;
      } else {
        const diff = st.targetY - st.currentY;
        st.currentY += diff * 0.095;
        if (Math.abs(diff) < 0.05) {
          st.currentY = st.targetY;
        }
      }

      if (rememberScroll && !st.disabled && getMaxScroll() > 0) {
        scrollMemory.set(resetKey, st.currentY);
      }

      const roundedY = Math.round(st.currentY * 20) / 20;
      if (roundedY !== st.lastWrittenY) {
        st.lastWrittenY = roundedY;
        content.style.transform = `translate3d(0, ${-roundedY}px, 0)`;
        updateProgress(roundedY, getMaxScroll());
        updateParallax();
        checkReveals();
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: { y: roundedY, velocity: st.targetY - st.currentY },
          }),
        );
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      viewport.removeEventListener('scroll', onNativeScroll);
      viewport.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('smooth-scroll-to', onScrollTo);
    };
  }, [resetKey, rememberScroll]);

  return (
    <div className="smooth-stage">
      <div ref={viewportRef} className="smooth-viewport">
        <div ref={contentRef} className="smooth-content">
          {children}
        </div>
      </div>

      {/* Universal 7-Step Progressive Edge Blur (Pinned Outside Scroll Container for Native Mobile Scroll) */}
      {!disabled && (
        <>
          <div ref={progressRef} className="scroll-progress" aria-hidden="true" />
          <div className="edge-blur edge-blur--top" aria-hidden="true">
            {BLUR_LAYERS.map((i) => (
              <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
            ))}
          </div>

          <div className="edge-blur edge-blur--bottom" aria-hidden="true">
            {BLUR_LAYERS.map((i) => (
              <div key={i} className={`edge-blur__layer edge-blur__layer--${i}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
