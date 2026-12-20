// The colour model shared by the colour inputs (conversions, channel maths, popover placement,
// strip gradients).
import { describe, expect, it } from 'vitest';
import {
  CHANNELS,
  channelAtY,
  channelSetOf,
  RGB_CHANNELS,
  snapChannels,
  snapChannelValue,
  channelDrag,
  channelValue,
  discAt,
  discPoint,
  formatHex,
  hexToRgba,
  hsvaFromHex,
  hsvaToRgba,
  nudgeChannel,
  planeAt,
  pushRecent,
  rgbaToHex,
  rgbaToHsva,
  stripAt,
  stripGradient,
  wheelHueAt,
  wheelHuePoint,
  wheelSquareAt,
  wheelSquarePoint,
  wheelZoneAt,
  withChannel,
  channelNumber,
  hslToHsv,
  parseColor,
  parseOpaqueColor,
  withChannelNumber,
  withSample,
  planeKeyNudge,
  placeDragWheel,
  dragWheelNeedle,
  DRAG_WHEEL_NEEDLE,
  dragWheelMove,
  triangleAt,
  triangleContains,
  triangleCorners,
  trianglePoint,
  TRIANGLE_RADIUS,
  type Channel,
  type Hsva,
} from './color-model';

const red: Hsva = { h: 0, s: 1, v: 1, a: 1 };

describe('hex parsing and formatting', () => {
  it('reads #rgb, #rgba, #rrggbb and #rrggbbaa, with or without #', () => {
    expect(hexToRgba('#f00')).toEqual({ r: 1, g: 0, b: 0, a: 1 });
    expect(hexToRgba('0f08')).toEqual({ r: 0, g: 1, b: 0, a: 0x88 / 255 });
    expect(hexToRgba(' #0000FF ')).toEqual({ r: 0, g: 0, b: 1, a: 1 });
    expect(hexToRgba('#00000080')).toEqual({ r: 0, g: 0, b: 0, a: 0x80 / 255 });
  });
  it('rejects anything else', () => {
    for (const t of ['', '#', '#ff', '#fffff', '#ggg', 'red', '#fffffffff']) {
      expect(hexToRgba(t)).toBeNull();
    }
  });
  it('writes #rrggbb when opaque and #rrggbbaa otherwise', () => {
    expect(rgbaToHex({ r: 1, g: 0.5, b: 0, a: 1 })).toBe('#ff8000');
    expect(rgbaToHex({ r: 0, g: 0, b: 0, a: 0.5 })).toBe('#00000080');
    // out of range input is clamped, not wrapped
    expect(rgbaToHex({ r: 2, g: -1, b: 0, a: 1 })).toBe('#ff0000');
  });
});

describe('HSV <-> RGB', () => {
  it('converts the primaries and greys', () => {
    expect(rgbaToHsva({ r: 1, g: 0, b: 0, a: 1 })).toEqual(red);
    expect(rgbaToHsva({ r: 0, g: 1, b: 0, a: 1 }).h).toBeCloseTo(120);
    expect(rgbaToHsva({ r: 0, g: 0, b: 1, a: 0.5 })).toEqual({ h: 240, s: 1, v: 1, a: 0.5 });
    expect(rgbaToHsva({ r: 0.5, g: 0.5, b: 0.5, a: 1 })).toEqual({ h: 0, s: 0, v: 0.5, a: 1 });
  });
  it('round-trips every hex through HSV', () => {
    for (const hex of ['#f5a524', '#0090ff', '#123456', '#ffffff', '#000000', '#80ff0040']) {
      expect(formatHex(hsvaFromHex(hex)!)).toBe(hex);
    }
  });
  it('hue 360 is the same colour as hue 0', () => {
    expect(hsvaToRgba({ h: 360, s: 1, v: 1, a: 1 })).toEqual(hsvaToRgba(red));
  });
  it('keeps the previous hue (and saturation) where the hex does not carry them', () => {
    const prev: Hsva = { h: 200, s: 0.7, v: 0.6, a: 1 };
    // a grey has no hue
    expect(hsvaFromHex('#808080', prev)).toMatchObject({ h: 200, s: 0 });
    // black has neither hue nor saturation
    expect(hsvaFromHex('#000', prev)).toMatchObject({ h: 200, s: 0.7, v: 0 });
    expect(hsvaFromHex('nope', prev)).toBeNull();
  });
});

