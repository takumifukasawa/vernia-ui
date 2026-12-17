import { newSpeedState, speedAt } from '../core';
import { describe, expect, it } from 'vitest';
import {
  KNOB_PX_PER_RANGE,
  angleToValue,
  animateValue,
  arcPath,
  dragValue,
  formatKnob,
  knobKeyStep,
  knobWheel,
  KNOB_PRESS_HOLD_MS,
  placeFader,
  placeZoom,
  ringTicks,
  snapTickAngles,
  KNOB_RING_R,
  pressOpens,
  zoomDiameter,
  polar,
  snapKnob,
  trackYOf,
  valueAtTrackY,
  valueToAngle,
  type FaderBox,
  GAP_GAUGE_FAST,
  GAP_GAUGE_SLOW,
  gapGaugeAngle,
  dialTicks,
  inArcGap,
  ringDiameter,
  SIDEWAYS_FREE_PX,
  sidewaysY,
} from './knob-model';

describe('knob value <-> angle', () => {
  it('maps 0..1 onto 7:30..4:30 (270°) and back', () => {
    expect(valueToAngle(0)).toBe(-135);
    expect(valueToAngle(0.5)).toBe(0);
    expect(valueToAngle(1)).toBe(135);
    expect(valueToAngle(2)).toBe(135);
    expect(angleToValue(0)).toBe(0.5);
    expect(angleToValue(-200)).toBe(0);
    expect(angleToValue(valueToAngle(0.37))).toBeCloseTo(0.37, 9);
  });

  it('draws arcs clockwise from 12 o’clock, large-arc past 180°', () => {
    expect(polar(0, 10)).toEqual({ x: 0, y: -10 });
    expect(polar(90, 10)).toEqual({ x: 10, y: 0 });
    expect(arcPath(10, -135, -135)).toBe('');
    expect(arcPath(10, -90, 0)).toBe('M-10 0A10 10 0 0 1 0 -10');
    expect(arcPath(10, -135, 135)).toContain(' 0 1 1 ');
  });
});

describe('knob drag', () => {
  it('up = more; the whole range over KNOB_PX_PER_RANGE px at x1; clamped', () => {
    expect(dragValue(0.5, -KNOB_PX_PER_RANGE / 2, 0)).toBe(1);
    expect(dragValue(0.5, 15, 0)).toBe(0.4);
    expect(dragValue(0.5, -15, 1)).toBe(1); // Shift x10
    expect(dragValue(0.5, -15, -1)).toBe(0.51); // Alt x0.1
    expect(dragValue(0.1, 300, 0)).toBe(0);
  });

  it('Q snaps what is emitted to 0.1', () => {
    expect(snapKnob(0.437, true)).toBe(0.4);
    expect(snapKnob(0.451, true)).toBe(0.5);
    expect(snapKnob(0.437, false)).toBe(0.437);
  });

  it('keys and wheel step by 0.01 / Shift 0.1 / Alt 0.001, clamped', () => {
    expect(knobKeyStep(0.5, 1, 'step')).toBe(0.51);
    expect(knobKeyStep(0.5, -1, 'snap')).toBe(0.4);
    expect(knobKeyStep(0.5, 1, 'fine')).toBe(0.501);
    expect(knobKeyStep(0.995, 1, 'step')).toBe(1);
    expect(knobWheel(0.5, -100, 0, false)).toBe(0.51);
    expect(knobWheel(0.5, 100, 0, true)).toBe(0.4);
    expect(knobWheel(0.5, 0, -40, true)).toBe(0.6); // Shift + wheel as deltaX (macOS)
    expect(knobWheel(0.5, 0, 0, false)).toBe(0.5);
  });

  it('track y <-> value; reset animation eases from the value to the default', () => {
    expect(valueAtTrackY(100, 100, 150)).toBe(1);
    expect(valueAtTrackY(250, 100, 150)).toBe(0);
    expect(valueAtTrackY(400, 100, 150)).toBe(0);
    expect(valueAtTrackY(trackYOf(0.42, 100, 150), 100, 150)).toBeCloseTo(0.42, 6);
    expect(animateValue(1, 0.5, 0)).toBe(1);
    expect(animateValue(1, 0.5, 1)).toBe(0.5);
    expect(animateValue(1, 0.5, 0.5)).toBeLessThan(0.75); // ease-out: past half way at half time
    expect(formatKnob(0.4213)).toBe('0.42');
  });
});

