/**
 * Test-only helpers (not exported, not built): mount a component in jsdom and send it pointer and
 * key events the way a browser does (pointer capture is stubbed: jsdom has none).
 */
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export type Mounted = {
  host: HTMLDivElement;
  render: (node: ReactNode) => void;
  unmount: () => void;
};

/** Mount on a fresh host; every element is 200 x 20 at (0, 0) and pointer capture is held. */
export function mount(node: ReactNode): Mounted {
  const proto = Element.prototype as Element & {
    setPointerCapture?: unknown;
    hasPointerCapture?: unknown;
    releasePointerCapture?: unknown;
  };
  proto.setPointerCapture = () => {};
  proto.hasPointerCapture = () => true;
  proto.releasePointerCapture = () => {};
  proto.getBoundingClientRect = () => new DOMRect(0, 0, 200, 20);
  const host = document.createElement('div');
  document.body.append(host);
  const root: Root = createRoot(host);
  const render = (n: ReactNode) => act(() => root.render(n));
  render(node);
  return {
    host,
    render,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

type PointerType =
  'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel' | 'lostpointercapture';

export function pointer(el: Element, type: PointerType, x: number, y = 10, id = 1) {
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        pointerId: id,
        button: 0,
        buttons: type === 'pointerup' ? 0 : 1,
      }),
    );
  });
}

/** A press at x0, moves through `xs`, and a release at the last one. */
export function dragX(el: Element, x0: number, xs: number[], release = true) {
  pointer(el, 'pointerdown', x0);
  for (const x of xs) pointer(el, 'pointermove', x);
  if (release) pointer(el, 'pointerup', xs[xs.length - 1] ?? x0);
}

export function key(el: Element, k: string, init: KeyboardEventInit = {}) {
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: k, ...init }));
  });
}

export function fire(el: EventTarget, ev: Event) {
  act(() => {
    el.dispatchEvent(ev);
  });
}

/** A log of onChange / onDragStart / onDragEnd calls, in order. */
export function lifecycleLog<T>() {
  const log: string[] = [];
  return {
    log,
    onChange: (v: T) => log.push(`change ${String(v)}`),
    onDragStart: () => log.push('start'),
    onDragEnd: (end: string) => log.push(`end ${end}`),
  };
}
