/**
 * The On / Off inputs (styles: toggle.css, `.vn-toggle-*`). Non-verbal cues only (knob position, fill, a short
 * highlight of the rows a stroke sweeps); the names go to aria-label / title.
 * - `Switch` (track + knob) and `Checkbox`: a press and release toggles; a sideways drag sets the
 *   value by direction (right = on, left = off), back and forth until the release; the switch's
 *   knob follows the pointer and snaps to its end on release.
 * - `ToggleButton` (a flat square, accent fill when on, an icon inside): a press and release
 *   toggles.
 * - All three: T Y 1 P = on, F N 0 M = off when focused (drag-modifiers.ts checkboxKey); Space / Enter
 *   toggle. In a column (`ToggleStrokeColumn`) a vertical drag from one toggle across the rows above or
 *   below sets them all to the state the first one took (a stroke); moving back un-sets the rows
 *   left behind.
 */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  type ReactNode,
} from 'react';
import {
  fieldStateAttrs,
  type FieldStateProps,
  checkboxKey,
  useDragLifecycle,
  type DragLifecycleProps,
} from '../core';
import { elementAttrs, type ElementAttrs } from '../element-attrs';
import { SCRUB_THRESHOLD_PX } from '../format';
import {
  easeToward,
  gestureAxis,
  KNOB_EASE_TAU,
  knobBox,
  knobPos,
  smoothVelocity,
  swipeState,
  VELOCITY_TAU,
} from './toggle-model';

export type ToggleLook = 'switch' | 'checkbox' | 'button';

/** A toggle's part in a stroke column: the column sets the rows by the pointer's y. */
export type StrokeRow = {
  begin: (state: boolean) => void;
  move: (clientY: number) => void;
  end: () => void;
};

/** `onDragStart` / `onDragEnd` (DragLifecycleProps) bracket a sideways swipe (Switch, Checkbox)
 * and a stroke: the row where the stroke's press started reports it, once for the whole sweep. A
 * click, Space / Enter and the letter keys call only onChange. `id` and `data-*` go to the button
 * (0.3.2). */
export type ToggleProps = FieldStateProps &
  DragLifecycleProps &
  ElementAttrs & {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
    /** compact, inside a row */
    inRow?: boolean;
    /** this toggle's part in a stroke column (see applyStroke / rowAtY in toggle-model.ts) */
    stroke?: StrokeRow;
    /** Visible text after the toggle (0.3.2; Switch and Checkbox). Clicking it toggles like a
     * click on the toggle. The accessible name stays `label`. */
    children?: ReactNode;
    /** The hover description (the native tooltip) in place of the built-in English one, whatever
     * the toggle's state; '' shows none. */
    tip?: string;
  };

type Press = {
  id: number;
  x0: number;
  y0: number;
  start: boolean;
  top: number;
  bottom: number;
  travel: number;
  axis: 'x' | 'y' | null;
  stroking: boolean;
};

const KEY_TIP = 'T Y 1 P on, F N 0 M off';

