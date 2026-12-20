/**
 * The pure part of the colour inputs (ColorPopover, ColorDragField, ColorStrips,
 * ColorStripsPopover, ColorWheel, ColorDisc, ColorTriangle). The shared value is HSV + alpha, so the hue survives a grey or black (a hex
 * does not carry it). Drags use the same continuous speed rule as NumberField (`speedExp`
 * in drag-speed.ts): `exp` here is that log10 of the speed.
 */
import type { Rect, Point, Size } from '../geometry';
import { focusStepSize, type KeyLike } from '../drag-modifiers';
export type { Rect, Size, Point } from '../geometry';

/** Hue in degrees 0..360, the rest 0..1. */
export type Hsva = { h: number; s: number; v: number; a: number };

/** The same four channels (a drag cancelled where it started changes nothing). */
export const sameHsva = (x: Hsva, y: Hsva) =>
  x.h === y.h && x.s === y.s && x.v === y.v && x.a === y.a;
/** Each 0..1. */
export type Rgba = { r: number; g: number; b: number; a: number };
/** HSV + alpha, plus the RGB channels (R / G / B keys in ColorDragField). */
export type Channel = 'h' | 's' | 'v' | 'a' | 'r' | 'g' | 'b';
export type ChannelSet = readonly Channel[];

/** Top to bottom in the channel indicator, and the order of the inline strips. */
export const CHANNELS: ChannelSet = ['h', 's', 'v', 'a'];
/** The indicator's bands while an RGB channel is active. */
export const RGB_CHANNELS: ChannelSet = ['r', 'g', 'b', 'a'];
/** The band set a channel belongs to (alpha stays in the set it is shown with). */
export const channelSetOf = (ch: Channel, current: ChannelSet = CHANNELS): ChannelSet =>
  ch === 'r' || ch === 'g' || ch === 'b' ? RGB_CHANNELS : ch === 'a' ? current : CHANNELS;
