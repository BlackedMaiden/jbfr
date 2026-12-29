// Cross-browser Apple-grade continuous squircle (n = 4 superellipse) clip-path polyfill
// Runs ONLY on browsers without native CSS `corner-shape: squircle` (Safari, iOS, Firefox, Zen).
// Zero overhead on Chromium 139+ which uses native `corner-shape: squircle`.

const SQUIRCLE_SELECTOR = [
  '.ui-pill',
  '.space-card__inner',
  '.ed-project-row__icon',
  '.project-card__badge',
  '.view-cursor:not(.view-cursor--bleu)',
  '.project-info-wrap',
  '.beui-acc__card',
  '.next-curtain__preview',
  '.ed-hover-preview',
].join(', ');

// Exact cubic Bézier handle factor for an n = 4 superellipse (CSS corner-shape: squircle)
const HANDLE = 0.091;

interface CornerState {
  tl: number;
  tr: number;
  br: number;
  bl: number;
  w: number;
  h: number;
  anim?: {
    from: [number, number, number, number];
    to: [number, number, number, number];
    start: number;
    dur: number;
  };
}

function buildSquirclePath(
  w: number,
  h: number,
  tlIn: number,
  trIn: number,
  brIn: number,
  blIn: number,
): string {
  if (w <= 0 || h <= 0) return '';

  // Clamp adjacent corner shoulders proportionally so opposite curves never overlap
  const scaleTop = tlIn + trIn > w ? w / (tlIn + trIn) : 1;
  const scaleBot = blIn + brIn > w ? w / (blIn + brIn) : 1;
  const scaleLeft = tlIn + blIn > h ? h / (tlIn + blIn) : 1;
  const scaleRight = trIn + brIn > h ? h / (trIn + brIn) : 1;
  const s = Math.min(1, scaleTop, scaleBot, scaleLeft, scaleRight);

  const tl = tlIn * s;
  const tr = trIn * s;
  const br = brIn * s;
  const bl = blIn * s;

  const f = (n: number) => n.toFixed(1);

  const parts: string[] = [`M ${f(tl)} 0`, `L ${f(w - tr)} 0`];

  if (tr > 0.2) {
    parts.push(
      `C ${f(w - tr * HANDLE)} 0 ${f(w)} ${f(tr * HANDLE)} ${f(w)} ${f(tr)}`,
    );
  }
  parts.push(`L ${f(w)} ${f(h - br)}`);

  if (br > 0.2) {
    parts.push(
      `C ${f(w)} ${f(h - br * HANDLE)} ${f(w - br * HANDLE)} ${f(h)} ${f(w - br)} ${f(h)}`,
    );
  }
  parts.push(`L ${f(bl)} ${f(h)}`);

  if (bl > 0.2) {
    parts.push(
      `C ${f(bl * HANDLE)} ${f(h)} 0 ${f(h - bl * HANDLE)} 0 ${f(h - bl)}`,
    );
  }
  parts.push(`L 0 ${f(tl)}`);

  if (tl > 0.2) {
    parts.push(`C 0 ${f(tl * HANDLE)} ${f(tl * HANDLE)} 0 ${f(tl)} 0`);
  }

  parts.push('Z');
  return `path('${parts.join(' ')}')`;
}

function targetCornersFor(
  el: HTMLElement,
  w: number,
  h: number,
): [number, number, number, number] {
  const cl = el.classList;
  if (cl.contains('space-card__inner') || cl.contains('ed-project-row__icon')) {
    const r = Math.min(w, h) * 0.46;
    return [r, r, r, r];
  }
  if (cl.contains('beui-acc__card')) {
    const topRaw = Number(el.dataset.rTop ?? 24);
    const botRaw = Number(el.dataset.rBot ?? 24);
    const top = topRaw > 0 ? topRaw * 1.18 : 0;
    const bot = botRaw > 0 ? botRaw * 1.18 : 0;
    return [top, top, bot, bot];
  }
  if (cl.contains('project-info-wrap')) {
    const r = cl.contains('is-open') ? 24 : 13.5;
    return [r, r, r, r];
  }
  if (cl.contains('next-curtain__preview') || cl.contains('ed-hover-preview')) {
    return [18, 18, 18, 18];
  }
  if (cl.contains('project-card__badge') || cl.contains('view-cursor')) {
    return [11.5, 11.5, 11.5, 11.5];
  }
  // .ui-pill (and any remaining squircle buttons)
  return [13.5, 13.5, 13.5, 13.5];
}

// Smooth single-overshoot spring matching CSS --spring-acc-row
function easeSpring(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-6.2 * t) * Math.cos(4.2 * t);
}

