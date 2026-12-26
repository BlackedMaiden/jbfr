import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { playClose, playConfirm, playHover, playOpen } from '../utils/sound';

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
   3. TEXT REVEAL (beui.dev/components/motion/text-animation/reveal)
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
  stagger = 46,
  className = '',
  italic = false,
}: TextRevealProps) {
  // Freeze mount-time delay so removing a parent transition class never restarts or snaps words
  const [baseDelay] = useState(delay);
  const words = text.split(' ');
  return (
    <span className={`beui-tr ${className}`.trim()}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="beui-tr__word"
          style={{ animationDelay: `${baseDelay + idx * stagger}ms` }}
        >
          {italic ? <em>{word}</em> : word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}

/* ======================================================
   4. CHROMATIC TEXT REVEAL (Dia sweep)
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
  startDelayMs?: number;
  pauseMs?: number;
  paused?: boolean;
  className?: string;
}

export function ChromaticTextReveal({
  words,
  startDelayMs = 0,
  pauseMs = 1500,
  paused = false,
  className = '',
}: ChromaticTextRevealProps) {
  const [initialDelay] = useState(startDelayMs);
  const [index, setIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  const scheduleNext = useCallback(() => {
    if (paused || words.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIndex((i) => (i + 1) % words.length);
    }, pauseMs);
  }, [paused, words.length, pauseMs]);

  useEffect(() => {
    if (paused && timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [paused]);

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
        style={{
          backgroundImage: CHROMATIC_GRADIENT,
          animationDelay: index === 0 ? `${initialDelay}ms` : '0ms',
        }}
        onAnimationEnd={scheduleNext}
        aria-hidden="true"
      >
        {activeWord}
      </span>
      <span className="sr-only">{activeWord}</span>
    </span>
  );
}

/* ======================================================
   5. BOUNCY ACCORDION (beui.dev/components/motion/bouncy-accordion)
   ====================================================== */
export interface BouncyAccordionItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

interface BouncyAccordionProps {
  items: BouncyAccordionItem[];
  defaultValue?: string | null;
  collapsible?: boolean;
  className?: string;
}

function BouncyAccordionRow({
  item,
  open,
  closing,
  startsGroup,
  endsGroup,
  separatedFromPrevious,
  contentId,
  triggerId,
  onToggle,
}: {
  item: BouncyAccordionItem;
  open: boolean;
  closing: boolean;
  startsGroup: boolean;
  endsGroup: boolean;
  separatedFromPrevious: boolean;
  contentId: string;
  triggerId: string;
  onToggle: () => void;
}) {
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [contentHeight, setContentHeight] = useState(0);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    const updateHeight = () => setContentHeight(node.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const topR = startsGroup ? 24 : 0;
  const botR = endsGroup ? 24 : 0;

  return (
    <div
      className={`beui-acc__row ${separatedFromPrevious ? 'is-separated' : ''} ${closing ? 'is-closing' : ''}`.trim()}
    >
      <div
        className={`beui-acc__card ${open ? 'is-open' : ''} ${!startsGroup ? 'is-joined-top' : ''} ${item.disabled ? 'is-disabled' : ''}`.trim()}
        data-state={open ? 'open' : 'closed'}
        data-r-top={topR}
        data-r-bot={botR}
        style={{
          borderTopLeftRadius: topR,
          borderTopRightRadius: topR,
          borderBottomLeftRadius: botR,
          borderBottomRightRadius: botR,
        }}
      >
        <button
          id={triggerId}
          type="button"
          disabled={item.disabled}
          aria-expanded={open}
          aria-controls={contentId}
          className="beui-acc__trigger"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') playHover();
          }}
          onClick={onToggle}
        >
          <span className="beui-acc__title">{item.title}</span>
          <span className={`beui-acc__chevron ${open ? 'is-open' : ''}`} aria-hidden="true">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>

        <section
          id={contentId}
          aria-labelledby={triggerId}
          aria-hidden={!open}
          inert={!open}
          className={`beui-acc__panel ${open ? 'is-open' : ''}`}
          style={{
            height: item.description ? (open ? contentHeight : 0) : 0,
          }}
        >
          <div ref={contentRef} className="beui-acc__body">
            {typeof item.description === 'string' ? (
              item.description.split('\n\n').map((para, idx) => (
                <p key={idx} className="beui-acc__desc">
                  {para}
                </p>
              ))
            ) : (
              <div className="beui-acc__desc">{item.description}</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function BouncyAccordion({
  items,
  defaultValue = null,
  collapsible = true,
  className = '',
}: BouncyAccordionProps) {
  const baseId = useId();
  const [activeValue, setActiveValue] = useState<string | null>(defaultValue);
  const [previousValue, setPreviousValue] = useState<string | null>(defaultValue);
  const [closedValue, setClosedValue] = useState<string | null>(null);

  if (previousValue !== activeValue) {
    setPreviousValue(activeValue);
    setClosedValue(previousValue);
  }

  const activeIndex = items.findIndex((item) => item.id === activeValue);
  const closedIndex = items.findIndex((item) => item.id === closedValue);

  const toggleItem = useCallback(
    (id: string) => {
      if (activeValue === id) {
        if (collapsible) {
          playClose();
          setActiveValue(null);
        }
        return;
      }
      playOpen();
      setActiveValue(id);
    },
    [activeValue, collapsible],
  );

  return (
    <div className={`beui-acc ${className}`.trim()}>
      {items.map((item, index) => {
        const open = activeValue === item.id;
        const previousIsOpen = activeIndex === index - 1;
        const nextIsOpen = activeIndex === index + 1;
        const startsGroup = open || index === 0 || previousIsOpen;
        const endsGroup = open || index === items.length - 1 || nextIsOpen;
        const separatedFromPrevious = index > 0 && (open || previousIsOpen);

        return (
          <BouncyAccordionRow
            key={item.id}
            item={item}
            open={open}
            closing={closedIndex !== -1 && index >= closedIndex}
            startsGroup={startsGroup}
            endsGroup={endsGroup}
            separatedFromPrevious={separatedFromPrevious}
            contentId={`${baseId}-${item.id}-content`}
            triggerId={`${baseId}-${item.id}-trigger`}
            onToggle={() => toggleItem(item.id)}
          />
        );
      })}
    </div>
  );
}
