import { expect, it } from 'vitest';
import { axisAt, scaleLocked, specAt, vectorPosition, withComponent } from './vector-model';

it('vectorPosition joins the fields: start, mid, end', () => {
  expect([0, 1, 2].map((i) => vectorPosition(i, 3))).toEqual(['start', 'mid', 'end']);
  expect([0, 1].map((i) => vectorPosition(i, 2))).toEqual(['start', 'end']);
  expect(vectorPosition(0, 1)).toBe('single');
});

it('specAt: one spec for all, or one per component with the last repeating', () => {
  const a = { step: 1, snap: 1, precision: 0 };
  const b = { step: 0.1, snap: 1, precision: 1 };
  expect(specAt(a, 3)).toBe(a);
  expect(specAt([a, b], 0)).toBe(a);
  expect(specAt([a, b], 3)).toBe(b);
});

it('withComponent copies the vector with one component set', () => {
  const v = [1, 2, 3];
  expect(withComponent(v, 1, 9)).toEqual([1, 9, 3]);
  expect(v).toEqual([1, 2, 3]);
});

it('axisAt: the owner’s glyphs, else X Y Z W', () => {
  expect([0, 1, 2, 3].map((i) => axisAt(undefined, i))).toEqual(['X', 'Y', 'Z', 'W']);
  expect(axisAt(['U', 'V'], 1)).toBe('V');
});

it('scaleLocked keeps the ratio of the base: x 0.1 → 0.3 takes y 0.2 → 0.6', () => {
  expect(scaleLocked([0.1, 0.2, 0.4], 0, 0.3)).toEqual([0.3, 0.6, 1.2]);
  expect(scaleLocked([0.1, 0.2], 1, -0.4)).toEqual([-0.2, -0.4]);
});

it('scaleLocked from the base: through 0 and back keeps the ratio', () => {
  const base = [1, 2, 3];
  expect(scaleLocked(base, 0, 0)).toEqual([0, 0, 0]);
  expect(scaleLocked(base, 0, 2)).toEqual([2, 4, 6]);
});

it('scaleLocked: a base of 0 in the moved component changes only it; clamp holds the others', () => {
  expect(scaleLocked([0, 2], 0, 1)).toEqual([1, 2]);
  expect(scaleLocked([1, 2], 0, 3, (_j, x) => Math.min(x, 5))).toEqual([3, 5]);
});
