/**
 * Pointer capture for absolute picks (a plane, strip, wheel or disc) with the drag keys. A press
 * sets the value under the pointer; while Control (x10) or Alt / Option (x0.1) is held the pick
 * follows a virtual pointer that moves by the pointer's motion times the factor
 * (virtual-pointer.ts), so the handle leaves the pointer and the change of speed is visible. Q asks
 * the owner to snap (`snap` in `set`; `snap` in the result shows the snap mark). Keys are read
 * mid-drag (window listeners during the drag only). `lifecycle` (DragLifecycleProps): the press
 * starts the drag (before its first set), the release ends it ('commit'), pointer cancel / lost
 * capture / window blur / unmount end it ('lost').
 */
import { useEffect, useRef, type PointerEvent } from 'react';
import { moveVirtualPointer, startVirtualPointer, type VirtualPointer } from './virtual-pointer';
import { dragScale, scaleFactor, type HeldKeys } from './drag-modifiers';
import { useDragKeys } from './use-drag-keys';
import { useDragLifecycle, type DragLifecycleProps } from './drag-lifecycle';

export type PickSet = (x: number, y: number, r: DOMRect, snap: boolean) => void;

export function usePickDrag(
  set: PickSet,
  opts: {
    disabled?: boolean;
    onPress?: (e: PointerEvent<HTMLElement>, r: DOMRect) => boolean;
    /** The owner's onDragStart / onDragEnd. */
    lifecycle?: DragLifecycleProps;
  } = {},
) {
  const vp = useRef<VirtualPointer | null>(null);
  const rect = useRef<DOMRect | null>(null);
  const setRef = useRef(set);
  useEffect(() => {
    setRef.current = set;
  });
  const keys = useDragKeys((held: HeldKeys) => {
    const v = vp.current;
    if (v && rect.current) setRef.current(v.eff.x, v.eff.y, rect.current, dragScale(held).snap);
  });
  const drop = () => {
    vp.current = null;
    keys.end();
  };
  const life = useDragLifecycle(opts.lifecycle ?? {}, drop);
  const end = (how: 'commit' | 'lost') => {
    drop();
    life.end(how);
  };

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0 || opts.disabled) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (opts.onPress && !opts.onPress(e, r)) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.focus();
      rect.current = r;
      vp.current = startVirtualPointer({ x: e.clientX, y: e.clientY });
      keys.begin(e);
      life.start();
      set(e.clientX, e.clientY, r, dragScale(keys.current()).snap);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const v = vp.current;
      if (!v || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
      const r = e.currentTarget.getBoundingClientRect();
      rect.current = r;
      const k = dragScale(keys.current());
      const next = moveVirtualPointer(v, { x: e.clientX, y: e.clientY }, scaleFactor(k), r);
      vp.current = next;
      set(next.eff.x, next.eff.y, r, k.snap);
    },
    onPointerUp: () => end('commit'),
    onPointerCancel: () => end('lost'),
    onLostPointerCapture: () => end('lost'),
  };
  return { handlers, snap: dragScale(keys.held).snap };
}
