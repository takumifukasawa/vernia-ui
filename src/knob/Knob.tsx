/**
 * Knob: a 0..1 value on a round knob (styles: knob.css, `.vn-knob-*`; model: knob-model.ts).
 * A round knob with a 270° arc (7:30 to 4:30), the value arc in the accent
 * and a pointer line. Six ways to turn it (`mode`; `absolute`, `zoom`, `ruler` and `ring` are
 * experimental):
 * - `fader`: pressing shows a tall narrow fader beside the knob (a fixed overlay; no layout
 *   shift), placed so its value line is at the press: relative, the value does not jump. Drag up /
 *   down; the line and the knob's arc follow; release hides it.
 * - `plain`: vertical drag on the knob itself; while dragging, radial ticks inside the circle
 *   (a clock's dial, fixed; 12 at x1) show the speed: more = faster, fewer = finer; Control / Alt brighten them, Shift's lock turns them accent.
 * - `ruler`: `plain`'s drag with the number field's scale in place of B's fixed dial: ticks around
 *   the inside of the body that turn with the pointer, their spacing following the speed (denser
 *   = faster); coloured like the dial (grey at x1, lighter at other speeds, brighter with
 *   Control / Alt, accent when Shift locks the speed). With Q, a cut across the arc at each 0.1.
 * - `absolute`: the fader opens with its value line at the knob's centre; the value is where
 *   the pointer is on the fader. A click on the knob keeps it open; a click or drag on it sets the
 *   value at the pointer; an outside press or Escape closes it.
 * - `zoom`: hovering scales the knob itself up a little in place (a fixed overlay centred on it,
 *   ~60 ms, no fader, no gauge); the arc, the value arc and the pointer, with the number under it
 *   (`readout="below"`) or beside it (`beside`); while dragging, a speed gauge in the arc's bottom
 *   gap (right faster, left finer; Shift's lock rings the marker). Drag up / down on it as in `plain`, at the same size; leaving it scales it back down.
 *   Touch has no hover: a press opens it and release closes it. `fader` and a touch `zoom` open
 *   only after 3 px of travel or 150 ms held, so a double-click (reset) does not flash them.
 * - `ring` (F): pressing draws the knob's outer arc large around it at once, in place, with the
 *   pointer reaching out to it and B's speed dial between them, without the ticks in the arc's bottom gap over the number
 *   (the knob's own arc hides, so it
 *   reads as that arc growing; the knob's body and number stay; a step up in size). Drag up / down
 *   and sideways as in `plain`; release shrinks it back.
 * Shared: Control the largest step (x100), Alt / Option the smallest (x0.01), Q snap to 0.1 (read mid-drag), Shift holds the current
 * factor; moving right of the press makes the step larger, left smaller (a gauge on the fader,
 * D's gap gauge and B's dial show the speed). Double-click resets to the default with a short animation; wheel ±0.01 (Shift ±0.1)
 * while hovered; ↑ ↓ when focused (Shift 0.1, Alt 0.001); Enter types a number or an expression
 * in x. No words on screen: the value shows as a number inside the fader, and under the knob at
 * all times (`readout="below"`, the default) or beside it on hover / focus / drag (`beside`, fits a
 * control-height row).
 */
import { createPortal } from 'react-dom';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react';
import {
  fieldStateAttrs,
  type FieldStateProps,
  gaugePos,
  newSpeedState,
  tickGap,
  speedAt,
  type SpeedState,
  detectPlatform,
  dragScale,
  freezeHeld,
  focusStepSize,
  keyNames,
  type HeldKeys,
  useDragKeys,
} from '../core';
import { SCRUB_THRESHOLD_PX } from '../format';
import {
  KNOB_PRESS_HOLD_MS,
  KNOB_PX_PER_RANGE,
  KNOB_RESET_MS,
  KNOB_SNAP,
  KNOB_ZOOM_MS,
  animateValue,
  arcPath,
  clamp01,
  dragValue,
  formatKnob,
  knobKeyStep,
  knobWheel,
  placeFader,
  placeZoom,
  polar,
  pressOpens,
  snapKnob,
  ringTicks,
  snapTickAngles,
  KNOB_RING_R,
  valueAtTrackY,
  valueToAngle,
  type FaderBox,
  type FaderPlacement,
  GAP_GAUGE_FAST,
  GAP_GAUGE_SLOW,
  gapGaugeAngle,
  dialTicks,
  inArcGap,
  sidewaysY,
  ringDiameter,
  type KnobReadout,
  type ZoomPlacement,
} from './knob-model';
import { evalExpression } from '../number/number-model';

