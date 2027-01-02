import { ReactNode, useEffect, useRef } from 'react';

interface SmoothScrollStageProps {
  children: ReactNode;
  resetKey: string;
  rememberScroll?: boolean;
  disabled?: boolean;
}

// Persistent per-view scroll memory so Back restores the exact previous scroll offset
const scrollMemory = new Map<string, number>();

// Exact cubic-bezier(0.16, 1, 0.3, 1) — EASE_OUT from hoot-web
function easeOutExpo(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 10; i++) {
    t = (lo + hi) * 0.5;
    const inv = 1 - t;
    const bx = 3 * inv * inv * t * 0.16 + 3 * inv * t * t * 0.3 + t * t * t;
    if (bx < x) lo = t;
    else hi = t;
  }
  const inv = 1 - t;
  return 3 * inv * inv * t + 3 * inv * t * t + t * t * t;
}

export function SmoothScrollStage({
  children,
  resetKey,
  rememberScroll = false,
  disabled = false,
}: SmoothScrollStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const saved = rememberScroll ? (scrollMemory.get(resetKey) ?? 0) : 0;
    if (saved > 0) {
      viewport.scrollTo({ top: saved, behavior: 'instant' });
    } else {
      viewport.scrollTop = 0;
    }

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

    let prevY = viewport.scrollTop;
    const emitScroll = () => {
      const y = viewport.scrollTop;
      const velocity = y - prevY;
      prevY = y;
      if (rememberScroll && !disabledRef.current) {
        scrollMemory.set(resetKey, y);
      }
      checkReveals();
      if (!disabledRef.current) {
        const maxScroll = Math.max(0, content.scrollHeight - viewport.clientHeight);
        window.dispatchEvent(
          new CustomEvent('smooth-scroll-frame', {
            detail: { y, velocity, maxScroll },
          }),
        );
      }
    };

    const onScroll = () => emitScroll();

    // Programmatic smooth scroll matching hoot-web's hero-stage.tsx (EASE_OUT + instant user-input cancel)
    let tweenRaf = 0;
    const cancelTween = () => {
      if (tweenRaf) {
        cancelAnimationFrame(tweenRaf);
        tweenRaf = 0;
      }
      window.removeEventListener('wheel', cancelTween);
      window.removeEventListener('touchstart', cancelTween);
      window.removeEventListener('pointerdown', cancelTween);
      window.removeEventListener('keydown', cancelTween);
    };

    const onScrollTo = (e: Event) => {
      if (disabledRef.current) return;
      const y = (e as CustomEvent<number>).detail;
      if (typeof y !== 'number' || Number.isNaN(y)) return;

      cancelTween();
      const max = Math.max(0, content.scrollHeight - viewport.clientHeight);
      const targetY = Math.min(Math.max(0, y), max);

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        viewport.scrollTo({ top: targetY, behavior: 'instant' });
        return;
      }

      const startY = viewport.scrollTop;
      const distance = Math.abs(targetY - startY);
      const durationMs = Math.min(1150, Math.max(650, (distance / 2600) * 1000));
      const startTime = performance.now();

      window.addEventListener('wheel', cancelTween, { passive: true });
      window.addEventListener('touchstart', cancelTween, { passive: true });
      window.addEventListener('pointerdown', cancelTween, { passive: true });
      window.addEventListener('keydown', cancelTween, { passive: true });

      const step = (now: number) => {
        if (disabledRef.current) {
          cancelTween();
          return;
        }
        const t = Math.min(1, (now - startTime) / durationMs);
        viewport.scrollTo({
          top: startY + (targetY - startY) * easeOutExpo(t),
          behavior: 'instant',
        });
        if (t < 1) {
          tweenRaf = requestAnimationFrame(step);
        } else {
          cancelTween();
        }
      };

      tweenRaf = requestAnimationFrame(step);
    };

    const ro = new ResizeObserver(() => {
      if (rememberScroll && viewport.scrollTop === 0) {
        const mem = scrollMemory.get(resetKey);
        if (mem && mem > 0) {
          viewport.scrollTo({ top: mem, behavior: 'instant' });
        }
      }
      emitScroll();
    });
    ro.observe(content);
    ro.observe(viewport);
    requestAnimationFrame(emitScroll);

    viewport.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('smooth-scroll-to', onScrollTo);

    return () => {
      cancelTween();
      ro.disconnect();
      viewport.removeEventListener('scroll', onScroll);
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
