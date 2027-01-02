import { ReactNode, useEffect, useRef } from 'react';

interface SmoothScrollStageProps {
  children: ReactNode;
  resetKey: string;
  rememberScroll?: boolean;
  disabled?: boolean;
}

// Persistent per-view scroll memory so Back restores the exact previous scroll offset
const scrollMemory = new Map<string, number>();

export function SmoothScrollStage({
  children,
  resetKey,
  rememberScroll = false,
  disabled = false,
}: SmoothScrollStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const initialY = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;

  const scrollState = useRef({
    targetY: initialY,
    currentY: initialY,
    lastWrittenY: -1,
    disabled,
    tween: null as null | { from: number; to: number; start: number; dur: number },
  });

  scrollState.current.disabled = disabled;

  useEffect(() => {
    const saved = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;
    scrollState.current.targetY = saved;
    scrollState.current.currentY = saved;
    scrollState.current.lastWrittenY = saved;
    if (
      contentRef.current &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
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
      const emitMobileScroll = () => {
        const y = viewport.scrollTop;
        const velocity = y - prevY;
        prevY = y;
        if (rememberScroll && !scrollState.current.disabled) {
          scrollMemory.set(resetKey, y);
        }
        checkReveals();
        const maxScroll = Math.max(0, content.scrollHeight - viewport.clientHeight);
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: { y, velocity, maxScroll },
          }),
        );
      };
      const onMobileScroll = () => emitMobileScroll();
      requestAnimationFrame(() => {
        if (!scrollState.current.disabled) emitMobileScroll();
      });

      let mobileTweenRaf = 0;
      const cancelMobileTween = () => {
        if (mobileTweenRaf) {
          cancelAnimationFrame(mobileTweenRaf);
          mobileTweenRaf = 0;
        }
      };

      const onMobileScrollTo = (e: Event) => {
        if (scrollState.current.disabled) return;
        const y = (e as CustomEvent<number>).detail;
        if (typeof y !== 'number' || Number.isNaN(y)) return;
        cancelMobileTween();
        const max = Math.max(0, content.scrollHeight - viewport.clientHeight);
        const to = Math.min(Math.max(0, y), max);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          viewport.scrollTop = to;
          return;
        }
        const from = viewport.scrollTop;
        const dur = Math.min(1500, 750 + Math.abs(to - from) * 0.4);
        const start = performance.now();
        const step = (now: number) => {
          if (scrollState.current.disabled) {
            mobileTweenRaf = 0;
            return;
          }
          const t = Math.min(1, (now - start) / dur);
          const eased = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
          viewport.scrollTop = from + (to - from) * eased;
          if (t < 1) {
            mobileTweenRaf = requestAnimationFrame(step);
          } else {
            mobileTweenRaf = 0;
          }
        };
        mobileTweenRaf = requestAnimationFrame(step);
      };

      const ro = new ResizeObserver(() => {
        if (rememberScroll && viewport.scrollTop === 0) {
          const mem = scrollMemory.get(resetKey);
          if (mem && mem > 0) viewport.scrollTop = mem;
        }
        checkReveals();
        if (!scrollState.current.disabled) emitMobileScroll();
      });
      ro.observe(content);
      requestAnimationFrame(checkReveals);

      viewport.addEventListener('scroll', onMobileScroll, { passive: true });
      viewport.addEventListener('touchstart', cancelMobileTween, { passive: true });
      window.addEventListener('smooth-scroll-to', onMobileScrollTo);
      return () => {
        cancelMobileTween();
        ro.disconnect();
        viewport.removeEventListener('scroll', onMobileScroll);
        viewport.removeEventListener('touchstart', cancelMobileTween);
        window.removeEventListener('smooth-scroll-to', onMobileScrollTo);
      };
    }

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let cachedContentH = content.scrollHeight;
    let cachedViewportH = viewport.clientHeight;
    const getMaxScroll = () => Math.max(0, cachedContentH - cachedViewportH);

    const clampTarget = () => {
      const max = getMaxScroll();
      if (scrollState.current.targetY < 0) scrollState.current.targetY = 0;
      if (scrollState.current.targetY > max) scrollState.current.targetY = max;
      if (scrollState.current.currentY < 0) scrollState.current.currentY = 0;
      if (scrollState.current.currentY > max) scrollState.current.currentY = max;
    };

    let rafId = 0;
    let lastFrameTime = 0;

    const writeTransform = (y: number, velocity: number) => {
      const roundedY = Math.round(y * 100) / 100;
      if (roundedY !== scrollState.current.lastWrittenY) {
        scrollState.current.lastWrittenY = roundedY;
        content.style.transform = `translate3d(0, ${-roundedY}px, 0)`;
        checkReveals();
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: {
              y: roundedY,
              velocity,
              maxScroll: getMaxScroll(),
            },
          }),
        );
      }
    };

    const tick = (now: number) => {
      const st = scrollState.current;
      if (st.disabled) {
        rafId = 0;
        return;
      }

      const dt = lastFrameTime
        ? Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000))
        : 1 / 60;
      lastFrameTime = now;

      let stillMoving = false;

      if (st.tween) {
        const t = Math.min(1, (now - st.tween.start) / st.tween.dur);
        const e = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
        st.currentY = st.targetY = st.tween.from + (st.tween.to - st.tween.from) * e;
        if (t >= 1) {
          st.tween = null;
        } else {
          stillMoving = true;
        }
      } else {
        const diff = st.targetY - st.currentY;
        if (reducedMotion || Math.abs(diff) < 0.08) {
          st.currentY = st.targetY;
        } else {
          // Frame-rate-independent Lenis-style exponential damping (identical glide on 60/120/144/240Hz)
          const factor = 1 - Math.exp(-4.8 * dt);
          st.currentY += diff * factor;
          stillMoving = true;
        }
      }

      if (rememberScroll && !st.disabled && getMaxScroll() > 0) {
        scrollMemory.set(resetKey, st.currentY);
      }

      writeTransform(st.currentY, st.targetY - st.currentY);

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (scrollState.current.disabled) return;
      if (!rafId) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const isInsideScrollableOverlay = (target: EventTarget | null, deltaY: number): boolean => {
      let el = target instanceof HTMLElement ? target : null;
      while (el && el !== viewport && el !== document.body) {
        if (el.scrollHeight > el.clientHeight + 2) {
          const overflowY = getComputedStyle(el).overflowY;
          if (overflowY === 'auto' || overflowY === 'scroll') {
            const canScrollDown = deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1;
            const canScrollUp = deltaY < 0 && el.scrollTop > 1;
            if (canScrollDown || canScrollUp) return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (scrollState.current.disabled || e.ctrlKey) return;
      if (isInsideScrollableOverlay(e.target, e.deltaY)) return;
      e.preventDefault();
      scrollState.current.tween = null;
      const modeScale =
        e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? viewport.clientHeight : 1;
      scrollState.current.targetY += e.deltaY * modeScale * 1.1;
      clampTarget();
      wake();
    };

    // Support touchscreens on desktop/2-in-1 laptops with the same silky inertia
    let lastTouchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (scrollState.current.disabled || e.touches.length !== 1) return;
      scrollState.current.tween = null;
      lastTouchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (scrollState.current.disabled || lastTouchY === null || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = lastTouchY - y;
      lastTouchY = y;
      scrollState.current.targetY += dy * 1.35;
      clampTarget();
      wake();
    };
    const onTouchEnd = () => {
      lastTouchY = null;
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
      if (e.key === 'ArrowDown') {
        scrollState.current.tween = null;
        scrollState.current.targetY += 120;
        clampTarget();
        wake();
      } else if (e.key === 'ArrowUp') {
        scrollState.current.tween = null;
        scrollState.current.targetY -= 120;
        clampTarget();
        wake();
      } else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !isInteractiveControl)) {
        e.preventDefault();
        scrollState.current.tween = null;
        scrollState.current.targetY += step;
        clampTarget();
        wake();
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !isInteractiveControl)) {
        e.preventDefault();
        scrollState.current.tween = null;
        scrollState.current.targetY -= step;
        clampTarget();
        wake();
      } else if (e.key === 'Home') {
        scrollState.current.tween = null;
        scrollState.current.targetY = 0;
        wake();
      } else if (e.key === 'End') {
        scrollState.current.tween = null;
        scrollState.current.targetY = getMaxScroll();
        wake();
      }
    };

    const onScrollTo = (e: Event) => {
      if (scrollState.current.disabled) return;
      const y = (e as CustomEvent<number>).detail;
      if (typeof y === 'number' && !Number.isNaN(y)) {
        const to = Math.min(Math.max(0, y), getMaxScroll());
        if (reducedMotion) {
          scrollState.current.tween = null;
          scrollState.current.targetY = to;
          scrollState.current.currentY = to;
          writeTransform(to, 0);
          return;
        }
        const from = scrollState.current.currentY;
        scrollState.current.tween = {
          from,
          to,
          start: performance.now(),
          dur: Math.min(1500, 750 + Math.abs(to - from) * 0.4),
        };
        wake();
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
          wake();
        }
      }
      if (viewport.scrollLeft !== 0) {
        viewport.scrollLeft = 0;
      }
    };

    viewport.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: true });
    viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('smooth-scroll-to', onScrollTo);

    const ro = new ResizeObserver(() => {
      cachedContentH = content.scrollHeight;
      cachedViewportH = viewport.clientHeight;
      clampTarget();
      if (rememberScroll) {
        const saved = scrollMemory.get(resetKey);
        if (saved && scrollState.current.currentY === 0 && getMaxScroll() > 0) {
          const clamped = Math.min(saved, getMaxScroll());
          scrollState.current.targetY = clamped;
          scrollState.current.currentY = clamped;
        }
      }
      if (!scrollState.current.disabled) {
        if (
          Math.abs(scrollState.current.currentY - scrollState.current.lastWrittenY) > 0.01
        ) {
          writeTransform(scrollState.current.currentY, 0);
        } else {
          checkReveals();
          window.dispatchEvent(
            new CustomEvent('smooth-scroll-frame', {
              detail: {
                y: Math.round(scrollState.current.currentY * 100) / 100,
                velocity: 0,
                maxScroll: getMaxScroll(),
              },
            }),
          );
        }
      }
    });
    ro.observe(content);
    ro.observe(viewport);
    requestAnimationFrame(checkReveals);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      viewport.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', onTouchEnd);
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
    </div>
  );
}