const KEYS = keyNames(detectPlatform());

export type KnobMode = 'fader' | 'plain' | 'absolute' | 'zoom' | 'ruler' | 'ring';

export type KnobProps = FieldStateProps & {
  label: string;
  value: number;
  onChange: (v: number) => void;
  mode: KnobMode;
  /** the double-click reset value */
  defaultValue?: number;
  /** diameter: `row` = the control height (fits an 18 px row), `big` = 32 px */
  size?: 'row' | 'big';
  /** the number: `below` = always under the knob (default), `beside` = beside it on hover /
   * focus / drag (fits a control-height row) */
  readout?: KnobReadout;
};

/** The fader overlay's box (px); its track is the drag's full range, so x1 keeps the line under
 * the pointer. */
export const FADER_BOX: FaderBox = {
  width: 30,
  height: 18 + KNOB_PX_PER_RANGE + 8,
  trackTop: 18,
  trackH: KNOB_PX_PER_RANGE,
};

type Live = {
  id: number;
  x0: number;
  y0: number;
  /** last pointer y; the unsnapped value; the value at the press (Escape) */
  y: number;
  v: number;
  start: number;
  speed: SpeedState;
  moved: boolean;
  /** C: the value follows a (virtual) pointer on the track */
  absolute: boolean;
  /** viewport y of the track's top, and the virtual pointer (moves x factor) */
  trackTop: number;
  vy: number;
  /** the press started on the fader (`absolute`) */
  onFader: boolean;
  /** pointer travel up since the press (px; down negative) and the knob's diameter (px): the
   * turn of `ruler`'s ticks */
  travel: number;
  diameter: number;
};

type Drag = {
  exp: number;
  keyExp: number;
  snap: boolean;
  frozen: boolean;
  travel: number;
  diameter: number;
};