describe('channels', () => {
  it('reads and writes each channel as 0..1', () => {
    const c: Hsva = { h: 90, s: 0.25, v: 0.5, a: 0.75 };
    expect(CHANNELS.map((ch) => channelValue(c, ch))).toEqual([0.25, 0.25, 0.5, 0.75]);
    expect(withChannel(c, 'h', 0.5).h).toBe(180);
    expect(withChannel(c, 'a', 2).a).toBe(1);
    expect(withChannel(c, 's', -1).s).toBe(0);
  });
  it('a drag crosses the whole channel over the field width at x1', () => {
    expect(channelDrag(red, 'v', -100, 0, 100).v).toBe(0);
    expect(channelDrag({ ...red, v: 0.5 }, 'v', 10, 0, 100).v).toBeCloseTo(0.6);
  });
  it('the speed exponent scales the drag (same rule as NumberField)', () => {
    const half = { ...red, s: 0.5 };
    expect(channelDrag(half, 's', 10, 1, 100).s).toBeCloseTo(1);
    expect(channelDrag(half, 's', 10, -1, 100).s).toBeCloseTo(0.51);
  });
  it('hue wraps around, the other channels stop at their ends', () => {
    expect(channelDrag({ ...red, h: 350 }, 'h', 10, 0, 360).h).toBeCloseTo(0);
    expect(channelDrag({ ...red, h: 10 }, 'h', -20, 0, 360).h).toBeCloseTo(350);
    expect(channelDrag(red, 'a', 50, 0, 100).a).toBe(1);
  });
  it('a keyboard nudge wraps the hue and stops the others', () => {
    expect(nudgeChannel({ ...red, h: 0 }, 'h', -0.01).h).toBeCloseTo(356.4);
    expect(nudgeChannel(red, 'v', 0.1).v).toBe(1);
    expect(nudgeChannel(red, 's', -0.25).s).toBe(0.75);
  });
  it('the vertical position in the channel indicator picks the channel (top = H)', () => {
    expect(channelAtY(0, 20)).toBe('h');
    expect(channelAtY(6, 20)).toBe('s');
    expect(channelAtY(11, 20)).toBe('v');
    expect(channelAtY(19.9, 20)).toBe('a');
    // outside the box: the nearest band
    expect(channelAtY(-4, 20)).toBe('h');
    expect(channelAtY(40, 20)).toBe('a');
  });
});

