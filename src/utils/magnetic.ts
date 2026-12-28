import type { PointerEvent as ReactPointerEvent } from 'react';

const canMagnetize = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Restrained desktop-only magnetic micro-pull (max ~3.5px) for primary pill CTAs.
 * Writes directly to the element's inline transform — zero React re-renders, zero rAF loops.
 */
export function magneticHandlers(strength = 0.16, maxPx = 3.5) {
  return {
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' || !canMagnetize()) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      const cx = Math.max(-maxPx, Math.min(maxPx, dx));
      const cy = Math.max(-maxPx, Math.min(maxPx, dy));
      el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
    },
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
      e.currentTarget.style.transform = '';
    },
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      e.currentTarget.style.transform = '';
    },
  };
}
