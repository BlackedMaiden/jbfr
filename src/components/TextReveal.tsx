import { Fragment } from 'react';

interface TextRevealProps {
  lines: Array<
    Array<{
      text: string;
      italic?: boolean;
      className?: string;
    }>
  >;
  staggerMs?: number;
  delayMs?: number;
  immediate?: boolean;
}

/**
 * BeUI-inspired word-by-word TextReveal (slide-up + soft blur clear).
 * Pure CSS transitions driven by SmoothScrollStage's [data-reveal] engine
 * or immediate mount animation for above-the-fold heroes.
 */
export function TextReveal({
  lines,
  staggerMs = 52,
  delayMs = 40,
  immediate = false,
}: TextRevealProps) {
  let wordIndex = 0;

  return (
    <span
      className={`text-reveal ${immediate ? 'is-revealed' : ''}`}
      data-reveal={immediate ? undefined : 'text'}
    >
      {lines.map((segments, lineIdx) => (
        <Fragment key={lineIdx}>
          {lineIdx > 0 && <br />}
          {segments.map((seg, segIdx) => {
            const words = seg.text.split(' ');
            return words.map((word, wIdx) => {
              const idx = wordIndex++;
              const needsSpace =
                wIdx < words.length - 1 || segIdx < segments.length - 1;
              const style = {
                transitionDelay: `${delayMs + idx * staggerMs}ms`,
                animationDelay: `${delayMs + idx * staggerMs}ms`,
              };
              const content = seg.italic ? <em>{word}</em> : word;
              return (
                <Fragment key={`${lineIdx}-${segIdx}-${wIdx}`}>
                  <span
                    className={`text-reveal__word ${immediate ? 'text-reveal__word--immediate' : ''} ${seg.className ?? ''}`}
                    style={style}
                  >
                    {content}
                  </span>
                  {needsSpace ? ' ' : null}
                </Fragment>
              );
            });
          })}
        </Fragment>
      ))}
    </span>
  );
}
