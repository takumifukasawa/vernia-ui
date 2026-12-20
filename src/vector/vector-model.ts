/** VectorField's pure parts: the axis names, each field's place in the row, and a new vector. */
import type { NumberSpec } from '../number/number-model';
import type { FieldPosition } from '../number/NumberField';

/** the default axis glyphs, in order */
export const VECTOR_AXES = ['X', 'Y', 'Z', 'W'] as const;

/** which corners of field `i` of `n` joined fields are round */
export const vectorPosition = (i: number, n: number): FieldPosition =>
  n === 1 ? 'single' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'mid';

/** the spec of component `i`: one spec for all, or one per component (the last one repeats) */
export function specAt(spec: NumberSpec | readonly NumberSpec[], i: number): NumberSpec {
  if (!Array.isArray(spec)) return spec as NumberSpec;
  const list = spec as readonly NumberSpec[];
  return list[Math.min(i, list.length - 1)]!;
}

/** a copy of `value` with component `i` set to `v` */
export function withComponent(value: readonly number[], i: number, v: number): number[] {
  const next = value.slice();
  next[i] = v;
  return next;
}

/** the axis glyph of component `i`: the owner's, else X Y Z W */
export const axisAt = (axes: readonly string[] | undefined, i: number): string =>
  axes?.[i] ?? VECTOR_AXES[i] ?? String(i + 1);

/**
 * The vector with component `i` set to `v` and the others scaled by the same factor, so the
 * ratios of `base` stay (a locked ratio). `base` is the vector when the change began (a drag's
 * start), so a drag through 0 does not lose the ratio. A component whose base is 0 has no ratio
 * to keep: then only it changes. `clamp` keeps each scaled component in its own range.
 */
export function scaleLocked(
  base: readonly number[],
  i: number,
  v: number,
  clamp: (j: number, x: number) => number = (_j, x) => x,
): number[] {
  const b = base[i]!;
  if (b === 0) return withComponent(base, i, v);
  const k = v / b;
  return base.map((x, j) => (j === i ? v : clamp(j, Math.round(x * k * 1e6) / 1e6)));
}
