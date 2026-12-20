import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { playClose, playConfirm, playOpen } from '../utils/sound';

/* ======================================================
   1. COPY BUTTON (beui.dev/micro-interactions/copy-button)
   ====================================================== */
interface CopyMorphButtonProps {
  value: string;
  label: string;
  className?: string;
}

const COPY_LETTERS = 'Copy'.split('');
const COPIED_LETTERS = 'Copied'.split('');

export function CopyMorphButton({ value, label, className = '' }: CopyMorphButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = value;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        return;
      }
    }
    playConfirm();
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1600);
  };

  return (
    <>
      <button
        type="button"
        className={`ui-pill beui-copy ${copied ? 'is-copied' : ''} ${className}`.trim()}
        onClick={handleCopy}
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      >
        <span className="beui-copy__icon" aria-hidden="true">
          <svg
            className="beui-copy__svg beui-copy__svg--copy"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
          </svg>
          <svg
            className="beui-copy__svg beui-copy__svg--check"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path className="beui-copy__check-path" d="M20 6 9 17l-5-5" />
          </svg>
        </span>

        <span className="beui-copy__label" aria-hidden="true">
          <span className="beui-copy__word beui-copy__word--idle">
            {COPY_LETTERS.map((ch, i) => (
              <span
                key={`c-${i}`}
                className="beui-copy__ch"
                style={{ transitionDelay: `${i * 22}ms` }}
              >
                {ch}
              </span>
            ))}
          </span>
          <span className="beui-copy__word beui-copy__word--done">
            {COPIED_LETTERS.map((ch, i) => (
              <span
                key={`d-${i}`}
                className="beui-copy__ch"
                style={{ transitionDelay: `${i * 22}ms` }}
              >
                {ch}
              </span>
            ))}
          </span>
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `${label} copied` : ''}
      </span>
    </>
  );
}

/* ======================================================
   2. MUTE TOGGLE ICON (beui.dev/micro-interactions/mute-toggle)
   ====================================================== */
const SPEAKER_PATH = 'M11 5L6 9H3v6h3l5 4V5z';
const INNER_WAVE = 'M15.5 8.5a5 5 0 0 1 0 7';
const OUTER_WAVE = 'M18.5 5.5a9.5 9.5 0 0 1 0 13';
const SLASH_PATH = 'M3 3l18 18';

export function MuteToggleIcon({ muted }: { muted: boolean }) {
  const maskId = `mute-gap-${useId().replace(/:/g, '')}`;
  const [prevMuted, setPrevMuted] = useState(muted);
  const [pulseKey, setPulseKey] = useState(0);

  if (prevMuted !== muted) {
    setPrevMuted(muted);
    if (!muted) setPulseKey((k) => k + 1);
  }

  return (
    <svg
      className={`beui-mute ${muted ? 'is-muted' : 'is-unmuted'}`}
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
          <path
            className="beui-mute__slash-mask"
            d={SLASH_PATH}
            stroke="black"
            strokeWidth="5.5"
            pathLength="1"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path className="beui-mute__speaker" d={SPEAKER_PATH} />
        <path className="beui-mute__wave beui-mute__wave--inner" d={INNER_WAVE} />
        <path className="beui-mute__wave beui-mute__wave--outer" d={OUTER_WAVE} />
        {pulseKey > 0 && !muted && (
          <path key={pulseKey} className="beui-mute__ripple" d={OUTER_WAVE} />
        )}
      </g>
      <path className="beui-mute__slash" d={SLASH_PATH} pathLength="1" />
    </svg>
  );
}

/* ======================================================
   3. SHARE BUTTON (beui.dev/micro-interactions/share-button)
   ====================================================== */
interface ShareArcButtonProps {
  title: string;
  url: string;
  align?: 'center' | 'end';
  dark?: boolean;
  className?: string;
}

function fanSpot(index: number, count: number, align: 'center' | 'end') {
  const radius = 58;
  const from = align === 'end' ? 186 : 158;
  const to = align === 'end' ? 92 : 22;
  const angle = count === 1 ? 90 : from - ((from - to) * index) / (count - 1);
  const rad = (angle * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radius * 10) / 10,
    y: Math.round(-Math.sin(rad) * radius * 10) / 10,
    side: align === 'end' ? 'left' : Math.cos(rad) < -0.33 ? 'left' : Math.cos(rad) > 0.33 ? 'right' : 'top',
  };
}

