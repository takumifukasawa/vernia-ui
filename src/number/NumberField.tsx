/**
 * NumberField: a number you drag to adjust (styles: number.css, `.vn-num-*`). The hints are
 * visual only (no words on screen; words go to aria-label / title):
 * - hover: ◂ ▸ step buttons at both ends;
 * - drag (all feedback inside the field's own box, nothing outside; continuous speed): moving
 *   the pointer up / down from the press makes the drag faster / slower (one decade per 40 px
 *   beyond a 6 px dead zone, x0.01..x100; model speedExp). A tick strip along the bottom edge whose
 *   spacing follows the speed (denser = faster) slides with the drag, and a thin gauge at the right
 *   end shows log10(speed) with a marker (centre notch = x1, top = x100, bottom = x0.01);
 * - a press away from the value line of a ranged field jumps to the pointer;
 * - a click without moving = typing, with a leading ƒ (expressions in `x`); with `typed={false}`
 *   there is no typing: a click on a ranged field sets the value under the pointer (a seek bar);
 * - snap: the owner's magnet button (`snap`), or Q held while dragging; snap ticks on a bar.
 * Control / Alt / Shift / Q / ↑ ↓ are shortcuts for the same operations, never the only way.
 * Keys (drag-modifiers.ts): while dragging Control = the largest step (x100), Alt / Option = the
 * smallest (x0.01), Shift = hold the
 * speed, Q = snap, read mid-drag (window listeners during the drag only). The key puts the gauge's marker at
 * its end; a cap at the gauge's top (Control) or bottom (Alt) shows
 * the key part; Q shows the snap ticks and a magnet glyph. Focused: ↑ ↓ = ±1 step, Shift = ± snap
 * interval, Alt / Option = ±0.1 step, PageUp / PageDown = ±10 steps, Home / End = min / max,
 * Cmd+= (Ctrl+= off macOS) = expression mode.
 */
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import {
  gaugePos,
  newSpeedState,
  speedAt,
  tickGap,
  type SpeedState,
  detectPlatform,
  dragScale,
  freezeHeld,
  keyNames,
  numberFocusKey,
  type HeldKeys,
  useDragKeys,
  fieldStateAttrs,
  type FieldStateProps,
  useDragLifecycle,
  type DragLifecycleProps,
  type DataAttrs,
  dataAttrs,
} from '../core';
import { formatNumber, SCRUB_THRESHOLD_PX } from '../format';
import {
  barGeometry,
  clampValue,
  dragRate,
  evalExpression,
  hasRange,
  keyStepValue,
  navKeyValue,
  pressMode,
  snapTo,
  stepValue,
  tidy,
  valueAtX,
  type NumberSpec,
  type PressMode,
} from './number-model';

const PLATFORM = detectPlatform();
const KEYS = keyNames(PLATFORM);

export type FieldPosition = 'single' | 'start' | 'mid' | 'end';

/** `onDragStart` / `onDragEnd` bracket a drag (DragLifecycleProps); the ranged field's jump to the
 * pointer is the drag's first onChange. Arrow keys, the step buttons and a typed value call only
 * onChange. */
export type NumberFieldProps = FieldStateProps &
  DragLifecycleProps &
  DataAttrs & {
    /** Accessible name ("Position X"). */
    label: string;
    value: number;
    spec: NumberSpec;
    onChange: (v: number) => void;
    /** The owner's snap button is on. */
    snap?: boolean;
    /** A short dim glyph inside the field on the left (an axis "X"). */
    axis?: string;
    /** Joined fields of a vector: which corners are round. */
    position?: FieldPosition;
    /** `false`: no typing (click, Enter and Cmd+= do not open the text); a click without moving
     * on a ranged field sets the value under the pointer, and the field is a `slider`. */
    typed?: boolean;
    /** The value as words for assistive technology (`aria-valuetext`: "1:23", "50 %"). */
    valueText?: (v: number) => string;
  };

type Press = {
  id: number;
  x: number;
  x0: number;
  /** last pointer y; the speed rule's state (origin, key part, Shift-frozen speed) */
  y: number;
  speed: SpeedState;
  v: number;
  start: number;
  rect: { left: number; width: number };
  moved: boolean;
  mode: PressMode;
};

/** log10 of the drag speed (0 = x1), its key part (Shift +1 / Alt -1), Q, and how far the
 * pointer moved sideways */
type Drag = { exp: number; keyExp: number; snap: boolean; offset: number; frozen: boolean };

