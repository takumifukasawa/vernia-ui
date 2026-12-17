/**
 * The speed of a value drag. Sideways motion changes the value; the pointer's height above the
 * press makes it faster, below slower, continuously (one decade per SPEED_DECADE_PX past a small
 * dead zone, within x0.01..x100). Control / Alt set the largest / smallest step (x100 / x0.01, the
 * ends of that range) while held and Shift freezes it (`speedAt`). `tickGap` and `gaugePos` turn the speed into the drag feedback: the
 * spacing of the ticks that move under the pointer and the marker on the speed gauge.
 */

/** Vertical travel (px) around the press that keeps the speed at x1 (a sideways drag wobbles). */
export const SPEED_DEAD_PX = 6;
/** Vertical travel (px) beyond the dead zone per decade of speed (x10 / x0.1). */
export const SPEED_DECADE_PX = 40;
/** The speed stays within x0.01..x100; Control / Alt jump to its ends. */
export const SPEED_MAX_EXP = 2;

type SpeedMods = { shift?: boolean; alt?: boolean };

/**
 * log10 of the drag speed from the pointer's vertical offset since the press (up = negative dy =
 * faster): 0 within SPEED_DEAD_PX, then one decade per SPEED_DECADE_PX, clamped to ±SPEED_MAX_EXP;
 * `mods` adds / subtracts one decade (Shift / Alt; tests only).
 */
export function speedExp(dy: number, mods: SpeedMods): number {
  const beyond = Math.max(0, Math.abs(dy) - SPEED_DEAD_PX);
  const v = (-Math.sign(dy) * beyond) / SPEED_DECADE_PX;
  const e = Math.max(-SPEED_MAX_EXP, Math.min(SPEED_MAX_EXP, v));
  const total = e + (mods.shift ? 1 : 0) - (mods.alt ? 1 : 0);
  return total === 0 ? 0 : total; // no -0
}

/** The speed a scale key sets (`keyExp`: +1 Control, -1 Alt, 0 neither): the end of the range,
 * x100 / x0.01, the same as the pointer's farthest reach. */
export const keySpeedExp = (keyExp: number): number => Math.sign(keyExp) * SPEED_MAX_EXP;

/**
 * The drag speed with the Control / Alt part (`keyExp`: +1, -1 or 0). While a scale key is held the
 * speed is the range's end (largest / smallest step) and the pointer's vertical offset is ignored;
 * with no key it is the vertical rule (`speedExp`).
 */
export function dragExp(dy: number, keyExp: number): number {
  return keyExp !== 0 ? keySpeedExp(keyExp) : speedExp(dy, {});
}

/** The key was just released: the vertical origin moves to the pointer, so the speed starts at x1
 * again instead of jumping to what the pointer's distance from the press would give. */
export const rebasesVertical = (prevKeyExp: number, keyExp: number): boolean =>
  prevKeyExp !== 0 && keyExp === 0;

/** The vertical offset whose vertical rule gives `exp` (inverse of speedExp's vertical part). */
export const dyForSpeedExp = (exp: number): number =>
  exp === 0 ? 0 : -Math.sign(exp) * (SPEED_DEAD_PX + Math.abs(exp) * SPEED_DECADE_PX);

/**
 * The speed of a drag, with its vertical origin (`y0`), the key part last applied and, while the
 * freeze key (Shift) is held, the vertical speed frozen at the moment it went down.
 */
export type SpeedState = { y0: number; keyExp: number; frozen: number | null };
export const newSpeedState = (y0: number): SpeedState => ({ y0, keyExp: 0, frozen: null });

/**
 * One step of the speed rule at pointer height `y`. `keyExp` is the Control / Alt part (+1 / -1 / 0).
 * - `freeze` down (Shift, pressed after the drag started): the vertical speed freezes at its
 *   current value and `y` is ignored; Control / Alt still set the largest / smallest step while
 *   held, and their release goes back to the frozen speed. `freeze` up: `y0` moves so the vertical rule
 *   yields the frozen speed at `y`, so the speed continues without a jump.
 * - otherwise a scale key alone fixes the speed at the range's end (release re-bases to x1), and with no
 *   key the vertical rule applies.
 */
export function speedAt(
  st: SpeedState,
  y: number,
  keyExp: number,
  ctrl: boolean,
): { st: SpeedState; exp: number; frozen: boolean } {
  let { y0, frozen } = st;
  if (ctrl && frozen === null) frozen = speedExp(y - y0, {});
  else if (!ctrl && frozen !== null) {
    y0 = y - dyForSpeedExp(frozen);
    frozen = null;
  } else if (frozen === null && rebasesVertical(st.keyExp, keyExp)) y0 = y;
  const exp =
    keyExp !== 0 ? keySpeedExp(keyExp) : frozen !== null ? frozen : dragExp(y - y0, keyExp);
  return { st: { y0, keyExp, frozen }, exp: exp === 0 ? 0 : exp, frozen: frozen !== null };
}

export const speedFactor = (dy: number, mods: SpeedMods): number => 10 ** speedExp(dy, mods);

/** The drag feedback's tick spacing (px): 8 at x1, half per decade faster, double per decade
 * slower, kept within 3..32 px so the strip stays readable. */
export const tickGap = (exp: number): number => Math.max(3, Math.min(32, 8 * 2 ** -exp));

/** The gauge's range: the speed's, x0.01..x100 (Control / Alt put the marker at an end). */
export const GAUGE_MAX_EXP = SPEED_MAX_EXP;

/** Where the speed gauge's marker sits on its track: 0 = top (x100), 0.5 = x1, 1 = bottom
 * (x0.01). */
export const gaugePos = (exp: number): number =>
  (GAUGE_MAX_EXP - Math.max(-GAUGE_MAX_EXP, Math.min(GAUGE_MAX_EXP, exp))) / (2 * GAUGE_MAX_EXP);