export function initSquirclePolyfill(): void {
  if (
    typeof window === 'undefined' ||
    typeof CSS === 'undefined' ||
    CSS.supports('corner-shape', 'squircle') ||
    !CSS.supports('clip-path', "path('M 0 0 L 1 0 L 1 1 Z')")
  ) {
    return;
  }

  const states = new WeakMap<HTMLElement, CornerState>();
  const observed = new Set<HTMLElement>();
  const animating = new Set<HTMLElement>();
  let rafId = 0;

  const applyClip = (
    el: HTMLElement,
    w: number,
    h: number,
    tl: number,
    tr: number,
    br: number,
    bl: number,
  ) => {
    if (w < 1 || h < 1) return;
    const clip = buildSquirclePath(w, h, tl, tr, br, bl);
    el.style.clipPath = clip;
    el.style.setProperty('-webkit-clip-path', clip);
    if (el.dataset.squircle !== '1') {
      el.dataset.squircle = '1';
    }
  };

  const stepAnimations = (now: number) => {
    rafId = 0;
    for (const el of Array.from(animating)) {
      if (!el.isConnected) {
        animating.delete(el);
        continue;
      }
      const st = states.get(el);
      if (!st?.anim) {
        animating.delete(el);
        continue;
      }
      const t = Math.min(1, (now - st.anim.start) / st.anim.dur);
      const k = easeSpring(t);
      const tl = Math.max(0, st.anim.from[0] + (st.anim.to[0] - st.anim.from[0]) * k);
      const tr = Math.max(0, st.anim.from[1] + (st.anim.to[1] - st.anim.from[1]) * k);
      const br = Math.max(0, st.anim.from[2] + (st.anim.to[2] - st.anim.from[2]) * k);
      const bl = Math.max(0, st.anim.from[3] + (st.anim.to[3] - st.anim.from[3]) * k);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      st.tl = tl;
      st.tr = tr;
      st.br = br;
      st.bl = bl;
      st.w = w;
      st.h = h;
      applyClip(el, w, h, tl, tr, br, bl);
      if (t >= 1) {
        st.anim = undefined;
        animating.delete(el);
      }
    }
    if (animating.size > 0) {
      rafId = requestAnimationFrame(stepAnimations);
    }
  };

  const scheduleAnim = () => {
    if (!rafId && animating.size > 0) {
      rafId = requestAnimationFrame(stepAnimations);
    }
  };

  const syncElement = (
    el: HTMLElement,
    wIn?: number,
    hIn?: number,
    allowAnimate = false,
  ) => {
    const w = wIn ?? el.offsetWidth;
    const h = hIn ?? el.offsetHeight;
    if (w < 1 || h < 1) return;

    const target = targetCornersFor(el, w, h);
    const prev = states.get(el);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      allowAnimate &&
      !reduced &&
      prev &&
      (Math.abs(prev.tl - target[0]) > 0.5 ||
        Math.abs(prev.tr - target[1]) > 0.5 ||
        Math.abs(prev.br - target[2]) > 0.5 ||
        Math.abs(prev.bl - target[3]) > 0.5)
    ) {
      prev.anim = {
        from: [prev.tl, prev.tr, prev.br, prev.bl],
        to: target,
        start: performance.now(),
        dur: el.classList.contains('project-info-wrap') ? 460 : 420,
      };
      animating.add(el);
      scheduleAnim();
      return;
    }

    if (prev?.anim) {
      prev.w = w;
      prev.h = h;
      applyClip(el, w, h, prev.tl, prev.tr, prev.br, prev.bl);
      return;
    }

    const next: CornerState = {
      tl: target[0],
      tr: target[1],
      br: target[2],
      bl: target[3],
      w,
      h,
    };
    states.set(el, next);
    applyClip(el, w, h, next.tl, next.tr, next.br, next.bl);
  };

  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement;
      const box = entry.borderBoxSize?.[0];
      const w = box ? box.inlineSize : el.offsetWidth;
      const h = box ? box.blockSize : el.offsetHeight;
      syncElement(el, w, h, false);
    }
  });

  const register = (el: HTMLElement) => {
    if (observed.has(el)) return;
    observed.add(el);
    // Let ResizeObserver deliver borderBoxSize before paint — avoids synchronous layout flushes during route transitions
    ro.observe(el);
  };

  const unregisterTree = (root: Node) => {
    if (!(root instanceof HTMLElement)) return;
    if (observed.has(root)) {
      observed.delete(root);
      animating.delete(root);
      ro.unobserve(root);
    }
    for (const child of root.querySelectorAll<HTMLElement>(SQUIRCLE_SELECTOR)) {
      if (observed.has(child)) {
        observed.delete(child);
        animating.delete(child);
        ro.unobserve(child);
      }
    }
  };

  const scanTree = (root: ParentNode) => {
    if (root instanceof HTMLElement && root.matches(SQUIRCLE_SELECTOR)) {
      register(root);
    }
    for (const el of root.querySelectorAll<HTMLElement>(SQUIRCLE_SELECTOR)) {
      register(el);
    }
  };

  const mo = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        for (const node of m.addedNodes) {
          if (node instanceof HTMLElement) scanTree(node);
        }
        for (const node of m.removedNodes) {
          unregisterTree(node);
        }
      } else if (m.type === 'attributes' && m.target instanceof HTMLElement) {
        const el = m.target;
        if (
          el.classList.contains('beui-acc__card') ||
          el.classList.contains('project-info-wrap')
        ) {
          register(el);
          syncElement(el, undefined, undefined, true);
        }
      }
    }
  });

  const start = () => {
    scanTree(document.body);
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-r-top', 'data-r-bot', 'class'],
    });
  };

  if (document.body) {
    start();
  } else {
    window.addEventListener('DOMContentLoaded', start, { once: true });
  }
}
