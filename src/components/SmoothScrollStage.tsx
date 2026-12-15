import { ReactNode, useEffect, useRef } from 'react';

interface SmoothScrollStageProps {
  children: ReactNode;
  resetKey: string;
  disabled?: boolean;
}

const BLUR_LAYERS = [0, 1, 2, 3, 4, 5];

export function SmoothScrollStage({
  children,
  resetKey,
  disabled = false,
}: SmoothScrollStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const scrollState = useRef({
    targetY: 0,
    currentY: 0,
    smoothBoost: 0,
    touchLastY: 0,
    touchVel: 0,
    touchActive: false,
    lastWrittenY: -1,
    lastWrittenBoost: -1,
    disabled,
  });

  scrollState.current.disabled = disabled;

  useEffect(() => {
    scrollState.current.targetY = 0;
    scrollState.current.currentY = 0;
    scrollState.current.smoothBoost = 0;
    scrollState.current.lastWrittenY = 0;
    scrollState.current.lastWrittenBoost = 0;
    if (contentRef.current) {
      contentRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (viewportRef.current) {
      viewportRef.current.style.setProperty('--blur-boost', '0');
    }
  }, [resetKey]);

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
    };

    const onWheel = (e: WheelEvent) => {
      if (scrollState.current.disabled) return;
      e.preventDefault();
      scrollState.current.targetY += e.deltaY * 1.05;
      clampTarget();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (scrollState.current.disabled) return;
      scrollState.current.touchActive = true;
      scrollState.current.touchVel = 0;
      scrollState.current.touchLastY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!scrollState.current.touchActive || scrollState.current.disabled) return;
      const y = e.touches[0].clientY;
      const dy = scrollState.current.touchLastY - y;
      scrollState.current.touchLastY = y;
      scrollState.current.touchVel = dy;
      scrollState.current.targetY += dy * 1.35;
      clampTarget();
    };

    const onTouchEnd = () => {
      if (!scrollState.current.touchActive) return;
      scrollState.current.touchActive = false;
      // Gentle fling momentum on mobile touch release
      scrollState.current.targetY += scrollState.current.touchVel * 7.5;
      scrollState.current.touchVel = 0;
      clampTarget();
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

    viewport.addEventListener('wheel', onWheel, { passive: false });
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: true });
    viewport.addEventListener('touchend', onTouchEnd);
    window.addEventListener('keydown', onKeyDown);

    const ro = new ResizeObserver(() => clampTarget());
    ro.observe(content);

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const st = scrollState.current;
      clampTarget();

      const diff = st.targetY - st.currentY;
      st.currentY += diff * 0.088;
      if (Math.abs(diff) < 0.05) {
        st.currentY = st.targetY;
      }

      const targetBoost = Math.min(1, Math.abs(diff) / 260);
      st.smoothBoost += (targetBoost - st.smoothBoost) * 0.12;
      if (st.smoothBoost < 0.002) st.smoothBoost = 0;

      // Skip redundant DOM writes when completely settled at rest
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
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [resetKey]);

  return (
    <div ref={viewportRef} className="smooth-viewport">
      <div ref={contentRef} className="smooth-content">
        {children}
      </div>

      {/* Viewport-Level Top & Bottom Progressive Blur Overlays */}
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
