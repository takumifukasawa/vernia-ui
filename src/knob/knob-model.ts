/**
 * The pure part of the Knob (Knob.tsx), a 0..1 value on a round knob.
 * - The arc runs from 7:30 to 4:30 (270°, angles in degrees clockwise from 12 o'clock).
 * - Dragging is vertical (up = more): KNOB_PX_PER_RANGE px cross the whole range at x1; Control the
 *   largest step (x100), Alt the smallest (x0.01), Q snaps to KNOB_SNAP. The perpendicular (sideways) offset from the press changes the
 *   speed continuously, the way the number field's vertical offset does (speedAt with the x axis
 *   turned into its y: right = faster, left = finer), so Shift can hold the current factor.
 * - The fader (modes `fader` and `absolute`) is a fixed overlay beside the knob whose track is KNOB_PX_PER_RANGE tall, so
 *   at x1 its value line stays under the pointer.
 */
import type { Rect, Size } from '../geometry';
export type { Rect, Size } from '../geometry';

import { clampToView, gaugePos, placeBeside, SPEED_MAX_EXP } from '../core';

export const KNOB_MIN_DEG = -135;
export const KNOB_MAX_DEG = 135;
export const KNOB_SWEEP_DEG = KNOB_MAX_DEG - KNOB_MIN_DEG;
/** Pixels of vertical travel for the whole 0..1 range at x1 (also the fader's track height). */
export const KNOB_PX_PER_RANGE = 150;
/** Q snaps to this step; the fader shows these ticks while Q is held. */
export const KNOB_SNAP = 0.1;
/** ↑ ↓ / wheel: one step, Shift = the snap step, Alt / Option = a fine step. */
export const KNOB_STEP = 0.01;
export const KNOB_FINE_STEP = 0.001;
/** Double-click reset animation (ms). */
export const KNOB_RESET_MS = 160;

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const tidy = (v: number): number => Math.round(v * 1e6) / 1e6 + 0; // + 0: no -0

/** The pointer's angle for a value (degrees clockwise from 12 o'clock). */
export const valueToAngle = (v: number): number => KNOB_MIN_DEG + clamp01(v) * KNOB_SWEEP_DEG;

/** The value for an angle (clamped to the arc). */
export const angleToValue = (deg: number): number => clamp01((deg - KNOB_MIN_DEG) / KNOB_SWEEP_DEG);

/** A point on a circle of radius r at `deg` (clockwise from 12 o'clock), centre 0 0, y down. */
export function polar(deg: number, r: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180;
  return { x: tidy(Math.sin(a) * r), y: tidy(-Math.cos(a) * r) };
}

