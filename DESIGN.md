# jbfr — Editorial Design System

## 1. Visual Direction
Minimalist Swiss-editorial gallery monograph on pure white (`#FFFFFF`) with sharp ink-black typography (`#000000`), generous negative space, and translucent frosted-glass navigation controls.

## 2. Color Tokens
- `--bg`: `#ffffff` — Primary gallery canvas
- `--ink`: `#000000` — Primary typography & active icons
- `--ink-70`: `rgba(0, 0, 0, 0.68)` — Secondary editorial copy & captions
- `--ink-50`: `rgba(0, 0, 0, 0.46)` — Index numerals, dates, muted metadata
- `--ink-10`: `rgba(0, 0, 0, 0.09)` — Architectural hairline rules
- `--pill-bg`: `rgba(237, 237, 237, 0.58)` — Unified glass control surface (top nav, back icon, Project Info, action pills)
- `--pill-hover`: `rgba(224, 224, 224, 0.82)` — Unified glass control hover surface
- `--drawer-bg`: `rgba(240, 240, 240, 0.88)` — Expanded frosted drawer surface (WCAG-legible over dark imagery)
- `--mat-default`: `#eff1fd` — Default editorial matting around spreads

## 3. Typography Pairing
- **Grotesque Sans (`--font-sans` — Inter, weight 500)**:
  - Brand mark (`jbfr`, `14px`, `-0.02em`), project titles (`14px–15px`), section titles, superscript tab numbers (`10px`).
- **Editorial Serif (`--font-serif` — Newsreader, weights 300 / 400)**:
  - Nav pill labels (`15px`), `Project Info` & drawer narrative (`14px–15px`), project disciplines, oversized statements (`clamp(36px, 5vw, 76px)`, weight `300`, `-0.03em`), and editorial lead paragraphs (`20px–24px`, weight `300`).

## 4. Unified Control Geometry
All header-level interactive controls share identical proportions and optical glass styling:
- Height: `29px` desktop / `36px` mobile (`<= 900px`) (`--ctrl-h`)
- Squircle geometry: `10px` desktop / `12px` mobile (`--radius-pill`) and `18px` / `22px` expanded drawer (`--radius-drawer`) with progressive `corner-shape: squircle` (plus `22%` iOS-style app-icon squircles on the 3D Favicons tiles)
- Surface: `--pill-bg` + `backdrop-filter: blur(40px)` (no hard outer stroke)
- Gap between sibling pills: `4px` desktop / `5px` mobile
- Icon-only controls (e.g. `<` Back): square `--ctrl-h × --ctrl-h` pill pinned top-left across desktop & mobile
- Mobile `Project Info`: anchored bottom-center (`bottom: max(16px, env(safe-area-inset-bottom))`) and expands upward cleanly

## 5. Motion Principles
- **Scroll**: Continuous `requestAnimationFrame` inertia (`0.095` desktop damping, 1:1 finger tracking + fling momentum on mobile) with per-route scroll memory on Back navigation, paired with transparent viewport-edge GPU SVG optical glass light-bending refraction + 5-layer progressive blur (`86px` top/bottom, subtly boosted via `--blur-boost`).
- **Route Transitions**: Simultaneous sibling horizontal slide (`0.76s cubic-bezier(0.76, 0, 0.24, 1)`) keeping incoming route keys stable (zero remounting).
- **Tile Opening**: Veil-backed FLIP shared-element expansion (`0.52s cubic-bezier(0.76, 0, 0.24, 1)`) from clicked logo or card directly into the monograph hero with zero abrupt pop-out.
- **Creative Space**: Orthonormal 3×3 trackball matrix enabling infinite 2D drag rotation across both axes.