/** Accessible names of the channels (aria-label / title only; never drawn). */
export const CHANNEL_NAMES: Record<Channel, string> = {
  h: 'Hue',
  s: 'Saturation',
  v: 'Brightness',
  a: 'Opacity',
  r: 'Red',
  g: 'Green',
  b: 'Blue',
};
/** Q snap interval per channel, in 0..1 units (hue: 15°). */
export const CHANNEL_SNAP: Record<Channel, number> = {
  h: 15 / 360,
  s: 0.1,
  v: 0.1,
  a: 0.1,
  r: 0.1,
  g: 0.1,
  b: 0.1,
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const wrapHue = (h: number) => ((h % 360) + 360) % 360;

export function hexToRgba(text: string): Rgba | null {
  const m = /^#?([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(text.trim());
  if (!m) return null;
  let h = m[1]!.toLowerCase();
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const byte = (i: number) => parseInt(h.slice(i * 2, i * 2 + 2), 16) / 255;
  return { r: byte(0), g: byte(1), b: byte(2), a: h.length === 8 ? byte(3) : 1 };
}

const hex2 = (x: number) =>
  Math.round(clamp01(x) * 255)
    .toString(16)
    .padStart(2, '0');

/** `#rrggbb` when opaque, `#rrggbbaa` otherwise. */
export function rgbaToHex(c: Rgba): string {
  const rgb = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return hex2(c.a) === 'ff' ? rgb : rgb + hex2(c.a);
}

export function rgbaToHsva(c: Rgba): Hsva {
  const max = Math.max(c.r, c.g, c.b);
  const d = max - Math.min(c.r, c.g, c.b);
  let h = 0;
  if (d > 0) {
    if (max === c.r) h = 60 * (((c.g - c.b) / d + 6) % 6);
    else if (max === c.g) h = 60 * ((c.b - c.r) / d + 2);
    else h = 60 * ((c.r - c.g) / d + 4);
  }
  return { h, s: max === 0 ? 0 : d / max, v: max, a: c.a };
}

export function hsvaToRgba(c: Hsva): Rgba {
  const h = wrapHue(c.h) / 60;
  const s = clamp01(c.s);
  const v = clamp01(c.v);
  const f = (n: number) => {
    const k = (n + h) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: f(5), g: f(3), b: f(1), a: clamp01(c.a) };
}

export const formatHex = (c: Hsva): string => rgbaToHex(hsvaToRgba(c));
/** The colour without its alpha (`#rrggbb`), for a fill that sits next to the alpha. */
export const formatOpaqueHex = (c: Hsva): string => formatHex({ ...c, a: 1 });

/**
 * A typed hex as HSVA, or null when it is not a colour. A grey keeps `prev`'s hue, black keeps
 * its hue and saturation: the hex has no value for them, and a drag that passes through black
 * should not jump the hue back to red.
 */
export function hsvaFromHex(text: string, prev?: Hsva): Hsva | null {
  const rgba = hexToRgba(text);
  if (!rgba) return null;
  return hsvaFromRgba(rgba, prev);
}

/** RGBA as HSVA; a grey keeps `prev`'s hue, black its hue and saturation (see hsvaFromHex). */
export function hsvaFromRgba(rgba: Rgba, prev?: Hsva): Hsva {
  const c = rgbaToHsva(rgba);
  if (!prev) return c;
  if (c.v === 0) return { ...c, h: prev.h, s: prev.s };
  if (c.s === 0) return { ...c, h: prev.h };
  return c;
}

// ---------- typed and pasted text ----------

/** HSL (h 0..360, the rest 0..1) as HSV. */
export function hslToHsv(h: number, s: number, l: number): { h: number; s: number; v: number } {
  const v = l + s * Math.min(l, 1 - l);
  return { h: wrapHue(h), s: v === 0 ? 0 : 2 * (1 - l / v), v };
}

/** A CSS number, or a percentage of `pctOf` (an rgb channel: 255 = 100%). */
function cssNumber(text: string, pctOf: number): number | null {
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%?)$/i.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] ? (n / 100) * pctOf : n;
}

/** A CSS hue: degrees, or with deg / grad / rad / turn. */
function cssHue(text: string): number | null {
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|grad|rad|turn)?$/i.exec(text);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = (m[2] ?? 'deg').toLowerCase();
  return unit === 'turn'
    ? n * 360
    : unit === 'rad'
      ? (n * 180) / Math.PI
      : unit === 'grad'
        ? n * 0.9
        : n;
}

/** The arguments of `name(...)`: comma separated, or space separated with an optional `/ alpha`. */
function cssArgs(text: string): { name: string; args: string[] } | null {
  const m = /^([a-z]+)\(\s*([^()]*?)\s*\)$/i.exec(text.trim());
  if (!m) return null;
  const body = m[2]!;
  const args = body.includes(',')
    ? body.split(',').map((x) => x.trim())
    : body
        .replace('/', ' / ')
        .split(/\s+/)
        .filter((x) => x !== '' && x !== '/');
  // space separated: a 4th value only after `/`
  if (!body.includes(',') && body.includes('/') !== (args.length === 4)) return null;
  return { name: m[1]!.toLowerCase(), args };
}

/**
 * A typed or pasted colour as HSVA, or null: hex (`#rgb`, `#rrggbbaa`, with or without `#`),
 * `rgb()` / `rgba()` (0..255 or %) and `hsl()` / `hsla()`, comma or space separated, alpha as
 * 0..1 or %. A grey keeps `prev`'s hue, black its hue and saturation (see hsvaFromHex).
 */