/** `mixed`: a Checkbox that is neither on nor off; every gesture leaves it with the state it sets */
function useToggleGesture(p: ToggleProps, swipe: boolean, mixed = false) {
  /** the value a gesture compares with: none while mixed, so any state it sets is a change */
  const shown: boolean | null = mixed ? null : p.value;
  const press = useRef<Press | null>(null);
  /** the knob's place while a swipe moves it (0..1), else null (it sits at the value's end) */
  const [knob, setKnob] = useState<number | null>(null);

  const drop = () => {
    const pr = press.current;
    press.current = null;
    setKnob(null);
    if (pr?.stroking) p.stroke?.end();
    return pr;
  };
  const life = useDragLifecycle(p, drop);
  const finish = (e: PointerEvent<HTMLElement>, how: 'commit' | 'lost' = 'lost') => {
    const pr = press.current;
    if (!pr || pr.id !== e.pointerId) return null;
    drop();
    life.end(how);
    return pr;
  };
  const beginStroke = (pr: Press, state: boolean) => {
    if (pr.stroking || !p.stroke) return;
    pr.stroking = true;
    setKnob(null);
    life.start();
    p.stroke.begin(state);
  };

  return {
    knob,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (p.disabled || e.button !== 0) return;
        const el = e.currentTarget;
        el.focus();
        el.setPointerCapture?.(e.pointerId);
        const r = el.getBoundingClientRect();
        press.current = {
          id: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          // mixed counts as off: a click turns it on
          start: mixed ? false : p.value,
          top: r.top,
          bottom: r.bottom,
          // the client box: the transparent border that pads the hit area is not travel
          travel: el.clientWidth - el.clientHeight,
          axis: null,
          stroking: false,
        };
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const pr = press.current;
        if (!pr || pr.id !== e.pointerId) return;
        const dx = e.clientX - pr.x0;
        pr.axis ??= gestureAxis(dx, e.clientY - pr.y0, SCRUB_THRESHOLD_PX);
        if (pr.axis === 'y') {
          // a stroke: the first row takes the other state, the rows swept take the same
          beginStroke(pr, !pr.start);
        } else if (pr.axis === 'x' && swipe && !pr.stroking) {
          life.start();
          const s = swipeState(dx, SCRUB_THRESHOLD_PX);
          const now = s ?? pr.start;
          // under the threshold a mixed box stays mixed (the release may still be a click)
          if (now !== shown && (s !== null || !mixed)) p.onChange(now);
          setKnob(knobPos(pr.start, dx, pr.travel));
          // the swipe left its row: it goes on as a stroke with the state it set
          if (e.clientY < pr.top || e.clientY > pr.bottom) beginStroke(pr, now);
        }
        if (pr.stroking) p.stroke?.move(e.clientY);
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        const pr = finish(e, 'commit');
        if (!pr || pr.stroking) return;
        if (pr.axis === 'x' && swipe) return; // the swipe already set the value
        p.onChange(!pr.start);
      },
      onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e),
      onLostPointerCapture: (e: PointerEvent<HTMLElement>) => finish(e),
      onClick(e: MouseEvent<HTMLElement>) {
        // pointer presses are handled above; a click from Space / Enter has detail 0
        if (e.detail === 0 && !p.disabled) p.onChange(mixed || !p.value);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (p.disabled || e.metaKey || e.ctrlKey || e.altKey) return;
        const k = checkboxKey(e);
        if (k === null) return;
        e.preventDefault();
        if (k !== shown) p.onChange(k);
      },
    },
  };
}

type KnobMotion = {
  pos: number | null; // the round knob's offset from the off end (px)
  vel: number; // smoothed, px/s
  last: number;
  raf: number;
};

/**
 * Moves the switch knob by requestAnimationFrame so it can stretch with its speed. While a
 * swipe drags it (`dragFrac` 0..1) it follows the pointer; otherwise it eases to the value's end
 * (click, release, keys). Styles are written to the knob element; once it settles they are cleared
 * and the CSS position takes over. Reduced motion or disabled: no motion, the CSS position only.
 */
function useKnobMotion(
  track: RefObject<HTMLElement | null>,
  value: boolean,
  dragFrac: number | null,
  disabled: boolean | undefined,
) {
  const m = useRef<KnobMotion>({ pos: null, vel: 0, last: 0, raf: 0 });
  const goal = useRef({ frac: value ? 1 : 0, follow: false });

  useEffect(() => {
    goal.current = { frac: dragFrac ?? (value ? 1 : 0), follow: dragFrac !== null };
    const st = m.current;
    const el = track.current;
    const knob = el?.querySelector<HTMLElement>('.vn-toggle-knob');
    if (!el || !knob) return;
    const travel = el.clientWidth - el.clientHeight;
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (st.pos === null) st.pos = goal.current.frac * travel; // first render: no animation
    if (disabled || reduced || travel <= 0) {
      st.pos = goal.current.frac * Math.max(0, travel);
      st.vel = 0;
      return;
    }
    if (st.raf) return; // the running loop reads `goal`
    const d = el.clientHeight - 4;
    const inner = el.clientWidth - 4;
    const clear = () => {
      knob.style.left = '';
      knob.style.width = '';
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - st.last) / 1000));
      st.last = t;
      const g = goal.current;
      const target = g.frac * travel;
      const from = st.pos ?? target;
      const next = g.follow ? target : easeToward(from, target, dt, KNOB_EASE_TAU);
      st.vel = smoothVelocity(st.vel, dt > 0 ? (next - from) / dt : 0, dt, VELOCITY_TAU);
      st.pos = next;
      if (!g.follow && Math.abs(target - next) < 0.05 && Math.abs(st.vel) < 5) {
        st.pos = target;
        st.vel = 0;
        st.raf = 0;
        clear();
        return;
      }
      const box = knobBox(next, st.vel, d, inner);
      knob.style.left = `${2 + box.left}px`;
      knob.style.width = `${box.width}px`;
      st.raf = requestAnimationFrame(frame);
    };
    st.last = performance.now();
    st.raf = requestAnimationFrame(frame);
  }, [value, dragFrac, disabled, track]);

  useEffect(
    () => () => {
      cancelAnimationFrame(m.current.raf);
      m.current.raf = 0;
    },
    [],
  );
}