export function Knob(p: KnobProps) {
  const def = p.defaultValue ?? 0.5;
  const readout = p.readout ?? 'below';
  const knobRef = useRef<HTMLSpanElement>(null);
  const live = useRef<Live | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [fader, setFader] = useState<FaderPlacement | null>(null);
  /** D: the enlarged knob (`closing` while it scales back down) */
  const [zoom, setZoom] = useState<(ZoomPlacement & { closing: boolean }) | null>(null);
  /** F: the large knob (`closing` while it scales back down) */
  const [ring, setRing] = useState<(ZoomPlacement & { closing: boolean }) | null>(null);
  /** A / D: the overlay that opens once the press becomes a drag (3 px, or held 150 ms) */
  const pending = useRef<{ fader?: FaderPlacement; zoom?: ZoomPlacement } | null>(null);
  const pressTimer = useRef<number | null>(null);
  const zoomTimer = useRef<number | null>(null);
  const pressAt = useRef(0);
  /** C: the fader stays open after a click on the knob */
  const [sticky, setSticky] = useState(false);
  const [typing, setTyping] = useState<string | null>(null);
  const anim = useRef<number | null>(null);
  const valueRef = useRef(p.value);
  const onChangeRef = useRef(p.onChange);
  useEffect(() => {
    valueRef.current = p.value;
    onChangeRef.current = p.onChange;
  });

  const stopAnim = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };
  useEffect(() => stopAnim, []);

  const clearTimers = () => {
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    if (zoomTimer.current !== null) window.clearTimeout(zoomTimer.current);
    pressTimer.current = zoomTimer.current = null;
  };
  useEffect(() => clearTimers, []);
  const openPending = () => {
    const q = pending.current;
    pending.current = null;
    if (!q) return;
    if (q.fader) setFader(q.fader);
    if (q.zoom) setZoom({ ...q.zoom, closing: false });
  };

  /** the feedback and the emitted value for the held keys (l.v stays unsnapped) */
  const apply = (l: Live, held: HeldKeys, x: number) => {
    const k = dragScale(held);
    const sp = speedAt(l.speed, sidewaysY(x - l.x0), k.exp, freezeHeld(held));
    l.speed = sp.st;
    p.onChange(snapKnob(l.v, k.snap));
    setDrag({
      exp: sp.exp,
      keyExp: k.exp,
      snap: k.snap,
      frozen: sp.frozen,
      travel: l.travel,
      diameter: l.diameter,
    });
    return sp.exp;
  };
  const lastX = useRef(0);
  const keys = useDragKeys((held) => {
    const l = live.current;
    if (l?.moved) apply(l, held, lastX.current);
  });

  /** `animated`: D's enlarged knob scales back down first (not under reduced motion) */
  const close = (animated = false) => {
    clearTimers();
    pending.current = null;
    setFader(null);
    setSticky(false);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (animated && zoom && !reduced) {
      setZoom({ ...zoom, closing: true });
      zoomTimer.current = window.setTimeout(() => setZoom(null), KNOB_ZOOM_MS);
    } else setZoom(null);
    if (animated && ring && !reduced) {
      setRing({ ...ring, closing: true });
      zoomTimer.current = window.setTimeout(() => setRing(null), KNOB_ZOOM_MS);
    } else setRing(null);
  };

  const begin = (
    e: PointerEvent<HTMLElement>,
    l: Omit<Live, 'id' | 'speed' | 'travel' | 'diameter'>,
  ) => {
    stopAnim();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    live.current = {
      ...l,
      id: e.pointerId,
      speed: newSpeedState(0),
      travel: 0,
      diameter: knobRef.current?.offsetWidth || 18,
    };
    lastX.current = e.clientX;
    keys.begin(e);
  };

  const view = () => ({ width: window.innerWidth, height: window.innerHeight });
  /** D: open the enlarged knob now (hover), or keep it open if it already is */
  const openZoom = () => {
    const el = knobRef.current;
    if (!el) return;
    if (zoomTimer.current !== null) window.clearTimeout(zoomTimer.current);
    zoomTimer.current = null;
    if (zoom && !zoom.closing) return;
    setZoom({ ...placeZoom(el.getBoundingClientRect(), view(), readout), closing: false });
  };
  const hoverZoom = (e: PointerEvent<HTMLElement>) =>
    p.mode === 'zoom' && e.pointerType !== 'touch' && !p.disabled && typing === null;
  const onKnobEnter = (e: PointerEvent<HTMLSpanElement>) => {
    if (hoverZoom(e) && !live.current) openZoom();
  };

  const onKnobDown = (e: PointerEvent<HTMLElement>) => {
    if (p.disabled || e.button !== 0 || typing !== null) return;
    knobRef.current?.focus();
    const r = (knobRef.current ?? e.currentTarget).getBoundingClientRect();
    const v = view();
    let place: FaderPlacement | null = null;
    if (p.mode === 'fader') place = placeFader(r, p.value, e.clientY, FADER_BOX, v);
    else if (p.mode === 'absolute')
      place = placeFader(r, p.value, r.top + r.height / 2, FADER_BOX, v);
    clearTimers();
    pending.current = null;
    if (p.mode === 'absolute') setFader(place);
    else if (hoverZoom(e)) openZoom();
    else if (p.mode === 'ring') {
      // F: at once, with the dial at x1 (a double-click's first press shows it briefly)
      setRing({ ...placeZoom(r, v, readout, ringDiameter(r.width)), closing: false });
      setDrag({ exp: 0, keyExp: 0, snap: false, frozen: false, travel: 0, diameter: r.width });
    } else {
      // A / D: open after 3 px of travel or a 150 ms hold (a double-click never flashes it)
      if (p.mode === 'fader' && place) pending.current = { fader: place };
      if (p.mode === 'zoom') pending.current = { zoom: placeZoom(r, v, readout) };
      pressAt.current = performance.now();
      pressTimer.current = window.setTimeout(() => {
        pressTimer.current = null;
        if (live.current) openPending();
      }, KNOB_PRESS_HOLD_MS);
    }
    begin(e, {
      x0: e.clientX,
      y0: e.clientY,
      y: e.clientY,
      v: p.value,
      start: p.value,
      moved: false,
      absolute: p.mode === 'absolute',
      trackTop: (place?.top ?? 0) + FADER_BOX.trackTop,
      vy: e.clientY,
      onFader: false,
    });
  };

  const onFaderDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (p.disabled || e.button !== 0 || !fader) return;
    e.preventDefault();
    const trackTop = fader.top + FADER_BOX.trackTop;
    const v = valueAtTrackY(e.clientY, trackTop, FADER_BOX.trackH);
    begin(e, {
      x0: e.clientX,
      y0: e.clientY,
      y: e.clientY,
      v,
      start: p.value,
      moved: true,
      absolute: true,
      trackTop,
      vy: e.clientY,
      onFader: true,
    });
    p.onChange(v);
    setDrag({ exp: 0, keyExp: 0, snap: false, frozen: false, travel: 0, diameter: 18 });
  };

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return;
    lastX.current = e.clientX;
    if (!l.moved) {
      if (Math.hypot(e.clientX - l.x0, e.clientY - l.y0) < SCRUB_THRESHOLD_PX) return;
      l.moved = true;
      if (
        pending.current &&
        pressOpens(
          Math.hypot(e.clientX - l.x0, e.clientY - l.y0),
          performance.now() - pressAt.current,
        )
      )
        openPending();
      // C: absolute from the first move (the value is where the pointer is on the track)
      if (l.absolute) l.vy = l.y;
    }
    const held = keys.current();
    const k = dragScale(held);
    const sp = speedAt(l.speed, sidewaysY(e.clientX - l.x0), k.exp, freezeHeld(held));
    l.speed = sp.st;
    const dy = e.clientY - l.y;
    if (l.absolute) {
      l.vy += dy * 10 ** sp.exp;
      l.v = valueAtTrackY(l.vy, l.trackTop, FADER_BOX.trackH);
    } else {
      l.v = dragValue(l.v, dy, sp.exp);
    }
    l.travel -= dy;
    l.y = e.clientY;
    apply(l, held, e.clientX);
  };

  const finish = (e: PointerEvent<HTMLElement>) => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return null;
    live.current = null;
    keys.end();
    setDrag(null);
    return l;
  };

  const onUp = (e: PointerEvent<HTMLElement>) => {
    const l = finish(e);
    if (!l) return;
    // C: a click on the knob keeps the fader open for a click / drag on it
    if (p.mode === 'absolute' && !l.moved && !l.onFader) setSticky(true);

    // D (hover): the enlarged knob stays while the pointer is still on it
    else if (hoverZoom(e) && within(zoomRef.current, e)) return;
    else close(true);
  };

  // D: the enlarged knob is the hit area while it is open; leaving it scales it back down
  const zoomRef = useRef<HTMLSpanElement>(null);
  const onZoomLeave = () => {
    if (!live.current) close(true);
  };

  const onCancel = (e: PointerEvent<HTMLElement>) => {
    if (finish(e)) close(true);
  };

  // C: an outside press closes the sticky fader
  const faderRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!sticky) return;
    const down = (e: Event) => {
      const t = e.target as Node;
      if (knobRef.current?.contains(t) || faderRef.current?.contains(t)) return;
      setSticky(false);
      setFader(null);
    };
    window.addEventListener('pointerdown', down, true);
    return () => window.removeEventListener('pointerdown', down, true);
  }, [sticky]);

  // wheel while hovered, on the knob or on D's enlarged knob (non-passive, so the page does not
  // scroll)
  const disabled = p.disabled === true;
  const zoomOpen = zoom !== null;
  useEffect(() => {
    if (disabled) return;
    const els = [knobRef.current, zoomRef.current].filter((el) => el !== null);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnim();
      const v = knobWheel(valueRef.current, e.deltaY, e.deltaX, e.shiftKey);
      if (v !== valueRef.current) onChangeRef.current(v);
    };
    for (const el of els) el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      for (const el of els) el.removeEventListener('wheel', wheel);
    };
  }, [disabled, zoomOpen]);

  const reset = () => {
    if (p.disabled) return;
    stopAnim();
    // D: a double-click on the enlarged knob keeps it (the pointer is still on it)
    if (p.mode !== 'zoom') close();
    const from = p.value;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / KNOB_RESET_MS);
      onChangeRef.current(animateValue(from, def, t));
      anim.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    anim.current = requestAnimationFrame(step);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (p.disabled) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      stopAnim();
      p.onChange(knobKeyStep(p.value, e.key === 'ArrowUp' ? 1 : -1, focusStepSize(e)));
    } else if (e.key === 'Enter' && !live.current) {
      e.preventDefault();
      close();
      setTyping(formatKnob(p.value));
    } else if (e.key === 'Escape') {
      const l = live.current;
      if (l?.moved) {
        p.onChange(l.start);
        live.current = null;
        keys.end();
        setDrag(null);
      }
      close();
    }
  };

  const angle = valueToAngle(p.value);
  const dragging = drag !== null;
  const tip = p.disabled
    ? `${p.label} (read-only)`
    : `${p.label}: drag up / down, double-click resets, Enter types (dragging: Ctrl largest step, ${KEYS.alt} smallest, Shift hold speed, Q snap)`;
  const pointer = { a: polar(angle, 10), b: polar(angle, 30) };

  return (
    <span
      className="vn-knob"
      data-size={p.size ?? 'row'}
      data-readout={readout}
      data-mode={p.mode}
      data-dragging={dragging || undefined}
      data-open={fader !== null || zoom !== null || undefined}
      data-ring={ring !== null || undefined}
    >
      <span
        ref={knobRef}
        role="slider"
        tabIndex={p.disabled ? -1 : 0}
        className="vn-knob-knob vn-field"
        {...fieldStateAttrs(p)}
        aria-label={p.label}
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={p.value}
        aria-valuetext={formatKnob(p.value)}
        aria-orientation="vertical"
        title={tip}
        onPointerEnter={onKnobEnter}
        onPointerDown={onKnobDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onLostPointerCapture={onCancel}
        onDoubleClick={reset}
        onKeyDown={onKeyDown}
      >
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <circle className="vn-knob-body" r="33" />
          <path className="vn-knob-track" d={arcPath(42, -135, 135)} />
          <path className="vn-knob-value" d={arcPath(42, -135, angle)} />
          {p.mode === 'ruler' && drag && (
            <g
              className="vn-knob-ruler"
              data-x1={drag.exp === 0 || undefined}
              data-key={drag.keyExp !== 0 || undefined}
              data-locked={drag.frozen || undefined}
            >
              {ringTicks(drag.travel, tickGap(drag.exp), drag.diameter).map((a) => {
                const s = polar(a, KNOB_RING_R - 5);
                const t = polar(a, KNOB_RING_R + 4);
                return <line key={a} x1={s.x} y1={s.y} x2={t.x} y2={t.y} />;
              })}
            </g>
          )}
          {p.mode === 'ruler' && drag?.snap && (
            <g className="vn-knob-snap">
              {snapTickAngles().map((a) => {
                const s = polar(a, 36);
                const t = polar(a, 48);
                return <line key={a} x1={s.x} y1={s.y} x2={t.x} y2={t.y} />;
              })}
            </g>
          )}
          {p.mode === 'plain' && drag && <SpeedDial drag={drag} />}
          <line
            className="vn-knob-pointer"
            x1={pointer.a.x}
            y1={pointer.a.y}
            x2={pointer.b.x}
            y2={pointer.b.y}
          />
        </svg>
      </span>
      {typing !== null ? (
        <span className="vn-knob-typing">
          <span className="vn-knob-fx" aria-hidden="true">
            ƒ
          </span>
          <input
            className="vn-knob-input"
            autoFocus
            aria-label={p.label}
            title={`${p.label}: a number from 0 to 1 or an expression in x`}
            spellCheck={false}
            autoComplete="off"
            value={typing}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setTyping(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                const v = e.key === 'Enter' ? evalExpression(typing, p.value) : null;
                setTyping(null);
                if (v !== null) p.onChange(clamp01(v));
                knobRef.current?.focus();
              }
            }}
            onBlur={() => {
              const v = evalExpression(typing, p.value);
              setTyping(null);
              if (v !== null) p.onChange(clamp01(v));
            }}
          />
        </span>
      ) : (
        <span className="vn-knob-readout" aria-hidden="true">
          {formatKnob(p.value)}
        </span>
      )}
      {/* the zoom goes to document.body: a theme applied below <body> does not reach it (a target
          for the portal can be added when that is needed) */}
      {zoom &&
        createPortal(
          <KnobZoom
            boxRef={zoomRef}
            place={zoom}
            value={p.value}
            closing={zoom.closing}
            drag={drag}
            handlers={{
              onPointerDown: onKnobDown,
              onPointerMove: onMove,
              onPointerUp: onUp,
              onPointerCancel: onCancel,
              onLostPointerCapture: onCancel,
              onPointerLeave: onZoomLeave,
              onDoubleClick: reset,
            }}
          />,
          document.body,
        )}
      {ring &&
        createPortal(
          <KnobZoom place={ring} value={p.value} closing={ring.closing} drag={drag} ring />,
          document.body,
        )}
      {fader && (
        <KnobFader
          boxRef={faderRef}
          place={fader}
          value={p.value}
          defaultValue={def}
          drag={drag}
          absolute={p.mode === 'absolute'}
          handlers={
            p.mode === 'absolute'
              ? {
                  onPointerDown: onFaderDown,
                  onPointerMove: onMove,
                  onPointerUp: onUp,
                  onPointerCancel: onCancel,
                  onLostPointerCapture: onCancel,
                }
              : undefined
          }
        />
      )}
    </span>
  );
}