export function parseColor(text: string, prev?: Hsva): Hsva | null {
  const hex = hsvaFromHex(text, prev);
  if (hex) return hex;
  const f = cssArgs(text);
  if (!f || (f.args.length !== 3 && f.args.length !== 4)) return null;
  const a = f.args.length === 4 ? cssNumber(f.args[3]!, 1) : 1;
  if (a === null) return null;
  if (f.name === 'rgb' || f.name === 'rgba') {
    const [r, g, b] = f.args.slice(0, 3).map((x) => cssNumber(x, 255));
    if (r == null || g == null || b == null) return null;
    return hsvaFromRgba(
      { r: clamp01(r / 255), g: clamp01(g / 255), b: clamp01(b / 255), a: clamp01(a) },
      prev,
    );
  }
  if (f.name === 'hsl' || f.name === 'hsla') {
    const h = cssHue(f.args[0]!);
    const s = cssNumber(f.args[1]!, 1);
    const l = cssNumber(f.args[2]!, 1);
    if (h === null || s === null || l === null) return null;
    // hsl() carries its hue even for a grey, so it is kept as typed
    return { ...hslToHsv(h, clamp01(s), clamp01(l)), a: clamp01(a) };
  }
  return null;
}

/** A typed or pasted colour as an opaque `#rrggbb` (alpha dropped), or null (ColorField). */
export function parseOpaqueColor(text: string): string | null {
  const c = parseColor(text);
  return c ? formatOpaqueHex(c) : null;
}

/** An eyedropper's sample (`#rrggbb`) applied to `c`: the sampled colour, `c`'s alpha. */
export function withSample(c: Hsva, hex: string): Hsva {
  const s = hsvaFromHex(hex, c);
  return s ? { ...s, a: c.a } : c;
}

// ---------- channels as numbers (the popover's H S V A fields) ----------

/** Hue in degrees, the others in percent. */
export const channelScale = (ch: Channel): number => (ch === 'h' ? 360 : 100);
/** A channel in the unit of its number field (hue 0..360, the rest 0..100). */
export const channelNumber = (c: Hsva, ch: Channel): number =>
  channelValue(c, ch) * channelScale(ch);
/** The colour with one channel set from its number field's unit. */
export const withChannelNumber = (c: Hsva, ch: Channel, n: number): Hsva =>
  withChannel(c, ch, n / channelScale(ch));

/** A channel as 0..1 (hue / 360). */
export function channelValue(c: Hsva, ch: Channel): number {
  if (ch === 'h') return c.h / 360;
  if (ch === 'r' || ch === 'g' || ch === 'b') return hsvaToRgba(c)[ch];
  return c[ch];
}

/** The colour with one channel set from 0..1 (clamped). An RGB channel keeps the hue through a
 * grey, like a typed hex. */
export function withChannel(c: Hsva, ch: Channel, t: number): Hsva {
  const x = clamp01(t);
  if (ch === 'h') return { ...c, h: x * 360 };
  if (ch === 'r' || ch === 'g' || ch === 'b') return hsvaFromRgba({ ...hsvaToRgba(c), [ch]: x }, c);
  return { ...c, [ch]: x };
}

/** Snap a 0..1 channel value to its Q interval (hue wraps 360° to 0°). */
export function snapChannelValue(ch: Channel, t: number): number {
  const step = CHANNEL_SNAP[ch];
  const s = Math.round(t / step) * step;
  return ch === 'h' ? (s >= 1 - 1e-9 ? 0 : s) : clamp01(s);
}

/** The colour with these channels snapped to their Q intervals. */
export const snapChannels = (c: Hsva, chs: readonly Channel[]): Hsva =>
  chs.reduce((acc, ch) => withChannel(acc, ch, snapChannelValue(ch, channelValue(acc, ch))), c);

/**
 * A relative drag of `dx` px on one channel: the whole channel over `widthPx` at x1 (like a ranged
 * NumberField), times 10^exp. Hue wraps around; the others stop at their ends.
 */
export function channelDrag(c: Hsva, ch: Channel, dx: number, exp: number, widthPx: number): Hsva {
  const dt = (dx / Math.max(1, widthPx)) * 10 ** exp;
  if (ch === 'h') return { ...c, h: wrapHue(c.h + dt * 360) };
  return withChannel(c, ch, channelValue(c, ch) + dt);
}