/** An SVG arc path from a0 to a1 (degrees, clockwise), or '' when it is empty. */
export function arcPath(r: number, a0: number, a1: number): string {
  if (a1 - a0 <= 0.01) return '';
  const s = polar(a0, r);
  const e = polar(a1, r);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${s.x} ${s.y}A${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

/**
 * The value after a vertical move of `dy` px (down positive, so up = more) at speed 10^exp,
 * clamped to 0..1. The caller keeps the unsnapped value and snaps only what it emits.
 */
export const dragValue = (v: number, dy: number, exp: number): number =>
  clamp01(tidy(v - (dy * 10 ** exp) / KNOB_PX_PER_RANGE));

export const snapKnob = (v: number, snap: boolean): number =>
  snap ? tidy(Math.round(v / KNOB_SNAP) * KNOB_SNAP) : v;

/** the radius (in the knob's 100-unit view box) of the speed ticks inside the body (`ruler`) */
export const KNOB_RING_R = 27;

/**
 * The speed ticks of `ruler` (the knob's version of the number field's drag ticks): angles (deg,
 * clockwise from 12 o'clock) of evenly spaced ticks on the ring, about `gapPx` apart on screen
 * (`tickGap`: denser = faster), turned by the drag travel so they move with the pointer (up =
 * clockwise). At least 3 ticks; the count is whole, so the spacing closes around the ring.
 */
export function ringTicks(travelPx: number, gapPx: number, diameterPx: number): number[] {
  const rPx = (KNOB_RING_R / 100) * diameterPx;
  const n = Math.max(3, Math.round((2 * Math.PI * rPx) / gapPx));
  const step = 360 / n;
  const turn = ((travelPx / rPx) * 180) / Math.PI;
  const start = ((turn % step) + step) % step;
  return Array.from({ length: n }, (_, i) => tidy(start + i * step));
}

/** the snap ticks across the arc (Q): one per KNOB_SNAP, 0 to 1 */
export const snapTickAngles = (): number[] =>
  Array.from({ length: Math.round(1 / KNOB_SNAP) + 1 }, (_, i) => valueToAngle(i * KNOB_SNAP));

/** The value at a viewport y on the fader track (top = 1, bottom = 0), clamped. */
export const valueAtTrackY = (y: number, trackTop: number, trackH: number): number =>
  clamp01(tidy(1 - (y - trackTop) / Math.max(1, trackH)));

/** The viewport y of a value's line on the track. */
export const trackYOf = (v: number, trackTop: number, trackH: number): number =>
  trackTop + (1 - clamp01(v)) * trackH;

/** A focused ↑ ↓ step: `step` 0.01, `snap` (Shift) 0.1, `fine` (Alt / Option) 0.001. */
export function knobKeyStep(v: number, dir: 1 | -1, size: 'step' | 'snap' | 'fine'): number {
  const d = size === 'snap' ? KNOB_SNAP : size === 'fine' ? KNOB_FINE_STEP : KNOB_STEP;
  return clamp01(tidy(v + dir * d));
}

/** A wheel notch while hovered: up (negative delta) = +0.01, Shift = ±0.1; 0 delta = no change.
 * Shift + wheel on macOS arrives as deltaX, so either axis counts. */
export function knobWheel(v: number, deltaY: number, deltaX: number, shift: boolean): number {
  const d = deltaY !== 0 ? deltaY : deltaX;
  if (d === 0) return v;
  return clamp01(tidy(v + -Math.sign(d) * (shift ? KNOB_SNAP : KNOB_STEP)));
}

/** Ease-out (cubic) at t in 0..1, for the double-click reset. */
export const easeOut = (t: number): number => 1 - (1 - clamp01(t)) ** 3;

/** The value `t` (0..1) into an animation from `from` to `to`. */
export const animateValue = (from: number, to: number, t: number): number =>
  tidy(from + (to - from) * easeOut(t));

export const formatKnob = (v: number): string => clamp01(v).toFixed(2);

// ---------- the fader overlay ----------

/** The fader's size and where its track sits inside it (px). */
export type FaderBox = Size & { trackTop: number; trackH: number };
export const FADER_GAP_PX = 3;
export const FADER_MARGIN_PX = 8;

export type FaderPlacement = {
  left: number;
  top: number;
  /** the fader is right of the knob, or flipped to its left (no room on the right) */
  side: 'right' | 'left';
  /** the top was clamped into the viewport, so the value line is not at `lineY` */
  clamped: boolean;
};

/**
 * Where the fader goes (viewport px): beside the knob (right, or left when the right does not fit),
 * with the value's line at `lineY` (the press for A, the knob's centre for C); the top is clamped
 * inside the viewport margin, which moves the line off `lineY` near an edge (the value never jumps).
 */
export function placeFader(
  knob: Rect,
  value: number,
  lineY: number,
  box: FaderBox,
  view: Size,
): FaderPlacement {
  const m = FADER_MARGIN_PX;
  const { left, side } = placeBeside(knob, box.width, view.width, FADER_GAP_PX, m);
  const want = lineY - box.trackTop - (1 - clamp01(value)) * box.trackH;
  const top = clampToView(want, box.height, view.height, m);
  return { left, top, side, clamped: Math.abs(top - want) > 0.5 };
}

// ---------- D: the knob enlarged in place ----------

/** D's enlarged knob and F's large arc scale up / down over this long (ms); 0 under
 * prefers-reduced-motion. */
export const KNOB_ZOOM_MS = 60;
/** The overlay (A's fader, D's enlarged knob) opens after a move of this many px ... */
export const KNOB_PRESS_PX = 3;
/** ... or after the press has been held this long (ms), so a double-click never flashes it. */
export const KNOB_PRESS_HOLD_MS = 150;

/** Whether a press has become a drag worth showing an overlay for. */
export const pressOpens = (movedPx: number, heldMs: number): boolean =>
  movedPx >= KNOB_PRESS_PX || heldMs >= KNOB_PRESS_HOLD_MS;

/** The enlarged knob's diameter (px) for a knob of diameter `d`: a little larger, ~2x a row knob
 * (40), 1.5x the 32 px one (48); the size it opens at on hover and keeps while dragging. */
export const zoomDiameter = (d: number): number => (d >= 30 ? 48 : 40);

export const ZOOM_MARGIN_PX = 4;
/** The number by the enlarged knob: its gap from the circle, its width (4 tabular digits at 10 px,
 * with its padding) and its height. */
export const ZOOM_NUM_GAP_PX = 4;
export const ZOOM_NUM_W = 30;
export const ZOOM_NUM_H = 14;

/** D's speed gauge lies in the arc's bottom gap (135°..225°), inside these angles: fastest at
 * GAP_GAUGE_FAST (right), x1 at 180° (bottom), finest at GAP_GAUGE_SLOW (left). */
export const GAP_GAUGE_FAST = 150;
export const GAP_GAUGE_SLOW = 210;

/** The angle of the speed marker in the bottom gap for log10 speed `exp` (gaugePos's scale:
 * x100 .. x0.01). */
export const gapGaugeAngle = (exp: number): number =>
  GAP_GAUGE_FAST + (GAP_GAUGE_SLOW - GAP_GAUGE_FAST) * gaugePos(exp);

// ---------- F: the knob's arc drawn large around it while dragging ----------

/** F's large arc's diameter (px) for a knob of diameter `d`: a step up, 4x a row knob (72), 3x
 * the 32 px one (96). It is placed like D's enlarged knob (placeZoom with this size). */
export const ringDiameter = (d: number): number => (d >= 30 ? 96 : 72);

/** B's speed dial: radial ticks inside the circle, like a clock's, fixed (they do not turn).
 * x1 has a clock's 12; the count runs linearly to DIAL_MAX at the sideways drag's fastest (x100) and
 * to DIAL_MIN at its finest (x0.01; Control / Alt beyond stay there), so the fastest ticks stay apart and read as lines. */
export const DIAL_X1 = 12;
export const DIAL_MIN = 5;
export const DIAL_MAX = 18;

/** Whether angle `t` (degrees clockwise from 12 o'clock) lies in the arc's bottom gap (the 90°
 * around 6 o'clock outside the 270° arc), where F's dial would cross the number under the knob. */
export const inArcGap = (t: number): boolean => Math.abs((((t % 360) + 360) % 360) - 180) < 45;

/** The dial's tick angles (degrees clockwise from 12 o'clock) for log10 speed `exp`: evenly
 * around the circle from 12 o'clock; more ticks = a larger step. */
export function dialTicks(exp: number): number[] {
  const t = Math.max(-1, Math.min(1, exp / SPEED_MAX_EXP));
  const count = Math.round(DIAL_X1 + (t >= 0 ? DIAL_MAX - DIAL_X1 : DIAL_X1 - DIAL_MIN) * t);
  return Array.from({ length: count }, (_, i) => (i * 360) / count);
}

/** Sideways travel (px) from the press that does not change the speed (the fader is beside the
 * knob, so reaching it must not change the drag); beyond it the speed rule's own dead zone and
 * decades apply. */
export const SIDEWAYS_FREE_PX = 30;

/** The sideways offset from the press turned into the speed rule's vertical offset (speedAt: up =
 * negative = faster): right of the press = a larger step, left = a smaller one, nothing within
 * SIDEWAYS_FREE_PX either way. */
export const sidewaysY = (dx: number): number => {
  const beyond = Math.max(0, Math.abs(dx) - SIDEWAYS_FREE_PX);
  return beyond === 0 ? 0 : -Math.sign(dx) * beyond;
};

/** Where the knob's number is: always under the knob (`below`, the default), or beside it on
 * hover / focus / drag (`beside`, fits a control-height row). */
export type KnobReadout = 'below' | 'beside';

export type ZoomPlacement = {
  left: number;
  top: number;
  size: number;
  /** the knob's diameter / the enlarged one's: the scale the animation starts from / ends at */
  scale: number;
  /** the knob's centre inside the overlay (px), the animation's transform-origin */
  originX: number;
  originY: number;
  /** where the number goes: `below` / `above` (readout `below`; above when the bottom does not
   * fit), `right` / `left` (readout `beside`; left when the right does not fit) */
  numSide: 'below' | 'above' | 'right' | 'left';
};

/** Centred on the knob, shifted (not flipped) to stay inside the viewport margin; the number
 * below it (readout `below`) or on its right (`beside`), flipped when that side does not fit. */
export function placeZoom(
  knob: Rect,
  view: Size,
  readout: KnobReadout = 'below',
  size: number = zoomDiameter(knob.width),
): ZoomPlacement {
  const cx = knob.left + knob.width / 2;
  const cy = knob.top + knob.height / 2;
  const m = ZOOM_MARGIN_PX;
  const left = clampToView(cx - size / 2, size, view.width, m);
  const top = clampToView(cy - size / 2, size, view.height, m);
  const numSide =
    readout === 'below'
      ? top + size + ZOOM_NUM_GAP_PX + ZOOM_NUM_H > view.height - m
        ? 'above'
        : 'below'
      : placeBeside(
          { left, top, width: size, height: size },
          ZOOM_NUM_W,
          view.width,
          ZOOM_NUM_GAP_PX,
          m,
        ).side;
  return {
    left,
    top,
    size,
    scale: knob.width / size,
    originX: cx - left,
    originY: cy - top,
    numSide,
  };
}
