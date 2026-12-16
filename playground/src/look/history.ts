/**
 * Undo / redo for the Look bar: a list of past looks, the present one and the undone ones.
 * Changes that come in quick succession (a drag on a number field, a drag in a colour plane)
 * merge into one step, so one undo takes back one gesture.
 */

export type History<T> = {
  past: readonly T[];
  present: T;
  future: readonly T[];
  /** when the present was last recorded (ms); a change within MERGE_MS replaces it */
  at: number;
};

/** changes closer than this (ms) to the previous one join its step */
export const MERGE_MS = 500;
/** the most steps kept */
export const HISTORY_LIMIT = 200;

export const createHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
  at: Number.NEGATIVE_INFINITY,
});

/** the history after `next` becomes the present at time `now`; an equal value changes nothing,
 * and a new step clears what was undone */
export function record<T>(
  h: History<T>,
  next: T,
  now: number,
  equal: (a: T, b: T) => boolean,
): History<T> {
  if (equal(h.present, next)) return h;
  if (now - h.at < MERGE_MS && h.past.length > 0)
    return { past: h.past, present: next, future: [], at: now };
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [], at: now };
}

export function undo<T>(h: History<T>): History<T> {
  const prev = h.past.at(-1);
  if (prev === undefined) return h;
  return {
    past: h.past.slice(0, -1),
    present: prev,
    future: [h.present, ...h.future],
    at: Number.NEGATIVE_INFINITY,
  };
}

export function redo<T>(h: History<T>): History<T> {
  const next = h.future[0];
  if (next === undefined) return h;
  return {
    past: [...h.past, h.present],
    present: next,
    future: h.future.slice(1),
    at: Number.NEGATIVE_INFINITY,
  };
}

export type HistoryKey = 'undo' | 'redo' | null;

/** which history step a key press asks for: Ctrl / Cmd + Z = undo, with Shift or Ctrl + Y =
 * redo. Null inside a text field, which keeps its own text undo. */
export function historyKey(e: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  inText: boolean;
}): HistoryKey {
  if (e.inText || e.altKey || !(e.ctrlKey || e.metaKey)) return null;
  const k = e.key.toLowerCase();
  if (k === 'z') return e.shiftKey ? 'redo' : 'undo';
  if (k === 'y' && !e.shiftKey) return 'redo';
  return null;
}