/** Whether the pointer is inside `el`'s box. */
const within = (el: HTMLElement | null, e: { clientX: number; clientY: number }) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
};

type ZoomHandlers = FaderHandlers & {
  onPointerLeave: () => void;
  onDoubleClick: () => void;
};

/** D's enlarged knob: a fixed overlay on the knob (portaled, so no ancestor clips or shifts it),
 * scaling from the knob's size around its centre; the arc, the value arc and the pointer, and the
 * number beside it (outside the circle, so it does not cover the pointer). While open it takes the knob's pointer input (it covers
 * the knob), so the drag happens on it at the size it opened at. */
function KnobZoom({
  boxRef,
  ...p
}: {
  boxRef?: Ref<HTMLSpanElement>;
  place: ZoomPlacement;
  value: number;
  closing: boolean;
  drag: Drag | null;
  /** F: only the outer arc and a pointer reaching out to it, large, around the knob that stays
   * in place (no body or number; the knob's own number stays); no input of its own (the knob keeps the capture) */
  ring?: boolean;
  handlers?: ZoomHandlers;
}) {
  const d = p.drag;
  const angle = valueToAngle(p.value);
  const a = polar(angle, 10);
  const b = polar(angle, 33);
  // F: the pointer reaches out to just inside the large arc (it grows with the arc as it opens)
  const ringEnd = polar(angle, 36);
  const style = {
    left: p.place.left,
    top: p.place.top,
    width: p.place.size,
    height: p.place.size,
    transformOrigin: `${p.place.originX}px ${p.place.originY}px`,
    '--vn-knob-zoom-from': p.place.scale,
    '--vn-knob-zoom-ms': `${KNOB_ZOOM_MS}ms`,
  } as CSSProperties;
  return (
    <span
      ref={boxRef}
      className="vn-knob-zoom vn"
      data-closing={p.closing || undefined}
      data-num-side={p.place.numSide}
      data-ring={p.ring || undefined}
      style={style}
      aria-hidden="true"
      {...(p.closing || !p.handlers ? {} : p.handlers)}
    >
      <svg viewBox="-50 -50 100 100">
        {!p.ring && <circle className="vn-knob-body" r="33" />}
        <path className="vn-knob-track" d={arcPath(42, -135, 135)} />
        <path className="vn-knob-value" d={arcPath(42, -135, angle)} />
        {p.ring ? (
          <line className="vn-knob-pointer" x1={a.x} y1={a.y} x2={ringEnd.x} y2={ringEnd.y} />
        ) : (
          <line className="vn-knob-pointer" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        )}
        {d && !p.ring && <GapGauge drag={d} />}
        {/* F: B's dial, drawn large between the knob and the arc (it grows with them) */}
        {d && p.ring && <SpeedDial drag={d} r1={24} r2={33} skipGap />}
      </svg>
      {!p.ring && <span className="vn-knob-zoom-num">{formatKnob(p.value)}</span>}
    </span>
  );
}

