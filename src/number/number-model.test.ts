import { describe, expect, it } from 'vitest';
import {
  barGeometry,
  dragRate,
  numberDragValue,
  isLogScale,
  rangeFraction,
  valueAtFraction,
  valueAtX,
  evalExpression,
  pressMode,
  keyStepValue,
  navKeyValue,
  stepValue,
  type NumberSpec,
} from './number-model';

const unit: NumberSpec = { min: 0, max: 1, step: 0.01, snap: 0.1, precision: 2 };
const ev: NumberSpec = { min: -5, max: 5, step: 0.01, snap: 0.5, precision: 2 };
const free: NumberSpec = { step: 0.01, snap: 0.5, precision: 2 };
/** a colour temperature: 2000..50000 K on a log scale */
const kelvin = { min: 2000, max: 50000, step: 50, snap: 100, precision: 0, scale: 'log' } as const;

describe('barGeometry', () => {
  it('grows from 0 to the value', () => {
    expect(barGeometry(unit, 0.4)).toMatchObject({ valuePct: 40, left: 0, width: 40 });
  });
  it('a negative value grows left from 0 and shows the zero line', () => {
    const g = barGeometry(ev, -2);
    expect(g?.left).toBeCloseTo(30);
    expect(g?.width).toBeCloseTo(20);
    expect(g?.zeroPct).toBeCloseTo(50);
    expect(g?.showZero).toBe(true);
  });
  it('no bar without a range', () => {
    expect(barGeometry(free, 1)).toBeNull();
  });
});

describe('dragRate', () => {
  it('a bar field moves its range across its width at x1', () => {
    expect(dragRate(unit, 100, 1)).toBeCloseTo(0.01);
    expect(dragRate(unit, 100, 10)).toBeCloseTo(0.1);
    expect(dragRate(free, 100, 0.1)).toBeCloseTo(0.001);
  });
});

describe('pressMode', () => {
  it('near the value line is relative, away is absolute; no bar is relative', () => {
    expect(pressMode(unit, 0.5, 52, { left: 0, width: 100 })).toBe('relative');
    expect(pressMode(unit, 0.5, 90, { left: 0, width: 100 })).toBe('absolute');
    expect(pressMode(free, 0.5, 90, { left: 0, width: 100 })).toBe('relative');
  });
});

describe('stepValue', () => {
  it('steps and clamps', () => {
    expect(stepValue(unit, 0.995, 1)).toBe(1);
    expect(stepValue(free, 1, -1)).toBeCloseTo(0.9);
  });
});

describe('evalExpression', () => {
  it('reads arithmetic in x', () => {
    expect(evalExpression('x * 2 + 1', 3)).toBe(7);
    expect(evalExpression('-(x - 1) ^ 2', 3)).toBe(-4);
    expect(evalExpression('sqrt(16) + pi * 0', 0)).toBe(4);
    expect(evalExpression('max(x, 10) / 4', 2)).toBe(2.5);
    expect(evalExpression('1.5e1', 0)).toBe(15);
  });
  it('refuses what it cannot read', () => {
    expect(evalExpression('', 0)).toBeNull();
    expect(evalExpression('x +', 0)).toBeNull();
    expect(evalExpression('alert(1)', 0)).toBeNull();
    expect(evalExpression('1 / 0', 0)).toBeNull();
  });
});

describe('keyStepValue (focused ↑ ↓)', () => {
  it('step, snap (Shift) and fine (Alt)', () => {
    expect(keyStepValue(unit, 0.5, 1, 'step')).toBeCloseTo(0.51);
    expect(keyStepValue(unit, 0.5, 1, 'snap')).toBeCloseTo(0.6);
    expect(keyStepValue(unit, 0.5, -1, 'fine')).toBeCloseTo(0.499);
    expect(keyStepValue(free, 2, -1, 'snap')).toBeCloseTo(1.5);
    expect(keyStepValue(unit, 0.95, 1, 'snap')).toBe(1);
  });
});

describe('navKeyValue (Home / End / PageUp / PageDown)', () => {
  it('ends of the range and ten steps', () => {
    expect(navKeyValue(unit, 0.5, 'Home')).toBe(0);
    expect(navKeyValue(unit, 0.5, 'End')).toBe(1);
    expect(navKeyValue(unit, 0.5, 'PageUp')).toBeCloseTo(0.6);
    expect(navKeyValue(unit, 0.95, 'PageUp')).toBe(1);
    expect(navKeyValue(free, 2, 'PageDown')).toBeCloseTo(1);
  });
  it('a missing end and other keys give null', () => {
    expect(navKeyValue(free, 2, 'Home')).toBeNull();
    expect(navKeyValue(unit, 0.5, 'ArrowUp')).toBeNull();
  });
});

