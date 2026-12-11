'use client';

import { useId, type CSSProperties } from 'react';

import { Button } from './button';
import { cn } from './cn';

/** A point on the screen, in CSS pixels from the top left of the viewport. */
export interface ScreenPoint {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** The mark drawn inside the ring: what kind of action just finished. */
export type ActionGlyph = 'check' | 'cross' | 'undo';

const FLOATING_DOTS = [
  {
    left: 'left-[8%]',
    size: 'size-2.5',
    delay: 'motion-safe:[animation-delay:1.5s]',
    tone: 'bg-ink',
  },
  {
    left: 'left-[22%]',
    size: 'size-1.5',
    delay: 'motion-safe:[animation-delay:2.1s]',
    tone: 'bg-primary-foreground',
  },
  {
    left: 'left-[37%]',
    size: 'size-2.5',
    delay: 'motion-safe:[animation-delay:1.8s]',
    tone: 'bg-ink',
  },
  {
    left: 'left-[55%]',
    size: 'size-2',
    delay: 'motion-safe:[animation-delay:2.4s]',
    tone: 'bg-primary-foreground',
  },
  {
    left: 'left-[68%]',
    size: 'size-2.5',
    delay: 'motion-safe:[animation-delay:1.6s]',
    tone: 'bg-ink',
  },
  {
    left: 'left-[82%]',
    size: 'size-1.5',
    delay: 'motion-safe:[animation-delay:2s]',
    tone: 'bg-primary-foreground',
  },
  {
    left: 'left-[92%]',
    size: 'size-2.5',
    delay: 'motion-safe:[animation-delay:2.6s]',
    tone: 'bg-ink',
  },
] as const;

const GLYPHS: Readonly<Record<ActionGlyph, readonly string[]>> = {
  check: ['M30 52l13 13 28-30'],
  cross: ['M36 36l28 28', 'M64 36L36 64'],
  undo: ['M36 46h24a13 13 0 0 1 0 26H42', 'M46 34L34 46l12 12'],
};

/** Props of {@link ActionDoneScreen}. */
export interface ActionDoneScreenProps {
  /** What happened, as the dialog's title. */
  title: string;
  /** What follows from it, as the dialog's description. */
  body: string;
  /** The label of the button that moves on. */
  continueLabel: string;
  /** What the button says while the next page loads. */
  leavingLabel: string;
  /** The mark drawn inside the ring. */
  glyph: ActionGlyph;
  /** Moves on to the next page. Called by "Continue" and by Escape. */
  onContinue: () => void;
  /** Set while the next page loads. */
  leaving: boolean;
  /** Where the red grows from, usually the button that was pressed. Defaults to the centre. */
  origin?: ScreenPoint;
}

/**
 * The full-screen, brand-red confirmation shown once an important action is done.
 *
 * @remarks
 * A modal `<dialog>`: the red grows in a circle from `origin`, the title rises, a ring
 * and the glyph draw themselves, and black and white dots (the ladybug's spots) float
 * up between the medal ribbon's dotted bands. It looks the same in both themes, and
 * with reduced motion it appears at once, without animation. Its text may name people,
 * so recordings mask it.
 *
 * @param props - The text, the glyph, what "Continue" does, and the origin.
 * @returns The dialog.
 */
export function ActionDoneScreen({
  title,
  body,
  continueLabel,
  leavingLabel,
  glyph,
  onContinue,
  leaving,
  origin,
}: ActionDoneScreenProps) {
  const titleId = useId();
  const bodyId = useId();
  const growFrom = origin
    ? ({ '--origin-x': `${origin.x}px`, '--origin-y': `${origin.y}px` } as CSSProperties)
    : undefined;

  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      data-private
      onCancel={(event) => {
        event.preventDefault();
        onContinue();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onContinue();
      }}
      style={growFrom}
      className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden border-0 bg-primary p-0 text-primary-foreground backdrop:bg-transparent motion-safe:animate-reveal-circle"
    >
      <div className="relative flex h-full flex-col items-center justify-center gap-7 px-8 py-16 text-center">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-12 dotted-panel" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 dotted-panel" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {FLOATING_DOTS.map((dot) => (
            <span
              key={dot.left}
              className={cn(
                'absolute -bottom-3 rounded-full opacity-0 motion-safe:animate-float-up motion-reduce:hidden',
                dot.left,
                dot.size,
                dot.delay,
                dot.tone,
              )}
            />
          ))}
        </span>

        <h2
          id={titleId}
          className="m-0 max-w-xs font-display text-5xl leading-none font-black uppercase italic motion-safe:animate-rise-in"
        >
          {title}
        </h2>

        <div className="relative size-33">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-primary-foreground/70 opacity-0 motion-safe:animate-ripple motion-reduce:hidden"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-primary-foreground/70 opacity-0 motion-safe:animate-ripple motion-safe:[animation-delay:1.85s] motion-reduce:hidden"
          />
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            data-glyph={glyph}
            className="relative size-full motion-safe:animate-thump"
          >
            <circle
              cx="50"
              cy="50"
              r="48"
              pathLength={1}
              strokeDasharray="1"
              strokeWidth="3"
              strokeLinecap="round"
              className="origin-center -rotate-90 fill-none stroke-primary-foreground [transform-box:fill-box] motion-safe:animate-draw-stroke motion-safe:[stroke-dashoffset:1]"
            />
            {GLYPHS[glyph].map((d) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                strokeDasharray="1"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="fill-none stroke-primary-foreground motion-safe:animate-draw-stroke motion-safe:[animation-delay:1.2s] motion-safe:[animation-duration:0.4s] motion-safe:[stroke-dashoffset:1]"
              />
            ))}
          </svg>
        </div>

        <p
          id={bodyId}
          className="m-0 max-w-sm text-lg break-words motion-safe:animate-rise-in motion-safe:[animation-delay:1.75s]"
        >
          {body}
        </p>

        <Button
          variant="outline"
          onClick={onContinue}
          pending={leaving}
          pendingLabel={leavingLabel}
          className="min-h-12 rounded-full border-primary-foreground px-7 font-display text-xl font-extrabold text-primary-foreground uppercase italic hover:bg-primary-foreground/10 motion-safe:animate-rise-in motion-safe:[animation-delay:2.05s]"
        >
          {continueLabel}
        </Button>
      </div>
    </dialog>
  );
}
