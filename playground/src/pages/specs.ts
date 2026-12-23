/** The value specs and start values shared by the NumberField panel and the Guidelines sample. */
import type { FieldPosition, NumberSpec } from 'vernia-ui';

export const SPECS = {
  px: { step: 0.01, snap: 0.5, precision: 2 },
  py: { step: 0.01, snap: 0.5, precision: 2 },
  pz: { step: 0.01, snap: 0.5, precision: 2 },
  rx: { step: 1, snap: 15, precision: 0, unit: '°' },
  ry: { step: 1, snap: 15, precision: 0, unit: '°' },
  rz: { step: 1, snap: 15, precision: 0, unit: '°' },
  scale: { min: 0, step: 0.01, snap: 0.25, precision: 2, unit: '×' },
  rough: { min: 0, max: 1, step: 0.01, snap: 0.1, precision: 2 },
  metal: { min: 0, max: 1, step: 0.01, snap: 0.1, precision: 2 },
  exposure: { min: -5, max: 5, step: 0.01, snap: 0.5, precision: 2, unit: 'EV' },
  speed: { min: 0, max: 4, step: 0.01, snap: 0.25, precision: 2, unit: '×' },
  offset: { step: 0.01, snap: 0.5, precision: 2, unit: 's' },
  temp: { min: 2000, max: 50000, step: 50, snap: 100, precision: 0, unit: 'K', scale: 'log' },
  tint: { min: -150, max: 150, step: 1, snap: 5, precision: 0 },
  hue: { min: 0, max: 360, step: 1, snap: 15, precision: 0, unit: '°' },
  sat: { min: -100, max: 100, step: 1, snap: 5, precision: 0 },
  contrast: { min: -100, max: 100, step: 1, snap: 5, precision: 0 },
} satisfies Record<string, NumberSpec>;

export type SpecKey = keyof typeof SPECS;

export const START: Record<SpecKey, number> = {
  px: 0,
  py: 1.2,
  pz: -3.5,
  rx: 0,
  ry: 45,
  rz: 0,
  scale: 1,
  rough: 0.4,
  metal: 0.1,
  exposure: -0.5,
  speed: 1,
  offset: 0,
  temp: 5200,
  tint: 12,
  hue: 210,
  sat: -20,
  contrast: 15,
};

/** Colour ramps for the Develop section's `track` (min to max; the temperature ramp is laid along
 * its log position). */
export const TRACKS = {
  temp: 'linear-gradient(90deg, #3d6fe0, #9fb8f0 38%, #f2efe6 55%, #f5c069 75%, #e88a1f)',
  tint: 'linear-gradient(90deg, #3fae4a, #e9e9e4 50%, #c84bc4)',
  hue: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 85% 55%)`).join(', ')})`,
  sat: 'linear-gradient(90deg, #8a8a8a, #d9473f)',
} satisfies Partial<Record<SpecKey, string>>;

/** The double-click reset values of the Develop section. */
export const DEFAULTS: Partial<Record<SpecKey, number>> = {
  temp: 6500,
  tint: 0,
  hue: 210,
  sat: 0,
  contrast: 0,
};

export const AXES = ['X', 'Y', 'Z'] as const;

export const posOf = (i: number, n: number): FieldPosition =>
  n === 1 ? 'single' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'mid';
