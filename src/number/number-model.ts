/**
 * The pure part of NumberField (NumberField.tsx): a bar from 0 for a ranged value, a drag speed
 * that changes continuously with the pointer's height above (faster) or below (slower) the press,
 * jump-to-pointer when the press is away from the value
 * line, typed expressions in `x`, a linear or logarithmic position along the field.
 */

/** A field's value range and steps. A bar is drawn when both `min` and `max` are given. */
export type NumberSpec = {
  min?: number;
  max?: number;
  /** Value change per dragged pixel (no bar) and the base of the ◂ ▸ step. */
  step: number;
  /** Snap interval (snap button / Q). */
  snap: number;
  /** Decimals shown (at most; trailing zeros are dropped unless `fixedPrecision`). */
  precision: number;
  /** Always show `precision` decimals (1.00, not 1). */
  fixedPrecision?: boolean;
  /** Shown after the value in a dim grey ("°", "EV"). */
  unit?: string;
  /** How a ranged value maps to the position along the field (value line, press, seek click and
   * drag rate). `'log'` needs 0 < min < max, otherwise the field is linear. Typed values, ↑ ↓, the
   * ◂ ▸ steps, clamping, snapping and precision stay in real units. Default `'linear'`. */
  scale?: 'linear' | 'log';
};

export type PressMode = 'relative' | 'absolute';
export type BarGeometry = {
  valuePct: number;
  zeroPct: number;
  left: number;
  width: number;
  /** 0 lies inside the range (not at an end): a thin zero line is drawn. */
  showZero: boolean;
};

/** A press within this distance (px) of the value line moves from the current value. */
export const LINE_GRAB_PX = 8;

export const hasRange = (s: NumberSpec): s is NumberSpec & { min: number; max: number } =>
  s.min !== undefined && s.max !== undefined && s.max > s.min;

export function clampValue(s: NumberSpec, v: number): number {
  let r = v;
  if (s.min !== undefined) r = Math.max(s.min, r);
  if (s.max !== undefined) r = Math.min(s.max, r);
  return r;
}

/** The spec maps its range logarithmically: `scale: 'log'` with 0 < min < max. */
export const isLogScale = (s: NumberSpec): boolean => s.scale === 'log' && hasRange(s) && s.min > 0;

/** Where `v` lies along a ranged field, 0 at min and 1 at max (not clamped; a log field puts every
 * value at or below 0 at -Infinity). */
export function rangeFraction(s: NumberSpec & { min: number; max: number }, v: number): number {
  if (isLogScale(s)) return v > 0 ? Math.log(v / s.min) / Math.log(s.max / s.min) : -Infinity;
  return (v - s.min) / (s.max - s.min);
}

/** The value at fraction `f` (0 = min, 1 = max) along a ranged field; the inverse of
 * rangeFraction, not clamped. */
export function valueAtFraction(s: NumberSpec & { min: number; max: number }, f: number): number {
  if (isLogScale(s)) return s.min * (s.max / s.min) ** f;
  return s.min + f * (s.max - s.min);
}

const pctOf = (s: NumberSpec & { min: number; max: number }, v: number) =>
  rangeFraction(s, v) * 100;

/** Where the bar and the lines go, in % of the field width; null when the field has no range. */
export function barGeometry(s: NumberSpec, v: number): BarGeometry | null {
  if (!hasRange(s)) return null;
  const valuePct = Math.min(100, Math.max(0, pctOf(s, v)));
  const zeroPct = Math.min(100, Math.max(0, pctOf(s, 0)));
  return {
    valuePct,
    zeroPct,
    left: Math.min(valuePct, zeroPct),
    width: Math.abs(valuePct - zeroPct),
    showZero: zeroPct > 0 && zeroPct < 100,
  };
}

/** Value change per horizontal pixel at `factor`: a ranged field crosses its range over its width
 * at x1, a free one moves by its step per pixel. (A log field's rate is in position, see
 * numberDragValue.) */
export function dragRate(s: NumberSpec, widthPx: number, factor: number): number {
  const base = hasRange(s) ? (s.max - s.min) / Math.max(1, widthPx) : s.step;
  return base * factor;
}

/** The running (unsnapped, unrounded) drag value after `dxPx` of horizontal travel at speed
 * `factor`, clamped. A log field moves along its position: one field width at x1 crosses the whole
 * range, whatever the value. */
export function numberDragValue(
  s: NumberSpec,
  v: number,
  dxPx: number,
  widthPx: number,
  factor: number,
): number {
  if (!hasRange(s) || !isLogScale(s)) return clampValue(s, v + dxPx * dragRate(s, widthPx, factor));
  const f = Math.max(0, rangeFraction(s, clampValue(s, v)));
  const next = Math.min(1, Math.max(0, f + (dxPx * factor) / Math.max(1, widthPx)));
  return clampValue(s, valueAtFraction(s, next));
}

/** A press near the value line drags from the value; elsewhere on a bar it jumps to the pointer. */
export function pressMode(
  s: NumberSpec,
  v: number,
  clientX: number,
  rect: { left: number; width: number },
): PressMode {
  if (!hasRange(s)) return 'relative';
  const lineX = rect.left + (pctOf(s, clampValue(s, v)) / 100) * rect.width;
  return Math.abs(clientX - lineX) > LINE_GRAB_PX ? 'absolute' : 'relative';
}

/** The value under the pointer on a ranged field. */
export function valueAtX(s: NumberSpec, clientX: number, rect: { left: number; width: number }) {
  if (!hasRange(s)) return null;
  const f = (clientX - rect.left) / Math.max(1, rect.width);
  return clampValue(s, valueAtFraction(s, Math.min(1, Math.max(0, f))));
}