/** B's speed dial: radial ticks inside the circle like a clock's, fixed from 12 o'clock;
 * more = faster. Grey at x1; Control / Alt brighten them; Shift's
 * lock turns them accent. */
function SpeedDial({
  drag: d,
  r1 = 20,
  r2 = 29,
  skipGap = false,
}: {
  drag: Drag;
  r1?: number;
  r2?: number;
  /** F: leave out the ticks in the arc's bottom gap (they would cross the number) */
  skipGap?: boolean;
}) {
  return (
    <g
      className="vn-knob-dial"
      data-x1={d.exp === 0 || undefined}
      data-key={d.keyExp !== 0 || undefined}
      data-locked={d.frozen || undefined}
    >
      {dialTicks(d.exp)
        .filter((t) => !skipGap || !inArcGap(t))
        .map((t) => {
          const a = polar(t, r1);
          const b = polar(t, r2);
          return <line key={t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
        })}
    </g>
  );
}

/** The speed gauge in the arc's bottom gap (the fader's gauge turned into an arc): a track, a
 * notch at x1, and a marker that is grey at x1 and accent otherwise; Control / Alt or Shift's lock
 * tint the track, and the lock rings the marker. */
function GapGauge({ drag: d }: { drag: Drag }) {
  const m = polar(gapGaugeAngle(d.exp), 42);
  const n1 = polar(180, 36);
  const n2 = polar(180, 48);
  return (
    <g
      className="vn-knob-gap"
      data-x1={d.exp === 0 || undefined}
      data-key={d.keyExp !== 0 || undefined}
      data-locked={d.frozen || undefined}
    >
      <path className="vn-knob-gap-track" d={arcPath(42, GAP_GAUGE_FAST, GAP_GAUGE_SLOW)} />
      <line className="vn-knob-gap-notch" x1={n1.x} y1={n1.y} x2={n2.x} y2={n2.y} />
      {d.frozen && <circle className="vn-knob-gap-lock" cx={m.x} cy={m.y} r="11" />}
      <circle className="vn-knob-gap-marker" cx={m.x} cy={m.y} r="7" />
    </g>
  );
}

type FaderHandlers = {
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLSpanElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLSpanElement>) => void;
  onPointerCancel: (e: PointerEvent<HTMLSpanElement>) => void;
  onLostPointerCapture: (e: PointerEvent<HTMLSpanElement>) => void;
};