/** A keyboard nudge of `d` (0..1 units) on one channel: hue wraps around, the others stop. */
export function nudgeChannel(c: Hsva, ch: Channel, d: number): Hsva {
  const t = channelValue(c, ch) + d;
  return withChannel(c, ch, ch === 'h' ? ((t % 1) + 1) % 1 : t);
}

/** A focused ← → on a channel 0.01, Shift = the Q interval, Alt = 0.001. */
export function channelKeyStep(ch: Channel, size: 'step' | 'snap' | 'fine'): number {
  return size === 'snap' ? CHANNEL_SNAP[ch] : size === 'fine' ? 0.001 : 0.01;
}

/**
 * A focused arrow key on a two-channel area: ← → change `x`, ↑ ↓ change `y` (the plane: s / v; the
 * disc: h / s), by the shared step (Shift = the snap interval, Alt = fine). Null for other keys.
 */
export function planeKeyNudge(
  c: Hsva,
  e: Pick<KeyLike, 'key' | 'shiftKey' | 'altKey' | 'metaKey' | 'ctrlKey'>,
  x: Channel = 's',
  y: Channel = 'v',
): Hsva | null {
  const dir: Record<string, [Channel, 1 | -1]> = {
    ArrowLeft: [x, -1],
    ArrowRight: [x, 1],
    ArrowUp: [y, 1],
    ArrowDown: [y, -1],
  };
  const k = dir[e.key];
  if (!k) return null;
  return nudgeChannel(c, k[0], k[1] * channelKeyStep(k[0], focusStepSize(e)));
}

/** Which channel band of a box `height` px tall lies under `y` (px from its top; top = H). */
export function channelAtY(y: number, height: number, set: ChannelSet = CHANNELS): Channel {
  const i = Math.floor((y / Math.max(1, height)) * set.length);
  return set[Math.min(set.length - 1, Math.max(0, i))]!;
}

/** Saturation (left to right) and value (bottom to top) under a point of the plane. */
export function planeAt(x: number, y: number, r: Rect): { s: number; v: number } {
  return {
    s: clamp01((x - r.left) / Math.max(1, r.width)),
    v: clamp01(1 - (y - r.top) / Math.max(1, r.height)),
  };
}

/** 0..1 along a horizontal strip. */
export const stripAt = (x: number, r: Pick<Rect, 'left' | 'width'>): number =>
  clamp01((x - r.left) / Math.max(1, r.width));

/** The CSS gradient of a channel's strip at colour `c` (alpha goes over a checkerboard). */
export function stripGradient(c: Hsva, ch: Channel): string {
  const g = (...stops: string[]) => `linear-gradient(90deg, ${stops.join(', ')})`;
  switch (ch) {
    case 'h':
      return g(...[0, 60, 120, 180, 240, 300, 360].map((h) => formatHex({ h, s: 1, v: 1, a: 1 })));
    case 's':
      return g(formatHex({ ...c, s: 0, a: 1 }), formatHex({ ...c, s: 1, a: 1 }));
    case 'v':
      return g(formatHex({ ...c, v: 0, a: 1 }), formatHex({ ...c, v: 1, a: 1 }));
    case 'a':
      return g(formatHex({ ...c, a: 0 }), formatHex({ ...c, a: 1 }));
    case 'r':
    case 'g':
    case 'b': {
      const rgb = { ...hsvaToRgba(c), a: 1 };
      return g(rgbaToHex({ ...rgb, [ch]: 0 }), rgbaToHex({ ...rgb, [ch]: 1 }));
    }
  }
}

/** Recent colours: newest first, no duplicates, at most `limit`. */
export const pushRecent = (list: readonly string[], hex: string, limit: number): string[] =>
  [hex, ...list.filter((x) => x !== hex)].slice(0, limit);