describe('fader placement', () => {
  const box: FaderBox = { width: 30, height: 180, trackTop: 20, trackH: 150 };
  const view = { width: 1000, height: 800 };
  const knob = { left: 100, top: 300, width: 20, height: 20 };

  it('right of the knob with the value line at the press y', () => {
    const p = placeFader(knob, 0.5, 310, box, view);
    expect(p).toEqual({ left: 123, top: 310 - 20 - 75, side: 'right', clamped: false });
    expect(trackYOf(0.5, p.top + box.trackTop, box.trackH)).toBe(310);
  });

  it('flips to the left of the knob near the right edge', () => {
    const p = placeFader({ ...knob, left: 960 }, 0.5, 310, box, view);
    expect(p.side).toBe('left');
    expect(p.left).toBe(960 - 3 - 30);
  });

  it('is clamped inside the viewport near the top / bottom (the value does not jump)', () => {
    const top = placeFader({ ...knob, top: 5 }, 0, 15, box, view);
    expect(top.top).toBe(8);
    expect(top.clamped).toBe(true);
    const bottom = placeFader({ ...knob, top: 780 }, 1, 790, box, view);
    expect(bottom.top).toBe(800 - 8 - 180);
    expect(bottom.clamped).toBe(true);
  });
});

describe('sideways speed', () => {
  it('right = a larger step, left = a smaller one, beyond the free zone', () => {
    expect(sidewaysY(0)).toBe(0);
    expect(sidewaysY(SIDEWAYS_FREE_PX)).toBe(0);
    expect(sidewaysY(-SIDEWAYS_FREE_PX)).toBe(0);
    expect(sidewaysY(SIDEWAYS_FREE_PX + 40)).toBe(-40);
    expect(sidewaysY(-SIDEWAYS_FREE_PX - 40)).toBe(40);
    const right = speedAt(newSpeedState(0), sidewaysY(150), 0, false).exp;
    const left = speedAt(newSpeedState(0), sidewaysY(-150), 0, false).exp;
    expect(right).toBeGreaterThan(0);
    expect(left).toBeLessThan(0);
  });
});

describe('the speed dial inside the circle', () => {
  it('the arc’s bottom gap is the 90° around 6 o’clock', () => {
    expect(dialTicks(0).filter((t) => !inArcGap(t))).toEqual([
      0, 30, 60, 90, 120, 240, 270, 300, 330,
    ]);
    expect(inArcGap(135)).toBe(false);
    expect(inArcGap(-150)).toBe(true);
  });

  it('x1: a clock’s 12 ticks from 12 o’clock, not turning with the value', () => {
    const t = dialTicks(0);
    expect(t).toHaveLength(12);
    expect(t[0]).toBe(0);
    expect(t[1]).toBeCloseTo(30);
  });

  it('a larger step draws more ticks, a smaller one fewer, within 5..18', () => {
    expect(dialTicks(1).length).toBeGreaterThan(12);
    expect(dialTicks(-1).length).toBeLessThan(12);
    expect(dialTicks(2)).toHaveLength(18);
    expect(dialTicks(99)).toHaveLength(18);
    expect(dialTicks(-2)).toHaveLength(5);
    expect(dialTicks(-99)).toHaveLength(5);
  });
});

describe('the speed gauge in the bottom gap', () => {
  it('x1 at the bottom, faster to the right (smaller angle), finer to the left', () => {
    expect(gapGaugeAngle(0)).toBe(180);
    expect(gapGaugeAngle(1)).toBeLessThan(180);
    expect(gapGaugeAngle(-1)).toBeGreaterThan(180);
    expect(gapGaugeAngle(99)).toBe(GAP_GAUGE_FAST);
    expect(gapGaugeAngle(-99)).toBe(GAP_GAUGE_SLOW);
  });
});

