/**
 * Where a drag starts and ends, for the owner of an input (grouping one drag into one undo step,
 * recording a gesture). A drag is a press that becomes continuous adjustment: `onDragStart` comes
 * once, before the drag's first onChange; `onDragEnd` comes exactly once per `onDragStart`, after
 * the drag's last onChange, on every path (release, Escape, lost pointer capture, window blur,
 * unmount). A press that ends as a click, and discrete edits (keys, step buttons, typed values,
 * wheel, double-click reset) call only onChange.
 */
import { useEffect, useState } from 'react';

/** How a drag ended: released (keep the value), Escape (the input has already called onChange with the value it had at the start, when the drag had changed it), or the pointer capture was lost / the window blurred / the input unmounted mid-drag (keep the value as it is). */
export type DragEnd = 'commit' | 'cancel' | 'lost';
export type DragLifecycleProps = {
  /** Once per drag, before the drag's first onChange. */
  onDragStart?: () => void;
  /** Once per drag that called onDragStart, after its last onChange. */
  onDragEnd?: (end: DragEnd) => void;
};

export type DragLifecycle = {
  /** The drag starts (a no-op while one is in progress: keys mid-drag do not start another). */
  start: () => void;
  /** The drag ends (a no-op when none is in progress, so every path may call it). */
  end: (end: DragEnd) => void;
  active: () => boolean;
  /** Use these callbacks from now on (the owner's latest props). */
  update: (props: DragLifecycleProps, onLost?: () => void) => void;
};

type BlurTarget = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

/**
 * The start / end pairing. With `win`, a blur of it during a drag ends the drag ('lost') and then
 * calls `onLost` (the input drops its drag).
 */
export function createDragLifecycle(
  props: DragLifecycleProps,
  win?: BlurTarget,
  onLost?: () => void,
): DragLifecycle {
  let p = props;
  let lost = onLost;
  let active = false;
  let detach: (() => void) | null = null;
  const end = (kind: DragEnd) => {
    if (!active) return;
    active = false;
    detach?.();
    detach = null;
    p.onDragEnd?.(kind);
  };
  const blur = () => {
    if (!active) return;
    end('lost');
    lost?.();
  };
  const start = () => {
    if (active) return;
    active = true;
    if (win) {
      win.addEventListener('blur', blur);
      detach = () => win.removeEventListener('blur', blur);
    }
    p.onDragStart?.();
  };
  const update = (next: DragLifecycleProps, nextLost?: () => void) => {
    p = next;
    lost = nextLost;
  };
  return { start, end, active: () => active, update };
}

/**
 * The lifecycle for a component: the latest `p` callbacks, window blur ends a drag ('lost', then
 * `onLost` so the input drops its drag state), unmount mid-drag ends it ('lost').
 */
export function useDragLifecycle(p: DragLifecycleProps, onLost?: () => void): DragLifecycle {
  const [life] = useState(() =>
    createDragLifecycle(p, typeof window === 'undefined' ? undefined : window, onLost),
  );
  useEffect(() => {
    life.update(p, onLost);
  });
  useEffect(() => () => life.end('lost'), [life]);
  return life;
}
