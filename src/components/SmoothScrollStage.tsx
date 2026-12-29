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

    const onWheel = (e: WheelEvent) => {
      if (scrollState.current.disabled) return;
      e.preventDefault();
      scrollState.current.tween = null;
      const modeScale =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? viewport.clientHeight : 1;
      scrollState.current.targetY += e.deltaY * modeScale * 1.05;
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
      if (e.key === 'ArrowDown') {
        scrollState.current.tween = null;
        scrollState.current.targetY += 120;
        clampTarget();
      } else if (e.key === 'ArrowUp') {
        scrollState.current.tween = null;
        scrollState.current.targetY -= 120;
        clampTarget();
      } else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && !isInteractiveControl)) {
        e.preventDefault();
        scrollState.current.tween = null;
        scrollState.current.targetY += step;
        clampTarget();
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && !isInteractiveControl)) {
        e.preventDefault();
        scrollState.current.tween = null;
        scrollState.current.targetY -= step;
        clampTarget();
      } else if (e.key === 'Home') {
        scrollState.current.tween = null;
        scrollState.current.targetY = 0;
      } else if (e.key === 'End') {
        scrollState.current.tween = null;
        scrollState.current.targetY = getMaxScroll();
      }
    };

    const onScrollTo = (e: Event) => {
      if (scrollState.current.disabled) return;
      const y = (e as CustomEvent<number>).detail;
      if (typeof y === 'number' && !Number.isNaN(y)) {
        const to = Math.min(Math.max(0, y), getMaxScroll());
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          scrollState.current.tween = null;
          scrollState.current.targetY = to;
          scrollState.current.currentY = to;
          return;
        }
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
      checkReveals();
      if (!scrollState.current.disabled) {
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: {
              y: Math.round(scrollState.current.currentY * 20) / 20,
              velocity: 0,
              maxScroll: getMaxScroll(),
            },
          }),
        );
      }
    });
    ro.observe(content);
    ro.observe(viewport);
    requestAnimationFrame(checkReveals);

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const st = scrollState.current;
      // Skip layout/transform work while hidden underneath curtains or behind Lightbox
      if (st.disabled) return;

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
        checkReveals();
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: {
              y: roundedY,
              velocity: st.targetY - st.currentY,
              maxScroll: getMaxScroll(),
            },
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
    </div>
  );
}