function ToggleBox({
  p,
  look,
  mixed = false,
  text,
  children,
}: {
  p: ToggleProps;
  look: ToggleLook;
  mixed?: boolean;
  /** visible text after the toggle; a click on it toggles */
  text?: ReactNode;
  children?: (knob: number | null) => ReactNode;
}) {
  const g = useToggleGesture(p, look !== 'button', mixed);
  const track = useRef<HTMLButtonElement>(null);
  useKnobMotion(track, p.value, g.knob, p.disabled);
  const role = look === 'switch' ? 'switch' : look === 'checkbox' ? 'checkbox' : undefined;
  const style =
    g.knob === null
      ? undefined
      : ({ '--vn-toggle-k': g.knob } as CSSProperties & Record<string, number>);
  return (
    <span className="vn-toggle-row" data-look={look}>
      <button
        {...elementAttrs(p)}
        ref={track}
        type="button"
        className={`vn-toggle vn-toggle-${look} vn-field`}
        {...fieldStateAttrs(p)}
        role={role}
        aria-checked={role ? (mixed ? 'mixed' : p.value) : undefined}
        aria-pressed={role ? undefined : p.value}
        aria-label={p.label}
        title={
          p.tip ??
          (p.disabled
            ? `${p.label} (read-only)`
            : look === 'button'
              ? `${p.label}: click (${KEY_TIP})`
              : `${p.label}: click, or drag right = on / left = off (${KEY_TIP})`)
        }
        disabled={p.disabled}
        data-on={(p.value && !mixed) || undefined}
        data-mixed={mixed || undefined}
        data-dragging={g.knob !== null || undefined}
        style={style}
        {...g.handlers}
      >
        {children?.(g.knob)}
      </button>
      {text != null && (
        <span
          className="vn-toggle-text"
          data-disabled={p.disabled || undefined}
          onClick={() => {
            if (!p.disabled) p.onChange(mixed || !p.value);
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}

/** A: a switch, track + round knob. */
export function Switch(p: ToggleProps) {
  return (
    <ToggleBox p={p} look="switch" text={p.children}>
      {() => <span className="vn-toggle-knob" aria-hidden="true" />}
    </ToggleBox>
  );
}

export type CheckboxProps = ToggleProps & {
  /** Neither on nor off (`aria-checked="mixed"`, a filled square with a dash), e.g. a group whose
   * rows differ. `value` is ignored while it is set; a click, Space / Enter turns it on, a swipe
   * or a letter key sets the state it names. */
  mixed?: boolean;
};

/** B: a checkbox, a filled square with a check when on and a dash when mixed. */
export function Checkbox({ mixed = false, ...p }: CheckboxProps) {
  return (
    <ToggleBox p={p} look="checkbox" mixed={mixed} text={p.children}>
      {() =>
        mixed ? (
          <svg className="vn-toggle-check" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 6h6" />
          </svg>
        ) : (
          <svg className="vn-toggle-check" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 6.2 5 8.6 9.6 3.6" />
          </svg>
        )
      }
    </ToggleBox>
  );
}

/** A flat filled button, a square of the control height; `icon` inside, a power glyph by default. */
export function ToggleButton(p: ToggleProps & { icon?: ReactNode }) {
  return (
    <ToggleBox p={p} look="button">
      {() =>
        p.icon ?? (
          <svg className="vn-toggle-icon" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 1.5v4M3.4 3.2a3.6 3.6 0 1 0 5.2 0" />
          </svg>
        )
      }
    </ToggleBox>
  );
}