describe('log scale', () => {
  it('needs 0 < min < max; otherwise the field is linear', () => {
    expect(isLogScale(kelvin)).toBe(true);
    expect(isLogScale({ ...kelvin, min: 0 })).toBe(false);
    expect(isLogScale({ ...kelvin, min: -1 })).toBe(false);
    expect(isLogScale({ ...kelvin, max: undefined })).toBe(false);
    expect(isLogScale({ ...unit, scale: 'linear' })).toBe(false);
  });
  it('position <-> value round trip at min, max and the middle', () => {
    expect(rangeFraction(kelvin, 2000)).toBeCloseTo(0, 12);
    expect(rangeFraction(kelvin, 50000)).toBeCloseTo(1, 12);
    // the geometric mean of the ends is the middle
    expect(rangeFraction(kelvin, 10000)).toBeCloseTo(0.5, 12);
    expect(valueAtFraction(kelvin, 0)).toBeCloseTo(2000, 6);
    expect(valueAtFraction(kelvin, 1)).toBeCloseTo(50000, 6);
    expect(valueAtFraction(kelvin, 0.5)).toBeCloseTo(10000, 6);
    for (const v of [2000, 3200, 6500, 10000, 23456, 50000])
      expect(valueAtFraction(kelvin, rangeFraction(kelvin, v))).toBeCloseTo(v, 6);
  });
  it('the value line, the press and the seek follow the log position', () => {
    expect(barGeometry(kelvin, 10000)?.valuePct).toBeCloseTo(50);
    expect(barGeometry(kelvin, 2000)?.valuePct).toBe(0);
    expect(barGeometry(kelvin, 50000)?.valuePct).toBeCloseTo(100);
    expect(barGeometry(kelvin, 10000)?.showZero).toBe(false);
    const rect = { left: 0, width: 100 };
    expect(valueAtX(kelvin, 50, rect)).toBeCloseTo(10000, 6);
    expect(valueAtX(kelvin, -10, rect)).toBe(2000);
    expect(valueAtX(kelvin, 110, rect)).toBe(50000);
    // the line of 10000 is at x 50: a press at 54 grabs it, at 70 jumps
    expect(pressMode(kelvin, 10000, 54, rect)).toBe('relative');
    expect(pressMode(kelvin, 10000, 70, rect)).toBe('absolute');
  });
  it('drag rate: one field width at x1 crosses the whole range in log space', () => {
    expect(numberDragValue(kelvin, 2000, 100, 100, 1)).toBeCloseTo(50000, 6);
    expect(numberDragValue(kelvin, 2000, 50, 100, 1)).toBeCloseTo(10000, 6);
    expect(numberDragValue(kelvin, 10000, -50, 100, 1)).toBeCloseTo(2000, 6);
    // x10: a tenth of the width crosses the range; x0.1 moves a tenth as far in position
    expect(numberDragValue(kelvin, 2000, 10, 100, 10)).toBeCloseTo(50000, 6);
    expect(rangeFraction(kelvin, numberDragValue(kelvin, 10000, 10, 100, 0.1))).toBeCloseTo(
      0.51,
      9,
    );
    // clamped at both ends
    expect(numberDragValue(kelvin, 40000, 500, 100, 1)).toBe(50000);
    expect(numberDragValue(kelvin, 3000, -500, 100, 1)).toBe(2000);
  });
  it('small steps add up: a drag in 1 px moves reach the same value as one long move', () => {
    let v = 2000;
    for (let i = 0; i < 50; i++) v = numberDragValue(kelvin, v, 1, 100, 1);
    expect(v).toBeCloseTo(10000, 4);
    // even at x0.01 the running value moves (nothing is rounded in between)
    expect(numberDragValue(kelvin, 6500, 1, 100, 0.01)).toBeGreaterThan(6500);
  });
  it('falls back to linear when min is not above 0', () => {
    const lin = { ...kelvin, min: 0 };
    expect(rangeFraction(lin, 25000)).toBeCloseTo(0.5);
    expect(numberDragValue(lin, 0, 50, 100, 1)).toBeCloseTo(25000);
    expect(numberDragValue(unit, 0.5, 10, 100, 1)).toBeCloseTo(0.6);
  });
});
