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
      scrollState.current.touchVel = 0;
      scrollState.current.targetY += e.deltaY * 1.05;
      clampTarget();
    };

    // Instant 1:1 mobile touch tracking + natural release inertia (single-finger only so pinch-zoom never jumps)
    const onTouchStart = (e: TouchEvent) => {
      if (scrollState.current.disabled || e.touches.length !== 1) {
        scrollState.current.touchActive = false;
        return;
      }
      scrollState.current.touchActive = true;
      scrollState.current.tween = null;
      scrollState.current.touchVel = 0;
      scrollState.current.touchLastY = e.touches[0].clientY;
      scrollState.current.touchLastTime = performance.now();
      scrollState.current.targetY = scrollState.current.currentY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!scrollState.current.touchActive || scrollState.current.disabled) return;
      if (e.touches.length !== 1) {
        scrollState.current.touchActive = false;
        return;
      }
      const now = performance.now();
      const y = e.touches[0].clientY;
      const dy = scrollState.current.touchLastY - y;
      const dt = Math.max(8, now - scrollState.current.touchLastTime);
      scrollState.current.touchLastY = y;
      scrollState.current.touchLastTime = now;

      scrollState.current.targetY += dy;
      scrollState.current.currentY = scrollState.current.targetY;
      clampTarget();

      const instVel = (dy / dt) * 16;
      scrollState.current.touchVel =
        scrollState.current.touchVel * 0.45 + instVel * 0.55;
    };

    const onTouchEnd = () => {
      if (!scrollState.current.touchActive) return;
      scrollState.current.touchActive = false;
      if (Math.abs(scrollState.current.touchVel) > 0.8) {
        scrollState.current.targetY =
          scrollState.current.currentY + scrollState.current.touchVel * 14;
        clampTarget();
      }
      scrollState.current.touchVel = 0;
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
    // so .edge-blur--top and .edge-blur--bottom NEVER detach from the viewport edges.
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
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: true });
    viewport.addEventListener('touchend', onTouchEnd);
    viewport.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('smooth-scroll-to', onScrollTo);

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
    // Initial pass after layout settles
    requestAnimationFrame(checkReveals);

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const st = scrollState.current;
      clampTarget();

      if (st.tween) {
        const t = Math.min(1, (performance.now() - st.tween.start) / st.tween.dur);
        // easeInOutQuart: gentle start, long glide, soft landing
        const e = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
        st.currentY = st.targetY = st.tween.from + (st.tween.to - st.tween.from) * e;
        if (t >= 1) st.tween = null;
      } else if (!st.touchActive) {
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
      <div ref={contentRef} className="smooth-content">
        {children}
      </div>

      {/* Universal 7-Step Progressive Edge Blur (Identical Across Zen, Chrome, Safari & Mobile) */}
      {!disabled && (
        <>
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