export function ShareArcButton({
  title,
  url,
  align = 'center',
  dark = false,
  className = '',
}: ShareArcButtonProps) {
  const [open, setOpen] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const actions = useMemo(
    () => [
      { id: 'copy', label: 'Copy link', doneLabel: 'Copied' },
      { id: 'email', label: 'Email', doneLabel: 'Opened' },
      { id: 'share', label: 'Share', doneLabel: 'Done' },
    ],
    [],
  );

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        playClose();
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playClose();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      playClose();
      setOpen(false);
    } else {
      playOpen();
      setDoneId(null);
      setOpen(true);
    }
  };

  const runAction = async (id: string) => {
    if (id === 'copy') {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        try {
          const el = document.createElement('textarea');
          el.value = url;
          el.style.position = 'fixed';
          el.style.opacity = '0';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
        } catch {
          return;
        }
      }
    } else if (id === 'email') {
      const subject = encodeURIComponent(title);
      const body = encodeURIComponent(`${title}\n${url}`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
    } else if (id === 'share') {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title, url });
        } catch {
          return;
        }
      } else {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
          '_blank',
          'noopener,noreferrer',
        );
      }
    }

    playConfirm();
    setDoneId(id);
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 650);
    doneTimerRef.current = window.setTimeout(() => {
      setDoneId(null);
      doneTimerRef.current = null;
    }, 1000);
  };

  return (
    <div
      ref={rootRef}
      className={`beui-share ${open ? 'is-open' : ''} ${dark ? 'is-dark' : ''} ${className}`.trim()}
    >
      <div className="beui-share__fan" aria-hidden={!open}>
        {actions.map((action, idx) => {
          const pos = fanSpot(idx, actions.length, align);
          const isDone = doneId === action.id;
          return (
            <button
              key={action.id}
              type="button"
              className={`ui-pill beui-share__bubble ${isDone ? 'is-done' : ''}`}
              aria-label={action.label}
              tabIndex={open ? 0 : -1}
              style={
                {
                  '--sx': `${pos.x}px`,
                  '--sy': `${pos.y}px`,
                  '--out-delay': `${idx * 40}ms`,
                  '--in-delay': `${(actions.length - 1 - idx) * 25}ms`,
                } as React.CSSProperties
              }
              onClick={() => runAction(action.id)}
            >
              {isDone ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              ) : action.id === 'copy' ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              ) : action.id === 'email' ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline points="16 6 12 2 8 6" />
                  <line x1="12" y1="2" x2="12" y2="15" />
                </svg>
              )}
              <span className={`beui-share__tooltip beui-share__tooltip--${pos.side}`}>
                {isDone ? action.doneLabel : action.label}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="ui-pill beui-share__trigger"
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? 'Close share menu' : 'Share'}
        title={open ? 'Close' : 'Share'}
      >
        <svg
          className="beui-share__icon beui-share__icon--share"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
        <svg
          className="beui-share__icon beui-share__icon--close"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </div>
  );
}

/* ======================================================
   4. TEXT REVEAL (beui.dev/components/motion/text-animation/reveal)
   ====================================================== */
interface TextRevealProps {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
  italic?: boolean;
}

export function TextReveal({
  text,
  delay = 0,
  stagger = 42,
  className = '',
  italic = false,
}: TextRevealProps) {
  const words = text.split(' ');
  return (
    <span className={`beui-tr ${className}`.trim()}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="beui-tr__word"
          style={{ animationDelay: `${delay + idx * stagger}ms` }}
        >
          {italic ? <em>{word}</em> : word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}

/* ======================================================
   5. CHROMATIC TEXT REVEAL (Dia sweep)
   ====================================================== */
const CHROMATIC_PALETTE = ['#60a5fa', '#22d3ee', '#f472b6', '#fb7185', '#fbbf24'];
const TRAIL_HALF_WIDTH = 14;

function buildChromaticGradient(): string {
  const stops = CHROMATIC_PALETTE.map((color, index) => {
    const offset =
      -TRAIL_HALF_WIDTH +
      (index / (CHROMATIC_PALETTE.length - 1)) * TRAIL_HALF_WIDTH * 2;
    const op = offset < 0 ? '-' : '+';
    return `${color} calc(var(--chromatic-sweep) ${op} ${Math.abs(offset).toFixed(2)}%)`;
  });
  return `linear-gradient(90deg, var(--ink) 0%, var(--ink) calc(var(--chromatic-sweep) - ${TRAIL_HALF_WIDTH}%), ${stops.join(', ')}, transparent calc(var(--chromatic-sweep) + ${TRAIL_HALF_WIDTH}%), transparent 100%)`;
}

const CHROMATIC_GRADIENT = buildChromaticGradient();

interface ChromaticTextRevealProps {
  words: string[];
  pauseMs?: number;
  className?: string;
}

export function ChromaticTextReveal({
  words,
  pauseMs = 1500,
  className = '',
}: ChromaticTextRevealProps) {
  const [index, setIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  const scheduleNext = useCallback(() => {
    if (words.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIndex((i) => (i + 1) % words.length);
    }, pauseMs);
  }, [words.length, pauseMs]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const activeWord = words[index % words.length] ?? '';

  return (
    <span className={`beui-chr ${className}`.trim()}>
      {words.map((word) => (
        <span key={`size-${word}`} className="beui-chr__sizer" aria-hidden="true">
          {word}
        </span>
      ))}
      <span
        key={`${activeWord}-${index}`}
        className="beui-chr__active"
        style={{ backgroundImage: CHROMATIC_GRADIENT }}
        onAnimationEnd={scheduleNext}
        aria-hidden="true"
      >
        {activeWord}
      </span>
      <span className="sr-only">{activeWord}</span>
    </span>
  );
}
