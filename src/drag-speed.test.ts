import { describe, expect, it } from 'vitest';
import {
  dragExp,
  dyForSpeedExp,
  gaugePos,
  newSpeedState,
  rebasesVertical,
  SPEED_DEAD_PX,
  SPEED_MAX_EXP,
  SPEED_DECADE_PX,
  speedAt,
  speedExp,
  speedFactor,
  tickGap,
} from './drag-speed';

describe('drag speed (continuous)', () => {
  it('a horizontal drag stays x1 inside the dead zone', () => {
    expect(speedExp(0, {})).toBe(0);
    expect(speedExp(SPEED_DEAD_PX, {})).toBe(0);
    expect(speedExp(-SPEED_DEAD_PX, {})).toBe(0);
    expect(speedFactor(3, {})).toBe(1);
  });
  it('one decade per SPEED_DECADE_PX beyond the dead zone: up faster, down slower', () => {
    expect(SPEED_DECADE_PX).toBe(40);
    expect(speedFactor(-(SPEED_DEAD_PX + 40), {})).toBeCloseTo(10);
    expect(speedFactor(SPEED_DEAD_PX + 40, {})).toBeCloseTo(0.1);
    expect(speedFactor(-(SPEED_DEAD_PX + 20), {})).toBeCloseTo(Math.sqrt(10));
    // continuous: a pixel more changes the speed a little, not by a step
    const a = speedFactor(-(SPEED_DEAD_PX + 30), {});
    const b = speedFactor(-(SPEED_DEAD_PX + 31), {});
    expect(b / a).toBeCloseTo(10 ** (1 / 40));
  });
  it('clamps to x0.01..x100', () => {
    expect(speedFactor(-1000, {})).toBeCloseTo(100);
    expect(speedFactor(1000, {})).toBeCloseTo(0.01);
  });
  it('Shift x10 / Alt x0.1 multiply on top', () => {
    expect(speedFactor(0, { shift: true })).toBeCloseTo(10);
    expect(speedFactor(0, { alt: true })).toBeCloseTo(0.1);
    expect(speedFactor(-1000, { shift: true })).toBeCloseTo(1000);
    expect(speedFactor(SPEED_DEAD_PX + 40, { alt: true })).toBeCloseTo(0.01);
  });
  it('the tick spacing follows the factor (8 px at x1, halves per decade faster) within 3..32 px', () => {
    expect(tickGap(0)).toBe(8);
    expect(tickGap(1)).toBeCloseTo(4);
    expect(tickGap(-1)).toBeCloseTo(16);
    expect(tickGap(-0.5)).toBeCloseTo(8 * Math.SQRT2);
    expect(tickGap(5)).toBe(3);
    expect(tickGap(-5)).toBe(32);
  });
  it('the gauge position: centre = x1, top = x100, bottom = x0.01', () => {
    expect(gaugePos(0)).toBe(0.5);
    expect(gaugePos(2)).toBe(0);
    expect(gaugePos(-2)).toBe(1);
    expect(gaugePos(1)).toBe(0.25);
    expect(gaugePos(4)).toBe(0);
  });
});

describe('scale keys fix the speed', () => {
  it('Control / Alt set the largest / smallest step (the range ends), whatever the height', () => {
    for (const dy of [-300, -50, 0, 12, 300]) {
      expect(dragExp(dy, 1)).toBe(SPEED_MAX_EXP);
      expect(dragExp(dy, -1)).toBe(-SPEED_MAX_EXP);
    }
    // the same as the pointer's farthest reach
    expect(dragExp(1, 1)).toBe(speedExp(-1000, {}));
    expect(dragExp(1, -1)).toBe(speedExp(1000, {}));
  });
  it('without a key it is the vertical rule', () => {
    expect(dragExp(-(SPEED_DEAD_PX + 40), 0)).toBeCloseTo(1);
    expect(dragExp(0, 0)).toBe(0);
  });
  it('releasing a key re-bases the vertical origin (x1 at the release point)', () => {
    expect(rebasesVertical(1, 0)).toBe(true);
    expect(rebasesVertical(-1, 0)).toBe(true);
    expect(rebasesVertical(0, 1)).toBe(false);
    expect(rebasesVertical(0, 0)).toBe(false);
    // y0 = pointer y at release: the offset from there is 0, so the speed is x1
    const y0 = 500;
    const y = 380;
    expect(dragExp(y - y0, 0)).toBeGreaterThan(0.5);
    expect(dragExp(y - y, 0)).toBe(0);
  });
});

describe('Shift (freeze) holds the vertical speed', () => {
  const y0 = 500;
  it('dyForSpeedExp inverts the vertical rule', () => {
    for (const e of [-2, -1.3, 0, 0.7, 2]) expect(speedExp(dyForSpeedExp(e), {})).toBeCloseTo(e);
  });
  it('Ctrl down freezes the speed and ignores further vertical movement', () => {
    let st = newSpeedState(y0);
    const r1 = speedAt(st, y0 + dyForSpeedExp(0.5), 0, false);
    expect(r1.exp).toBeCloseTo(0.5);
    st = r1.st;
    const r2 = speedAt(st, y0 + dyForSpeedExp(0.5), 0, true);
    expect(r2.frozen).toBe(true);
    const r3 = speedAt(r2.st, y0 + 300, 0, true);
    expect(r3.exp).toBeCloseTo(0.5);
    const r4 = speedAt(r3.st, y0 - 300, 0, true);
    expect(r4.exp).toBeCloseTo(0.5);
  });
  it('Control / Alt still set the range ends while frozen; their release goes back to it', () => {
    const f = speedAt(newSpeedState(y0), y0 + dyForSpeedExp(0.5), 0, true);
    const up = speedAt(f.st, y0, 1, true);
    expect(up.exp).toBe(SPEED_MAX_EXP);
    expect(speedAt(f.st, y0, -1, true).exp).toBe(-SPEED_MAX_EXP);
    expect(speedAt(up.st, y0, 0, true).exp).toBeCloseTo(0.5);
  });
  it('release re-bases at the pointer: the speed continues from the frozen value', () => {
    const f = speedAt(newSpeedState(y0), y0 + dyForSpeedExp(0.5), 0, true);
    const away = speedAt(f.st, y0 - 250, 0, true);
    const rel = speedAt(away.st, y0 - 250, 0, false);
    expect(rel.frozen).toBe(false);
    expect(rel.exp).toBeCloseTo(0.5);
    // moving on from there follows the vertical rule relative to the new origin
    expect(speedAt(rel.st, y0 - 250 - SPEED_DECADE_PX, 0, false).exp).toBeCloseTo(1.5);
  });
  it('not frozen: a scale key alone is the range end, release re-bases to x1', () => {
    const a = speedAt(newSpeedState(y0), y0 - 100, 1, false);
    expect(a.exp).toBe(SPEED_MAX_EXP);
    const b = speedAt(a.st, y0 - 100, 0, false);
    expect(b.exp).toBe(0);
  });
});