describe('plane and strips', () => {
  const rect = { left: 10, top: 20, width: 100, height: 50 };
  it('the plane gives saturation left to right and value bottom to top, clamped', () => {
    expect(planeAt(10, 20, rect)).toEqual({ s: 0, v: 1 });
    expect(planeAt(60, 45, rect)).toEqual({ s: 0.5, v: 0.5 });
    expect(planeAt(500, 500, rect)).toEqual({ s: 1, v: 0 });
  });
  it('a strip gives 0..1 left to right, clamped', () => {
    expect(stripAt(35, rect)).toBe(0.25);
    expect(stripAt(-5, rect)).toBe(0);
    expect(stripAt(999, rect)).toBe(1);
  });
  it('each strip is the gradient of its channel at the current colour', () => {
    const c: Hsva = { h: 120, s: 0.5, v: 0.5, a: 0.5 };
    expect(stripGradient(c, 'h')).toContain('#ff0000');
    expect(stripGradient(c, 'h').match(/#/g)).toHaveLength(7);
    // saturation: from the grey of this value to the full colour of this hue and value
    expect(stripGradient(c, 's')).toBe('linear-gradient(90deg, #808080, #008000)');
    // value: from black to the brightest colour of this hue and saturation
    expect(stripGradient(c, 'v')).toBe('linear-gradient(90deg, #000000, #80ff80)');
    // alpha: from transparent to opaque of this colour
    expect(stripGradient(c, 'a')).toBe('linear-gradient(90deg, #40804000, #408040)');
  });
});

describe('recent colours', () => {
  it('puts the newest first, without duplicates, up to the limit', () => {
    expect(pushRecent(['#111111', '#222222'], '#222222', 8)).toEqual(['#222222', '#111111']);
    expect(pushRecent(['#1', '#2', '#3'], '#4', 3)).toEqual(['#4', '#1', '#2']);
  });
});

describe('hue wheel', () => {
  const r = { left: 100, top: 50, width: 200, height: 200 };
  const cx = 200;
  const cy = 150;
  it('hue is the angle from the top, clockwise', () => {
    expect(wheelHueAt(cx, cy - 90, r)).toBeCloseTo(0);
    expect(wheelHueAt(cx + 90, cy, r)).toBeCloseTo(90);
    expect(wheelHueAt(cx, cy + 90, r)).toBeCloseTo(180);
    expect(wheelHueAt(cx - 90, cy, r)).toBeCloseTo(270);
    expect(wheelHueAt(cx, cy, r)).toBe(0);
  });
  it('the ring handle point inverts the angle', () => {
    for (const h of [0, 45, 120, 200, 359]) {
      const p = wheelHuePoint(h);
      const back = wheelHueAt(r.left + p.x * r.width, r.top + p.y * r.height, r);
      expect(back).toBeCloseTo(h, 5);
    }
    expect(wheelHuePoint(-90).x).toBeLessThan(0.5);
  });
  it('zones: the square, the ring, outside', () => {
    expect(wheelZoneAt(cx, cy, r)).toBe('square');
    expect(wheelZoneAt(cx + 90, cy, r)).toBe('ring');
    expect(wheelZoneAt(cx + 70, cy, r)).toBeNull();
    expect(wheelZoneAt(r.left + 1, r.top + 1, r)).toBeNull();
  });
  it('square: corners map to s / v and points outside clamp', () => {
    const half = 0.26 * 200;
    expect(wheelSquareAt(cx - half, cy - half, r)).toEqual({ s: 0, v: 1 });
    expect(wheelSquareAt(cx + half, cy + half, r)).toEqual({ s: 1, v: 0 });
    expect(wheelSquareAt(cx, cy, r)).toEqual({ s: 0.5, v: 0.5 });
    expect(wheelSquareAt(cx + 500, cy - 500, r)).toEqual({ s: 1, v: 1 });
    expect(wheelSquareAt(cx - 500, cy + 500, r)).toEqual({ s: 0, v: 0 });
  });
  it('the inner handle point inverts the square mapping', () => {
    const p = wheelSquarePoint(0.25, 0.8);
    const back = wheelSquareAt(r.left + p.x * r.width, r.top + p.y * r.height, r);
    expect(back.s).toBeCloseTo(0.25);
    expect(back.v).toBeCloseTo(0.8);
  });
});

describe('hue disc', () => {
  const r = { left: 100, top: 50, width: 200, height: 200 };
  const cx = 200;
  const cy = 150;
  it('angle is the hue and the distance is the saturation', () => {
    expect(discAt(cx, cy - 50, r)).toEqual({ h: 0, s: 0.5 });
    const e = discAt(cx + 100, cy, r);
    expect(e.h).toBeCloseTo(90);
    expect(e.s).toBeCloseTo(1);
    expect(discAt(cx, cy + 25, r).h).toBeCloseTo(180);
  });
  it('the centre is white (s 0) and keeps the given hue', () => {
    expect(discAt(cx, cy, r, 123)).toEqual({ h: 123, s: 0 });
  });
  it('clamps to the edge outside the disc, keeping the angle', () => {
    const o = discAt(cx - 900, cy, r);
    expect(o.s).toBe(1);
    expect(o.h).toBeCloseTo(270);
  });
  it('the handle point inverts discAt', () => {
    for (const [h, s] of [
      [0, 0.3],
      [75, 1],
      [200, 0.6],
      [330, 0.1],
    ] as const) {
      const p = discPoint(h, s);
      const back = discAt(r.left + p.x * r.width, r.top + p.y * r.height, r);
      expect(back.h).toBeCloseTo(h, 5);
      expect(back.s).toBeCloseTo(s, 5);
    }
    expect(discPoint(10, 5)).toEqual(discPoint(10, 1));
  });
});

describe('RGB channels', () => {
  const orange = hsvaFromHex('#ff8000')!;
  it('reads and sets red / green / blue', () => {
    expect(channelValue(orange, 'r')).toBeCloseTo(1);
    expect(channelValue(orange, 'g')).toBeCloseTo(128 / 255, 2);
    expect(formatHex(withChannel(orange, 'b', 1))).toBe('#ff80ff');
    expect(formatHex(withChannel(orange, 'g', 0))).toBe('#ff0000');
  });
  it('a channel drag on green moves only green; the hue survives a grey', () => {
    const c = channelDrag(orange, 'g', 50, 0, 100);
    expect(channelValue(c, 'r')).toBeCloseTo(1);
    expect(channelValue(c, 'g')).toBeCloseTo(1);
    expect(channelValue(c, 'b')).toBeCloseTo(0);
    const grey: Hsva = { h: 200, s: 0, v: 0.5, a: 1 };
    expect(withChannel(grey, 'r', 0.5).h).toBeCloseTo(200);
    expect(withChannel({ ...grey, s: 1 }, 'b', 0).h).not.toBeCloseTo(200);
  });
  it('the band sets: RGB keys switch to R G B A, alpha stays in the shown set', () => {
    expect(channelSetOf('r')).toBe(RGB_CHANNELS);
    expect(channelSetOf('h')).toBe(CHANNELS);
    expect(channelSetOf('a', RGB_CHANNELS)).toBe(RGB_CHANNELS);
    expect(channelAtY(1, 8, RGB_CHANNELS)).toBe('r');
    expect(channelAtY(7, 8, RGB_CHANNELS)).toBe('a');
  });
  it('strip gradient of red runs from no red to full red', () => {
    expect(stripGradient(orange, 'r')).toBe('linear-gradient(90deg, #008000, #ff8000)');
  });
});

describe('Q snap per channel', () => {
  it('hue to 15°, the rest to 0.1; hue 360 wraps to 0', () => {
    expect(snapChannelValue('h', 20 / 360) * 360).toBeCloseTo(15);
    expect(snapChannelValue('h', 359 / 360)).toBe(0);
    expect(snapChannelValue('s', 0.43)).toBeCloseTo(0.4);
    expect(snapChannelValue('a', 0.97)).toBe(1);
  });
  it('snapChannels snaps only the listed channels', () => {
    const c = snapChannels({ h: 20, s: 0.43, v: 0.57, a: 0.33 }, ['s', 'v']);
    expect(c.h).toBe(20);
    expect(c.s).toBeCloseTo(0.4);
    expect(c.v).toBeCloseTo(0.6);
    expect(c.a).toBe(0.33);
  });
});

describe('typed and pasted colours (parseColor)', () => {
  const close = (c: Hsva | null, e: Hsva) => {
    expect(c).not.toBeNull();
    for (const k of ['h', 's', 'v', 'a'] as const) expect(c![k]).toBeCloseTo(e[k], 3);
  };
  it('reads hex like hsvaFromHex', () => {
    close(parseColor('f00'), red);
    close(parseColor('#ff000080'), { ...red, a: 0x80 / 255 });
  });
  it('reads rgb() and rgba(), comma or space separated, 0..255 or %', () => {
    close(parseColor('rgb(255, 0, 0)'), red);
    close(parseColor('rgba(255,0,0,0.5)'), { ...red, a: 0.5 });
    close(parseColor('rgb(255 0 0 / 50%)'), { ...red, a: 0.5 });
    close(parseColor('RGB(100% 0% 0%)'), red);
  });
  it('reads hsl() and hsla() with a hue in deg or turn', () => {
    close(parseColor('hsl(120, 100%, 50%)'), { h: 120, s: 1, v: 1, a: 1 });
    close(parseColor('hsl(0.5turn 100% 25% / 0.25)'), { h: 180, s: 1, v: 0.5, a: 0.25 });
    // a grey in hsl() keeps the hue it was typed with
    close(parseColor('hsl(200 0% 50%)'), { h: 200, s: 0, v: 0.5, a: 1 });
  });
  it('clamps out-of-range numbers and keeps the previous hue through a grey rgb()', () => {
    close(parseColor('rgb(300 -5 0)'), red);
    close(parseColor('rgb(128 128 128)', { h: 210, s: 0.5, v: 0.5, a: 1 }), {
      h: 210,
      s: 0,
      v: 128 / 255,
      a: 1,
    });
  });
  it('rejects other text', () => {
    for (const t of ['', 'red', 'rgb(1, 2)', 'rgb(1 2 3 4)', 'hsl(a b c)', 'rgb(1,2,3', '#12'])
      expect(parseColor(t)).toBeNull();
  });
  it('gives an opaque #rrggbb for ColorField', () => {
    expect(parseOpaqueColor('rgba(255, 0, 0, 0.2)')).toBe('#ff0000');
    expect(parseOpaqueColor('ABC')).toBe('#aabbcc');
    expect(parseOpaqueColor('nope')).toBeNull();
  });
  it('converts HSL to HSV', () => {
    expect(hslToHsv(0, 1, 0.5)).toEqual({ h: 0, s: 1, v: 1 });
    expect(hslToHsv(-90, 0, 0)).toEqual({ h: 270, s: 0, v: 0 });
  });
});

describe('the eyedropper and the number fields', () => {
  it('takes the sampled colour and keeps the alpha', () => {
    expect(withSample({ h: 30, s: 0.2, v: 0.4, a: 0.3 }, '#ff0000')).toEqual({ ...red, a: 0.3 });
    // a grey sample keeps the hue; a bad sample changes nothing
    expect(withSample({ h: 30, s: 0.2, v: 0.4, a: 0.3 }, '#808080').h).toBe(30);
    const c = { h: 30, s: 0.2, v: 0.4, a: 0.3 };
    expect(withSample(c, 'x')).toBe(c);
  });
  it('shows hue in degrees and the rest in percent', () => {
    const c = { h: 90, s: 0.25, v: 0.5, a: 0.75 };
    expect(['h', 's', 'v', 'a'].map((ch) => channelNumber(c, ch as Channel))).toEqual([
      90, 25, 50, 75,
    ]);
    expect(withChannelNumber(c, 'h', 180)).toEqual({ ...c, h: 180 });
    expect(withChannelNumber(c, 'a', 150)).toEqual({ ...c, a: 1 });
    expect(withChannelNumber(c, 's', 10).s).toBeCloseTo(0.1);
  });
});

describe('arrow keys on the popover areas (planeKeyNudge)', () => {
  const c: Hsva = { h: 90, s: 0.5, v: 0.5, a: 1 };
  const key = (k: string, mods: { shiftKey?: boolean; altKey?: boolean } = {}) => ({
    key: k,
    shiftKey: false,
    altKey: false,
    metaKey: false,
    ctrlKey: false,
    ...mods,
  });
  it('steps 0.01, Shift the snap interval, Alt 0.001 (the shared focused-key rule)', () => {
    expect(planeKeyNudge(c, key('ArrowRight'))!.s).toBeCloseTo(0.51);
    expect(planeKeyNudge(c, key('ArrowDown', { shiftKey: true }))!.v).toBeCloseTo(0.4);
    expect(planeKeyNudge(c, key('ArrowUp', { altKey: true }))!.v).toBeCloseTo(0.501);
    expect(planeKeyNudge(c, key('Enter'))).toBeNull();
  });
  it('turns the hue on the disc by its snap interval (15°) and wraps', () => {
    const n = planeKeyNudge({ ...c, h: 5 }, key('ArrowLeft', { shiftKey: true }), 'h', 's')!;
    expect(n.h).toBeCloseTo(350);
    expect(planeKeyNudge(c, key('ArrowUp'), 'h', 's')!.s).toBeCloseTo(0.51);
  });
});

describe('the wheel shown while pressing ColorDragField', () => {
  const view = { width: 800, height: 600 };
  it('is centred on the swatch, and moved inside the viewport near an edge', () => {
    expect(placeDragWheel({ x: 400, y: 300 }, view, 100)).toEqual({
      left: 350,
      top: 250,
      size: 100,
    });
    expect(placeDragWheel({ x: 10, y: 595 }, view, 100)).toEqual({ left: 8, top: 492, size: 100 });
  });
  it('points the needle at the hue, past the rim (0 at the top, clockwise)', () => {
    const up = dragWheelNeedle(0);
    expect(up.x).toBeCloseTo(0.5);
    expect(up.y).toBeCloseTo(0.5 - DRAG_WHEEL_NEEDLE);
    const right = dragWheelNeedle(90);
    expect(right.x).toBeCloseTo(0.5 + DRAG_WHEEL_NEEDLE);
    expect(right.y).toBeCloseTo(0.5);
    expect(dragWheelNeedle(-90).x).toBeCloseTo(0.5 - DRAG_WHEEL_NEEDLE);
  });
});

describe('turning the pressed wheel (dragWheelMove)', () => {
  const wheel = { left: 0, top: 0, size: 100 }; // centre (50, 50), radius 50
  const c: Hsva = { h: 90, s: 0.5, v: 0.5, a: 1 };
  it('turns the hue by the angle the pointer turned around the centre', () => {
    // from the top to the right of the centre = +90°
    expect(dragWheelMove(c, 'h', { x: 50, y: 0 }, { x: 100, y: 50 }, wheel, 200).h).toBeCloseTo(
      180,
    );
    // across the top, from just left of it to just right of it: a small turn, not a 360° jump
    const n = dragWheelMove({ ...c, h: 0 }, 'h', { x: 49, y: 0 }, { x: 51, y: 0 }, wheel, 200);
    expect(n.h).toBeGreaterThan(0);
    expect(n.h).toBeLessThan(5);
    // anticlockwise wraps below 0
    expect(
      dragWheelMove({ ...c, h: 10 }, 'h', { x: 100, y: 50 }, { x: 50, y: 0 }, wheel, 200).h,
    ).toBeCloseTo(280);
  });
  it('ignores moves at the centre, where the angle is not defined', () => {
    expect(dragWheelMove(c, 'h', { x: 52, y: 50 }, { x: 100, y: 50 }, wheel, 200)).toBe(c);
  });
  it('changes saturation by the move away from the centre (radius = whole range)', () => {
    expect(dragWheelMove(c, 's', { x: 60, y: 50 }, { x: 85, y: 50 }, wheel, 200).s).toBeCloseTo(1);
    expect(dragWheelMove(c, 's', { x: 50, y: 90 }, { x: 50, y: 40 }, wheel, 200).s).toBe(0);
  });
  it('moves the other channels sideways at x1 over the field width', () => {
    expect(dragWheelMove(c, 'v', { x: 0, y: 0 }, { x: 50, y: 30 }, wheel, 200).v).toBeCloseTo(0.75);
  });
});

describe('hue triangle (ColorTriangle)', () => {
  const box = { left: 0, top: 0, width: 200, height: 200 };
  const px = (pt: { x: number; y: number }) => [pt.x * 200, pt.y * 200] as const;
  it('points the pure corner at the hue; white 120° and black 240° clockwise from it', () => {
    const t = triangleCorners(0);
    expect(t.hue.x).toBeCloseTo(0.5);
    expect(t.hue.y).toBeCloseTo(0.5 - TRIANGLE_RADIUS);
    expect(t.white.x).toBeGreaterThan(0.5); // lower right
    expect(t.black.x).toBeLessThan(0.5); // lower left
    expect(triangleCorners(90).hue.x).toBeCloseTo(0.5 + TRIANGLE_RADIUS);
  });
  it('puts the pure colour, white and black at the corners', () => {
    const t = triangleCorners(200);
    expect(trianglePoint(200, 1, 1)).toEqual(t.hue);
    const white = trianglePoint(200, 0, 1);
    expect(white.x).toBeCloseTo(t.white.x);
    expect(white.y).toBeCloseTo(t.white.y);
    const black = trianglePoint(200, 0.7, 0);
    expect(black.x).toBeCloseTo(t.black.x);
    expect(black.y).toBeCloseTo(t.black.y);
  });
  it('reads back the s / v it drew', () => {
    const prev: Hsva = { h: 200, s: 0.3, v: 0.4, a: 1 };
    for (const [s, v] of [
      [0.25, 0.6],
      [1, 0.5],
      [0, 0.2],
      [0.8, 0.9],
    ] as const) {
      const r = triangleAt(...px(trianglePoint(200, s, v)), box, prev);
      expect(r.s).toBeCloseTo(s, 4);
      expect(r.v).toBeCloseTo(v, 4);
    }
  });
  it('keeps the saturation at black and clamps a point outside to the nearest edge', () => {
    const prev: Hsva = { h: 0, s: 0.42, v: 0.5, a: 1 };
    expect(triangleAt(...px(triangleCorners(0).black), box, prev).s).toBe(0.42);
    // far above the pure corner (hue 0 at the top): the pure colour
    const r = triangleAt(100, 0, box, prev);
    expect(r.s).toBeCloseTo(1);
    expect(r.v).toBeCloseTo(1);
  });
  it('tells a press on the triangle from one beside it', () => {
    expect(triangleContains(100, 100, box, 0)).toBe(true);
    expect(triangleContains(100, 2, box, 0)).toBe(false);
    expect(triangleContains(10, 100, box, 0)).toBe(false);
  });
});