// ---------- hue wheel (ColorWheel) ----------
// A square box holds a hue ring and, inside it, a saturation / value square. All sizes are
// fractions of the box side so the maths does not depend on the pixel size.

export const WHEEL_RING_OUTER = 0.5;
export const WHEEL_RING_INNER = 0.4;
/** half the side of the inner square: it sits inside the ring with a small gap */
export const WHEEL_SQUARE_HALF = 0.26;
export type WheelZone = 'ring' | 'square';

const wheelOffset = (x: number, y: number, r: Rect): Point => ({
  x: (x - (r.left + r.width / 2)) / Math.max(1, r.width),
  y: (y - (r.top + r.height / 2)) / Math.max(1, r.height),
});

/** Hue (0..360, 0 at the top, clockwise) of the direction from the centre to the pointer. */
export function wheelHueAt(x: number, y: number, r: Rect): number {
  const o = wheelOffset(x, y, r);
  if (o.x === 0 && o.y === 0) return 0;
  const deg = (Math.atan2(o.x, -o.y) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/** Centre of the ring handle for `hue`, as fractions (0..1) of the box. */
export function wheelHuePoint(hue: number): Point {
  const rad = (((hue % 360) + 360) % 360) * (Math.PI / 180);
  const mid = (WHEEL_RING_OUTER + WHEEL_RING_INNER) / 2;
  return { x: 0.5 + Math.sin(rad) * mid, y: 0.5 - Math.cos(rad) * mid };
}

/** Which part a press at the pointer starts on: the ring, the inner square, or neither. */
export function wheelZoneAt(x: number, y: number, r: Rect): WheelZone | null {
  const o = wheelOffset(x, y, r);
  const d = Math.hypot(o.x, o.y);
  if (Math.abs(o.x) <= WHEEL_SQUARE_HALF && Math.abs(o.y) <= WHEEL_SQUARE_HALF) return 'square';
  if (d >= WHEEL_RING_INNER && d <= WHEEL_RING_OUTER) return 'ring';
  return null;
}

/** Saturation / value under the pointer inside the square; outside it clamps to the nearest edge. */
export function wheelSquareAt(x: number, y: number, r: Rect): { s: number; v: number } {
  const o = wheelOffset(x, y, r);
  const side = WHEEL_SQUARE_HALF * 2;
  return {
    s: clamp01((o.x + WHEEL_SQUARE_HALF) / side),
    v: clamp01(1 - (o.y + WHEEL_SQUARE_HALF) / side),
  };
}

/** Centre of the inner handle for s / v, as fractions (0..1) of the box. */
export const wheelSquarePoint = (s: number, v: number): Point => ({
  x: 0.5 + (clamp01(s) - 0.5) * WHEEL_SQUARE_HALF * 2,
  y: 0.5 + (0.5 - clamp01(v)) * WHEEL_SQUARE_HALF * 2,
});

// ---------- hue disc (ColorDisc) ----------
// A filled disc fills the box: angle = hue (0 at the top, clockwise), distance from the centre =
// saturation (0 at the centre, 1 at the edge). The brightness is a separate strip.

/** Hue and saturation under the pointer; outside the disc the saturation clamps to 1. */
export function discAt(x: number, y: number, r: Rect, fallbackHue = 0): { h: number; s: number } {
  const o = wheelOffset(x, y, r);
  const d = Math.hypot(o.x, o.y);
  return { h: d === 0 ? fallbackHue : wheelHueAt(x, y, r), s: clamp01(d / 0.5) };
}

/** Centre of the disc handle for h / s, as fractions (0..1) of the box. */
export function discPoint(h: number, s: number): Point {
  const rad = (((h % 360) + 360) % 360) * (Math.PI / 180);
  const d = clamp01(s) * 0.5;
  return { x: 0.5 + Math.sin(rad) * d, y: 0.5 - Math.cos(rad) * d };
}

// ---------- the wheel shown while pressing ColorDragField ----------
// A hue disc (angle = hue, centre to edge = saturation, drawn at the current brightness) centred on
// the field's swatch while it is pressed: a needle from the centre past the rim points at the hue,
// a dot on it sits at the saturation, and the swatch stays in the middle.

/** The pressed wheel's diameter (px). */
export const DRAG_WHEEL_SIZE = 132;
/** The needle's outer end, as a fraction of the box side from the centre (the rim is 0.5). */
export const DRAG_WHEEL_NEEDLE = 0.58;
const DRAG_WHEEL_MARGIN = 8;

/** The wheel's box: centred on `center` (the swatch's centre), moved inside the viewport. */
export function placeDragWheel(
  center: Point,
  view: Size,
  size = DRAG_WHEEL_SIZE,
): { left: number; top: number; size: number } {
  const fit = (c: number, extent: number) => {
    const max = extent - DRAG_WHEEL_MARGIN - size;
    return Math.max(DRAG_WHEEL_MARGIN, Math.min(max, c - size / 2));
  };
  return { left: fit(center.x, view.width), top: fit(center.y, view.height), size };
}

/** The needle's outer end for `hue`, as fractions (0..1) of the box (the inner end is 0.5, 0.5). */
export function dragWheelNeedle(hue: number): Point {
  const rad = (((hue % 360) + 360) % 360) * (Math.PI / 180);
  return { x: 0.5 + Math.sin(rad) * DRAG_WHEEL_NEEDLE, y: 0.5 - Math.cos(rad) * DRAG_WHEEL_NEEDLE };
}

/** Pointer moves closer than this to the wheel's centre (px) do not turn the hue (the angle jumps). */
export const DRAG_WHEEL_DEAD_PX = 8;

/** The direction from `centre` to `p` in degrees: 0 at the top, clockwise. */
const angleAround = (centre: Point, p: Point): number =>
  (Math.atan2(p.x - centre.x, -(p.y - centre.y)) * 180) / Math.PI;

/**
 * One pointer move from `prev` to `next` while the pressed wheel is out, at x1 (no speed rule):
 * hue turns by the angle the pointer turned around the wheel's centre (relative, so the press does
 * not jump the hue); saturation changes by how far the pointer moved away from / towards the centre,
 * the wheel's radius = the whole range; any other channel follows the sideways move, the field's
 * width = the whole channel.
 */
export function dragWheelMove(
  c: Hsva,
  ch: Channel,
  prev: Point,
  next: Point,
  wheel: { left: number; top: number; size: number },
  fieldWidthPx: number,
): Hsva {
  const centre = { x: wheel.left + wheel.size / 2, y: wheel.top + wheel.size / 2 };
  if (ch === 'h') {
    const near = (p: Point) => Math.hypot(p.x - centre.x, p.y - centre.y) < DRAG_WHEEL_DEAD_PX;
    if (near(prev) || near(next)) return c;
    const d = angleAround(centre, next) - angleAround(centre, prev);
    return { ...c, h: wrapHue(c.h + (((d + 540) % 360) - 180)) };
  }
  if (ch === 's') {
    const r = (p: Point) => Math.hypot(p.x - centre.x, p.y - centre.y);
    return withChannel(c, 's', c.s + (r(next) - r(prev)) / Math.max(1, wheel.size / 2));
  }
  return channelDrag(c, ch, next.x - prev.x, 0, fieldWidthPx);
}

// ---------- hue triangle (ColorTriangle) ----------
// The hue ring of ColorWheel around a triangle whose corners are the pure hue, white and black:
// every colour of one hue is a mix of those three (the slice of the RGB cube through the grey axis
// and the hue), so the triangle has no edge where many points are the same colour (the square's
// black bottom edge). The pure corner points at the hue on the ring; white is 120° clockwise from
// it, black 240°. In the mix (weights p, w, k): v = p + w, s = p / v.

/** The triangle's corners lie on this circle (a fraction of the box side; the ring starts at 0.4). */
export const TRIANGLE_RADIUS = 0.38;

export type TriangleCorners = { hue: Point; white: Point; black: Point };

const cornerAt = (deg: number): Point => {
  const rad = (deg * Math.PI) / 180;
  return { x: 0.5 + Math.sin(rad) * TRIANGLE_RADIUS, y: 0.5 - Math.cos(rad) * TRIANGLE_RADIUS };
};

/** The corners for `hue`, as fractions (0..1) of the box. */
export const triangleCorners = (hue: number): TriangleCorners => ({
  hue: cornerAt(hue),
  white: cornerAt(hue + 120),
  black: cornerAt(hue + 240),
});

/** The point of s / v in the triangle for `hue`, as fractions (0..1) of the box. */
export function trianglePoint(h: number, s: number, v: number): Point {
  const t = triangleCorners(h);
  const p = clamp01(s) * clamp01(v);
  const w = clamp01(v) - p;
  const k = 1 - p - w;
  return {
    x: p * t.hue.x + w * t.white.x + k * t.black.x,
    y: p * t.hue.y + w * t.white.y + k * t.black.y,
  };
}

/** The weights of the corners at `q` (they sum to 1; one is negative outside the triangle). */
function triangleWeights(t: TriangleCorners, q: Point): { p: number; w: number; k: number } {
  const { hue: a, white: b, black: c } = t;
  const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  const p = ((b.y - c.y) * (q.x - c.x) + (c.x - b.x) * (q.y - c.y)) / det;
  const w = ((c.y - a.y) * (q.x - c.x) + (a.x - c.x) * (q.y - c.y)) / det;
  return { p, w, k: 1 - p - w };
}

/** The nearest point to `q` on the segment a..b. */
function nearestOnSegment(a: Point, b: Point, q: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp01(((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/** Whether a press at the pointer is on the triangle (or within `slack` of it, box fractions). */
export function triangleContains(
  x: number,
  y: number,
  r: Rect,
  hue: number,
  slack = 0.02,
): boolean {
  const q = { x: (x - r.left) / Math.max(1, r.width), y: (y - r.top) / Math.max(1, r.height) };
  const t = triangleCorners(hue);
  const { p, w, k } = triangleWeights(t, q);
  if (p >= 0 && w >= 0 && k >= 0) return true;
  const edges: [Point, Point][] = [
    [t.hue, t.white],
    [t.white, t.black],
    [t.black, t.hue],
  ];
  return edges.some(([a, b]) => {
    const n = nearestOnSegment(a, b, q);
    return Math.hypot(n.x - q.x, n.y - q.y) <= slack;
  });
}

/**
 * Saturation / value under the pointer in the triangle for `prev.h`; outside it the nearest point
 * of the triangle. At black (v = 0) the saturation stays `prev.s`.
 */
export function triangleAt(x: number, y: number, r: Rect, prev: Hsva): { s: number; v: number } {
  const q0 = { x: (x - r.left) / Math.max(1, r.width), y: (y - r.top) / Math.max(1, r.height) };
  const t = triangleCorners(prev.h);
  let q = q0;
  const first = triangleWeights(t, q0);
  if (first.p < 0 || first.w < 0 || first.k < 0) {
    const edges: [Point, Point][] = [
      [t.hue, t.white],
      [t.white, t.black],
      [t.black, t.hue],
    ];
    const near = edges.map(([a, b]) => nearestOnSegment(a, b, q0));
    q = near.reduce((best, n) =>
      Math.hypot(n.x - q0.x, n.y - q0.y) < Math.hypot(best.x - q0.x, best.y - q0.y) ? n : best,
    );
  }
  const wt = triangleWeights(t, q);
  const p = Math.max(0, wt.p);
  const w = Math.max(0, wt.w);
  const v = clamp01(p + w);
  return { s: v < 1e-6 ? prev.s : clamp01(p / v), v };
}
