'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { ScreenPoint } from './action-done-screen';

/** How long a confirmation shows before moving on by itself, in milliseconds. */
export const DEFAULT_SETTLE_MS = 4800;

/** What {@link useActionDone} gives a component that shows an `ActionDoneScreen`. */
export interface ActionDone {
  /** Set once the action is done: where the red grows from, if known. */
  readonly shown: { readonly origin?: ScreenPoint } | null;
  /** Shows the confirmation, growing from the bottom centre of `from` when given. */
  readonly show: (from?: Element | null) => void;
  /** Set while the next page loads. */
  readonly leaving: boolean;
  /** Moves on now. Later calls do nothing. */
  readonly moveOn: () => void;
}

/**
 * Runs the confirmation that follows an action: show it, then move on once.
 *
 * @remarks
 * After `settleAfterMs`, or at once through `moveOn` ("Continue" or Escape), it calls
 * `next` a single time and reports `leaving` while the next page loads.
 *
 * @param next - What moving on does, such as opening another page.
 * @param settleAfterMs - How long the confirmation shows before moving on by itself.
 * @returns The confirmation's state and controls.
 *
 * @example
 * ```ts
 * const done = useActionDone(() => router.push('/admin'));
 * ```
 */
export function useActionDone(next: () => void, settleAfterMs = DEFAULT_SETTLE_MS): ActionDone {
  const left = useRef(false);
  const latestNext = useRef(next);
  const [shown, setShown] = useState<{ origin?: ScreenPoint } | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    latestNext.current = next;
  }, [next]);

  const moveOn = useCallback(() => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    latestNext.current();
  }, []);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(moveOn, settleAfterMs);
    return () => clearTimeout(timer);
  }, [shown, moveOn, settleAfterMs]);

  const show = useCallback((from?: Element | null) => {
    const rect = from?.getBoundingClientRect();
    setShown(rect ? { origin: { x: rect.left + rect.width / 2, y: rect.bottom - 32 } } : {});
  }, []);

  return { shown, show, leaving, moveOn };
}