const pct = (v: number) => `${(1 - clamp01(v)) * 100}%`;

/** The fader overlay: readout, a track with a fill from 0, marks at 0 / 0.5 / 1 (left), the
 * default as a notch (right), the value line, Q's snap ticks and a speed gauge (right edge). */
function KnobFader({
  boxRef,
  ...p
}: {
  boxRef: Ref<HTMLSpanElement>;
  place: FaderPlacement;
  value: number;
  defaultValue: number;
  drag: Drag | null;
  absolute: boolean;
  handlers?: FaderHandlers;
}) {
  const box: CSSProperties = {
    left: p.place.left,
    top: p.place.top,
    width: FADER_BOX.width,
    height: FADER_BOX.height,
  };
  const track: CSSProperties = { top: FADER_BOX.trackTop, height: FADER_BOX.trackH };
  const d = p.drag;
  return (
    <span
      ref={boxRef}
      className="vn-knob-fader"
      aria-hidden="true"
      data-side={p.place.side}
      data-absolute={p.absolute || undefined}
      style={box}
      {...p.handlers}
    >
      <span className="vn-knob-fader-readout">{formatKnob(p.value)}</span>
      <span className="vn-knob-fader-track" style={track}>
        <span className="vn-knob-fader-fill" style={{ top: pct(p.value) }} />
        {d?.snap && (
          <span
            className="vn-knob-fader-snap"
            style={{ backgroundSize: `100% ${KNOB_SNAP * 100}%` }}
          />
        )}
        {[0, 0.5, 1].map((m) => (
          <i key={m} className="vn-knob-fader-mark" style={{ top: pct(m) }} />
        ))}
        <i className="vn-knob-fader-default" style={{ top: pct(p.defaultValue) }} />
        <i className="vn-knob-fader-line" style={{ top: pct(p.value) }} />
      </span>
      {d && (
        <span
          className="vn-knob-fader-speed"
          data-x1={d.exp === 0 || undefined}
          data-key={d.keyExp > 0 ? 'up' : d.keyExp < 0 ? 'down' : undefined}
          data-locked={d.frozen || undefined}
          style={track}
        >
          <i style={{ top: `${gaugePos(d.exp) * 100}%` }} />
        </span>
      )}
    </span>
  );
}