describe('enlarged knob', () => {
  const view = { width: 1000, height: 800 };

  it('the diameter is a little larger: ~2x a row knob and 1.5x the 32 px knob', () => {
    expect(zoomDiameter(18)).toBe(40);
    expect(zoomDiameter(24)).toBe(40);
    expect(zoomDiameter(32)).toBe(48);
  });

  it('is centred on the knob, scaling from the knob size around its centre', () => {
    const z = placeZoom({ left: 100, top: 300, width: 24, height: 24 }, view);
    expect(z).toMatchObject({ left: 92, top: 292, size: 40, originX: 20, originY: 20 });
    expect(z.scale).toBeCloseTo(24 / 40);
    expect(z.numSide).toBe('below');
  });

  it('puts the number above when the bottom edge leaves no room for it', () => {
    expect(placeZoom({ left: 100, top: 760, width: 18, height: 18 }, view).numSide).toBe('above');
    expect(placeZoom({ left: 100, top: 700, width: 18, height: 18 }, view).numSide).toBe('below');
  });

  it('beside: the number on the right, on the left when the right edge leaves no room', () => {
    const at = (left: number) =>
      placeZoom({ left, top: 300, width: 18, height: 18 }, view, 'beside').numSide;
    expect(at(940)).toBe('left');
    expect(at(900)).toBe('right');
  });

  it('is shifted (not flipped) inside the viewport, the origin following the knob', () => {
    const z = placeZoom({ left: 0, top: 0, width: 18, height: 18 }, view);
    expect(z.left).toBe(4);
    expect(z.top).toBe(4);
    expect(z.originX).toBe(9 - 4);
    const r = placeZoom({ left: 990, top: 790, width: 32, height: 32 }, view);
    expect(r.left).toBe(1000 - 4 - 48);
    expect(r.top).toBe(800 - 4 - 48);
    expect(r.left + r.originX).toBe(1006);
  });

  it('opens after 3 px of travel or a hold, not on a quick click', () => {
    expect(pressOpens(0, 40)).toBe(false);
    expect(pressOpens(2.9, 100)).toBe(false);
    expect(pressOpens(3, 0)).toBe(true);
    expect(pressOpens(0, KNOB_PRESS_HOLD_MS)).toBe(true);
  });
});

describe('ruler ticks', () => {
  const rPx = (d: number) => (KNOB_RING_R / 100) * d;

  it('spaces the ring ticks about the given gap apart on screen, at least 3', () => {
    const d = 32;
    const ticks = ringTicks(0, 8, d);
    const n = Math.round((2 * Math.PI * rPx(d)) / 8);
    expect(ticks).toHaveLength(n);
    expect(ticks[0]).toBe(0);
    expect(ticks[1]).toBeCloseTo(360 / n);
    // denser when faster (a smaller gap), never fewer than 3
    expect(ringTicks(0, 3, d).length).toBeGreaterThan(n);
    expect(ringTicks(0, 32, 18)).toHaveLength(3);
  });

  it('turns with the travel: up (positive) = clockwise, a full step wraps', () => {
    const d = 32;
    const step = 360 / ringTicks(0, 8, d).length;
    // one px of travel turns the ring by 1 / r radians
    const onePx = 180 / Math.PI / rPx(d);
    expect(ringTicks(1, 8, d)[0]).toBeCloseTo(onePx);
    expect(ringTicks(-1, 8, d)[0]).toBeCloseTo(step - onePx);
    const fullStepPx = (step * Math.PI * rPx(d)) / 180;
    expect(ringTicks(fullStepPx, 8, d)[0]).toBeCloseTo(0, 4);
    for (const a of ringTicks(123.4, 5, 18)) {
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(360);
    }
  });

  it('puts a snap tick at each 0.1 from the start of the arc to its end', () => {
    const a = snapTickAngles();
    expect(a).toHaveLength(11);
    expect(a[0]).toBe(valueToAngle(0));
    expect(a[10]).toBe(valueToAngle(1));
    expect(a[5]).toBeCloseTo(0);
  });
});

describe('the large arc (F)', () => {
  it('a step up in size, placed centred on the knob', () => {
    expect(ringDiameter(18)).toBe(72);
    expect(ringDiameter(32)).toBe(96);
    const z = placeZoom(
      { left: 100, top: 300, width: 18, height: 18 },
      { width: 1000, height: 800 },
      'below',
      72,
    );
    expect(z).toMatchObject({ left: 73, top: 273, size: 72 });
  });
});