export const snapTo = (v: number, snap: number): number =>
  snap > 0 ? Math.round(v / snap) * snap : v;

/** Round away float noise (0.1 + 0.2) without losing the shown precision. */
export const tidy = (v: number): number => Math.round(v * 1e6) / 1e6;

/** One ◂ ▸ / ↑↓ step: 1 % of a range, else the step (at least 0.1 for fine steps). */
export function stepSize(s: NumberSpec): number {
  return hasRange(s) ? (s.max - s.min) / 100 : s.step >= 1 ? s.step : 0.1;
}

export function stepValue(s: NumberSpec, v: number, n: number): number {
  return clampValue(s, tidy(v + n * stepSize(s)));
}

/** A focused ↑ ↓: `step` = ±1 step, `snap` (Shift) = ± the snap interval,
 * `fine` (Alt / Option) = ±0.1 step. */
export function keyStepValue(
  s: NumberSpec,
  v: number,
  dir: 1 | -1,
  size: 'step' | 'snap' | 'fine',
): number {
  if (size === 'snap') return clampValue(s, tidy(v + dir * s.snap));
  return stepValue(s, v, dir * (size === 'fine' ? 0.1 : 1));
}

/** One PageUp / PageDown: ten ◂ ▸ steps (a tenth of a range). */
export const pageStepSize = (s: NumberSpec): number => stepSize(s) * 10;

/** A focused Home / End (to `min` / `max`, when the spec has that end) or PageUp / PageDown
 * (± pageStepSize); null for any other key or a missing end. */
export function navKeyValue(s: NumberSpec, v: number, key: string): number | null {
  if (key === 'Home') return s.min ?? null;
  if (key === 'End') return s.max ?? null;
  if (key === 'PageUp' || key === 'PageDown')
    return clampValue(s, tidy(v + (key === 'PageUp' ? 1 : -1) * pageStepSize(s)));
  return null;
}

// --- typed expressions: + - * / % ^ ( ) , numbers, x, pi, e and a few Math functions ---

const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  abs: Math.abs,
  sqrt: Math.sqrt,
  min: Math.min,
  max: Math.max,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  pow: Math.pow,
  log: Math.log,
  exp: Math.exp,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

type Token = { kind: 'num'; v: number } | { kind: 'id'; v: string } | { kind: 'op'; v: string };

function tokenize(text: string): Token[] | null {
  const out: Token[] = [];
  const re =
    /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([a-z_]\w*)|(\*\*|[-+*/%^(),]))/iy;
  let i = 0;
  const t = text.trim();
  while (i < t.length) {
    re.lastIndex = i;
    const m = re.exec(t);
    if (!m) return null;
    i = re.lastIndex;
    if (m[1] !== undefined) out.push({ kind: 'num', v: Number(m[1]) });
    else if (m[2] !== undefined) out.push({ kind: 'id', v: m[2].toLowerCase() });
    else if (m[3] !== undefined) out.push({ kind: 'op', v: m[3] === '**' ? '^' : m[3] });
  }
  return out;
}

type Parser = { toks: Token[]; i: number; x: number };

const peekOp = (p: Parser, ...ops: string[]) => {
  const t = p.toks[p.i];
  return t?.kind === 'op' && ops.includes(t.v) ? t.v : null;
};

function parseExpr(p: Parser): number {
  let v = parseTerm(p);
  for (let op = peekOp(p, '+', '-'); op; op = peekOp(p, '+', '-')) {
    p.i++;
    const r = parseTerm(p);
    v = op === '+' ? v + r : v - r;
  }
  return v;
}

function parseTerm(p: Parser): number {
  let v = parseUnary(p);
  for (let op = peekOp(p, '*', '/', '%'); op; op = peekOp(p, '*', '/', '%')) {
    p.i++;
    const r = parseUnary(p);
    v = op === '*' ? v * r : op === '/' ? v / r : v % r;
  }
  return v;
}

function parseUnary(p: Parser): number {
  const op = peekOp(p, '+', '-');
  if (op) {
    p.i++;
    const v = parseUnary(p);
    return op === '-' ? -v : v;
  }
  const base = parsePrimary(p);
  if (peekOp(p, '^')) {
    p.i++;
    return base ** parseUnary(p);
  }
  return base;
}

function expectOp(p: Parser, op: string) {
  if (!peekOp(p, op)) throw new Error(`expected ${op}`);
  p.i++;
}

function parsePrimary(p: Parser): number {
  const t = p.toks[p.i++];
  if (!t) throw new Error('unexpected end');
  if (t.kind === 'num') return t.v;
  if (t.kind === 'op') {
    if (t.v !== '(') throw new Error(`unexpected ${t.v}`);
    const v = parseExpr(p);
    expectOp(p, ')');
    return v;
  }
  if (t.v === 'x') return p.x;
  const c = CONSTS[t.v];
  if (c !== undefined) return c;
  const f = FUNCS[t.v];
  if (!f) throw new Error(`unknown ${t.v}`);
  expectOp(p, '(');
  const args = [parseExpr(p)];
  while (peekOp(p, ',')) {
    p.i++;
    args.push(parseExpr(p));
  }
  expectOp(p, ')');
  return f(...args);
}

/** The typed text as a finite number (`x` = the current value), or null when it cannot be read. */
export function evalExpression(text: string, x: number): number | null {
  const toks = tokenize(text);
  if (!toks || toks.length === 0) return null;
  const p: Parser = { toks, i: 0, x };
  try {
    const v = parseExpr(p);
    return p.i === toks.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
