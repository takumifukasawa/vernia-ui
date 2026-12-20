/**
 * Press / drag / click on a value: a press that moves less than DRAG_THRESHOLD_PX sideways is a
 * click; once it moves, every move reports the sideways step since the last move and the speed
 * (drag-speed.ts: the vertical offset since the press, Control / Alt, Shift). Escape (`cancel`)
 * ends a drag and lets the owner restore its value. `lifecycle` (DragLifecycleProps) brackets each drag:
 * start at the threshold, end on release ('commit'), Escape ('cancel', after the owner's restore),
 * pointer cancel / lost capture / window blur / unmount ('lost').
 * The keys are read mid-drag (useDragKeys, on window during the drag only): Control (largest step, x100) and Alt (smallest, x0.01)
 * fix the speed (the vertical offset is ignored while held, and the release re-bases the vertical
 * origin to the pointer; unless `scaleKeys: false`), Shift freezes it (Control with
 * `scaleKeys: false`), Q sets `snap`.
 */
import { useRef, useState, type PointerEvent } from 'react';
import { dragScale, freezeHeld, type HeldKeys } from './drag-modifiers';
import { newSpeedState, speedAt, type SpeedState } from './drag-speed';
import { useDragKeys } from './use-drag-keys';
import { useDragLifecycle, type DragLifecycleProps } from './drag-lifecycle';

/** Sideways travel (px) before a press becomes a drag; less is a click. */
export const DRAG_THRESHOLD_PX = 3;

export type DragPress = {
  x0: number;
  y0: number;
  rect: DOMRect;
};
export type DragMove = {
  /** sideways px since the last move */
  dx: number;
  /** log10 of the speed (0 = x1; vertical speed plus the Shift / Alt keys) */
  exp: number;
  /** Q held: the owner snaps what it emits */
  snap: boolean;
  /** all keys held now */
  held: HeldKeys;
  press: DragPress;
  clientX: number;
  clientY: number;
};
/** The live feedback: speed, the key part of it, Q, and how far the pointer moved sideways. */
export type DragFeedback = {
  exp: number;
  keyExp: number;
  snap: boolean;
  offset: number;
  /** the freeze key held: the vertical speed is frozen */
  frozen: boolean;
};

export type DragValueHandlers = {
  /** A press started (after focus / capture); false = ignore this press. */
  onPress?: (e: PointerEvent<HTMLElement>, press: DragPress) => boolean | void;
  /** The first move past the threshold (before its onMove). */
  onDragStart?: (press: DragPress, clientX: number) => void;
  onMove: (m: DragMove) => void;
  onClick?: (press: DragPress, e: PointerEvent<HTMLElement>) => void;
  /** The held keys changed during a drag (no pointer move): `snap` / `held` as in onMove. */
  onKeys?: (k: { snap: boolean; held: HeldKeys }) => void;
};

export type DragValueOptions = {
  disabled?: boolean;
  /** Control / Alt scale the speed and Shift freezes it (default true; false when Shift / Alt
   * pick a colour channel: then Control freezes). */
  scaleKeys?: boolean;
  /** The drag starts after the threshold in any direction (default: sideways only). */
  anyDirection?: boolean;
  /** The owner's onDragStart / onDragEnd. */
  lifecycle?: DragLifecycleProps;
};

type Live = DragPress & {
  id: number;
  x: number;
  y: number;
  speed: SpeedState;
  moved: boolean;
};

export function useDragValue(h: DragValueHandlers, opts: DragValueOptions = {}) {
  const live = useRef<Live | null>(null);
  const [drag, setDrag] = useState<DragFeedback | null>(null);
  const scaleOpts = { scaleKeys: opts.scaleKeys ?? true };
  const feedback = (l: Live, held: HeldKeys) => {
    const k = dragScale(held, scaleOpts);
    // a scale key fixes the speed (the vertical offset is ignored); its release re-bases the origin;
    // the freeze key (Shift) freezes the vertical speed (model speedAt)
    const sp = speedAt(l.speed, l.y, k.exp, freezeHeld(held, scaleOpts));
    l.speed = sp.st;
    return {
      exp: sp.exp,
      keyExp: k.exp,
      snap: k.snap,
      offset: l.x - l.x0,
      frozen: sp.frozen,
    };
  };
  const keys = useDragKeys((held) => {
    const l = live.current;
    if (!l?.moved) return;
    const f = feedback(l, held);
    setDrag(f);
    h.onKeys?.({ snap: f.snap, held });
  });

  const drop = () => {
    live.current = null;
    keys.end();
    setDrag(null);
  };
  const life = useDragLifecycle(opts.lifecycle ?? {}, drop);

  const end = (e: PointerEvent<HTMLElement>, how: 'commit' | 'lost' = 'lost') => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return null;
    drop();
    life.end(how);
    return l;
  };

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (opts.disabled || e.button !== 0) return;
      const el = e.currentTarget;
      const press: DragPress = { x0: e.clientX, y0: e.clientY, rect: el.getBoundingClientRect() };
      if (h.onPress?.(e, press) === false) return;
      el.focus();
      el.setPointerCapture?.(e.pointerId);
      live.current = {
        ...press,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        speed: newSpeedState(e.clientY),
        moved: false,
      };
      keys.begin(e);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const l = live.current;
      if (!l || l.id !== e.pointerId) return;
      if (!l.moved) {
        const travel = opts.anyDirection
          ? Math.hypot(e.clientX - l.x0, e.clientY - l.y0)
          : Math.abs(e.clientX - l.x0);
        if (travel < DRAG_THRESHOLD_PX) return;
        l.moved = true;
        life.start();
        h.onDragStart?.(l, e.clientX);
        l.x = e.clientX;
      }
      l.y = e.clientY;
      const held = keys.current();
      const f = feedback(l, held);
      h.onMove({
        dx: e.clientX - l.x,
        exp: f.exp,
        snap: f.snap,
        held,
        press: l,
        clientX: e.clientX,
        clientY: e.clientY,
      });
      l.x = e.clientX;
      setDrag(f);
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const l = end(e, 'commit');
      if (l && !l.moved) h.onClick?.(l, e);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => end(e),
    onLostPointerCapture: (e: PointerEvent<HTMLElement>) => end(e),
  };

  /** Escape: end a drag in progress, `restore` the owner's value (onChange with the start value
   * when it changed), then end the lifecycle ('cancel'); true when there was a drag. */
  const cancel = (restore?: () => void) => {
    if (!live.current?.moved) return false;
    drop();
    restore?.();
    life.end('cancel');
    return true;
  };

  return { handlers, drag, cancel, held: keys.held };
}