export function NumberField(p: NumberFieldProps) {
  const [typing, setTyping] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const press = useRef<Press | null>(null);
  const quickSnap = useRef(false);
  const { spec } = p;
  const shown = formatNumber(p.value, spec.precision, spec.fixedPrecision);
  const typed = p.typed !== false;
  const name = p.axis ? `${p.label} ${p.axis}` : p.label;

  /** the drag's feedback and emitted value for the held keys (pr.v stays unsnapped) */
  const apply = (pr: Press, held: HeldKeys) => {
    const k = dragScale(held);
    const sp = speedAt(pr.speed, pr.y, k.exp, freezeHeld(held));
    pr.speed = sp.st;
    const exp = sp.exp;
    const snapped = p.snap || k.snap ? snapTo(pr.v, spec.snap) : pr.v;
    p.onChange(clampValue(spec, tidy(snapped)));
    setDrag({
      exp,
      keyExp: k.exp,
      snap: k.snap,
      offset: pr.x - pr.x0,
      frozen: sp.frozen,
    });
  };
  const keys = useDragKeys((held) => {
    const pr = press.current;
    if (pr?.moved) apply(pr, held);
  });
  const drop = () => {
    press.current = null;
    keys.end();
    setDrag(null);
  };
  const life = useDragLifecycle(p, drop);

  const finishDrag = (e: PointerEvent<HTMLDivElement>, end: 'commit' | 'lost' = 'lost') => {
    const pr = press.current;
    if (!pr || pr.id !== e.pointerId) return null;
    drop();
    life.end(end);
    return pr;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (p.disabled || e.button !== 0) return;
    const el = e.currentTarget;
    el.focus();
    el.setPointerCapture?.(e.pointerId);
    const r = el.getBoundingClientRect();
    const rect = { left: r.left, width: r.width };
    press.current = {
      id: e.pointerId,
      x: e.clientX,
      x0: e.clientX,
      y: e.clientY,
      speed: newSpeedState(e.clientY),
      v: p.value,
      start: p.value,
      rect,
      moved: false,
      mode: pressMode(spec, p.value, e.clientX, rect),
    };
    keys.begin(e, quickSnap.current ? ['q'] : []);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const pr = press.current;
    if (!pr || pr.id !== e.pointerId) return;
    if (!pr.moved) {
      if (Math.abs(e.clientX - pr.x0) < SCRUB_THRESHOLD_PX) return;
      pr.moved = true;
      life.start();
      if (pr.mode === 'absolute') {
        pr.v = valueAtX(spec, e.clientX, pr.rect) ?? pr.v;
        pr.x = e.clientX;
      }
    }
    pr.y = e.clientY;
    const held = keys.current();
    const sp = speedAt(pr.speed, pr.y, dragScale(held).exp, freezeHeld(held));
    pr.speed = sp.st;
    const exp = sp.exp;
    pr.v = clampValue(spec, pr.v + (e.clientX - pr.x) * dragRate(spec, pr.rect.width, 10 ** exp));
    pr.x = e.clientX;
    apply(pr, held);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const pr = finishDrag(e, 'commit');
    if (!pr || pr.moved) return;
    if (typed) return setTyping(shown);
    // a click on a seek bar: the value under the pointer, as one discrete change
    const at = valueAtX(spec, pr.x0, pr.rect);
    if (at === null) return;
    const v = clampValue(spec, tidy(p.snap ? snapTo(at, spec.snap) : at));
    if (v !== p.value) p.onChange(v);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (p.disabled) return;
    const action = press.current?.moved ? null : numberFocusKey(e, PLATFORM);
    const nav = press.current?.moved ? null : navKeyValue(spec, p.value, e.key);
    if (nav !== null) {
      e.preventDefault();
      if (nav !== p.value) p.onChange(nav);
    } else if (e.code === 'KeyQ' || e.key === 'q' || e.key === 'Q') {
      quickSnap.current = true;
    } else if (action?.kind === 'step') {
      e.preventDefault();
      p.onChange(keyStepValue(spec, p.value, action.dir, action.size));
    } else if (typed && (action?.kind === 'expression' || e.key === 'Enter')) {
      e.preventDefault();
      setTyping(shown);
    } else if (e.key === 'Escape' && press.current?.moved) {
      // cancel the drag: back to the value it started from
      const start = press.current.start;
      if (p.value !== start) p.onChange(start);
      drop();
      life.end('cancel');
    }
  };

  const radius = `vn-num vn-num-${p.position ?? 'single'}`;

  if (typing !== null) {
    const done = (commit: boolean) => {
      const v = commit ? evalExpression(typing, p.value) : null;
      setTyping(null);
      if (v !== null) p.onChange(clampValue(spec, v));
    };
    return (
      <div className={radius} data-typing="true">
        <span className="vn-num-fx" aria-hidden="true">
          ƒ
        </span>
        <input
          className="vn-num-input vn-field"
          {...fieldStateAttrs({ invalid: p.invalid })}
          autoFocus
          aria-label={name}
          title={`${name}: a number or an expression in x`}
          spellCheck={false}
          autoComplete="off"
          value={typing}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setTyping(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') done(true);
            else if (e.key === 'Escape') done(false);
          }}
          onBlur={() => done(true)}
        />
      </div>
    );
  }

  const bar = barGeometry(spec, p.value);
  const dragging = drag !== null;
  const snapping = p.snap || drag?.snap === true;
  const snapTicks: CSSProperties | undefined =
    snapping && hasRange(spec)
      ? { backgroundSize: `${(spec.snap / (spec.max - spec.min)) * 100}% 100%` }
      : undefined;

  return (
    <div
      className={radius}
      {...dataAttrs(p)}
      data-dragging={dragging || undefined}
      aria-disabled={p.disabled}
    >
      {!p.disabled && (
        <>
          <button
            type="button"
            className="vn-num-step"
            data-side="dec"
            tabIndex={-1}
            aria-label={`${name}: decrease`}
            title={`${name}: decrease`}
            onClick={() => p.onChange(stepValue(spec, p.value, -1))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M16 4L6 12l10 8z" />
            </svg>
          </button>
          <button
            type="button"
            className="vn-num-step"
            data-side="inc"
            tabIndex={-1}
            aria-label={`${name}: increase`}
            title={`${name}: increase`}
            onClick={() => p.onChange(stepValue(spec, p.value, 1))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 4l10 8-10 8z" />
            </svg>
          </button>
        </>
      )}
      <div
        role={typed ? 'spinbutton' : 'slider'}
        tabIndex={p.disabled ? -1 : 0}
        className="vn-num-box vn-field"
        {...fieldStateAttrs(p)}
        aria-label={name}
        aria-valuenow={p.value}
        aria-valuemin={spec.min}
        aria-valuemax={spec.max}
        aria-valuetext={p.valueText?.(p.value)}
        title={
          p.disabled
            ? `${name} (read-only)`
            : typed
              ? `${name}: drag, or click to type (dragging: Ctrl largest step, ${KEYS.alt} smallest, Shift hold speed, Q snap; ${KEYS.command}+= expression)`
              : `${name}: drag, or click to set (dragging: Ctrl largest step, ${KEYS.alt} smallest, Shift hold speed, Q snap)`
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(e) => finishDrag(e)}
        onLostPointerCapture={(e) => finishDrag(e)}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => {
          if (e.code === 'KeyQ' || e.key === 'q' || e.key === 'Q') quickSnap.current = false;
        }}
        onBlur={() => {
          quickSnap.current = false;
        }}
      >
        {bar && (
          <>
            <span className="vn-num-bar" style={{ left: `${bar.left}%`, width: `${bar.width}%` }} />
            {bar.showZero && <span className="vn-num-zero" style={{ left: `${bar.zeroPct}%` }} />}
            {snapTicks && <span className="vn-num-snap-ticks" style={snapTicks} />}
            <span className="vn-num-line" style={{ left: `${bar.valuePct}%` }} />
          </>
        )}
        <span className="vn-num-text">
          {p.axis && <span className="vn-num-axis">{p.axis}</span>}
          {shown}
          {spec.unit && <span className="vn-num-unit">{spec.unit}</span>}
        </span>
        {drag && (
          <>
            <span
              className="vn-num-ticks"
              data-x1={drag.exp === 0 || undefined}
              style={
                {
                  '--vn-num-gap': `${tickGap(drag.exp)}px`,
                  backgroundPosition: `${drag.offset}px 0`,
                } as CSSProperties
              }
            />
            <span
              className="vn-num-speed"
              data-x1={drag.exp === 0 || undefined}
              data-key={drag.keyExp > 0 ? 'up' : drag.keyExp < 0 ? 'down' : undefined}
              data-fixed={(drag.keyExp !== 0 && !drag.frozen) || undefined}
              data-locked={drag.frozen || undefined}
            >
              <i style={{ top: `${gaugePos(drag.exp) * 100}%` }} />
            </span>
            {drag.snap && (
              <span className="vn-num-snap-glyph">
                <SnapIcon />
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The magnet button: snap On / Off for the fields of a panel (icon only; the name is the tip). */
export function SnapIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <path d="M6 3v8a6 6 0 0 0 12 0V3M6 8h4M14 8h4" />
    </svg>
  );
}
