// The accent is any colour: its shades come from the theme (its own tests cover the contrast
// roles), so this checks sample accents around the hue circle on each tone of the Look bar.
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, contrast, hueDistance, oklchOf, themeColors } from 'vernia-ui';
import { DEFAULT_LOOK, lookToTheme } from './look';
import { TONES } from './tone';

const SAMPLES = [
  DEFAULT_THEME.accent,
  '#8b7cf6',
  '#0090ff',
  '#c85168',
  '#f5a524',
  '#12a594',
  '#8e4ec6',
  '#d4d4d8',
];
const colors = (accent: string, muted: boolean, tone = DEFAULT_LOOK.tone) =>
  themeColors(lookToTheme({ ...DEFAULT_LOOK, accent, muted, tone }));

describe('accent', () => {
  it.each(
    TONES.flatMap((t) =>
      SAMPLES.flatMap((hex) => [[t.id, hex, false] as const, [t.id, hex, true] as const]),
    ),
  )('on the %s greys, %s (muted %s) keeps the contrast roles', (tone, hex, muted) => {
    const field = TONES.find((t) => t.id === tone)!.input;
    const t = colors(hex, muted, tone).accent;
    expect(contrast(t.fill, t.fillFg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.soft, field)).toBeGreaterThan(1.22);
    expect(contrast(t.soft, field)).toBeLessThan(1.45);
    expect(contrast(t.softActive, field)).toBeGreaterThan(contrast(t.soft, field));
    expect(contrast(t.line, field)).toBeGreaterThan(6);
  });

  it('a grey accent has no hue and shows selection with a light grey and dark text', () => {
    const t = colors('#d4d4d8', false).accent;
    expect(t.fill).toBe('#d4d4d8');
    expect(t.fillFg).toBe('#111113');
    expect(oklchOf(t.soft).c).toBeLessThan(0.02);
  });

  it('muted keeps the hue and lowers the chroma', () => {
    for (const hex of SAMPLES.filter((h) => oklchOf(h).c > 0.02)) {
      const a = oklchOf(colors(hex, false).accent.fill);
      const m = oklchOf(colors(hex, true).accent.fill);
      expect(m.c).toBeLessThan(a.c * 0.75);
      expect(hueDistance(a.h, m.h)).toBeLessThan(8);
    }
  });

  it('the invalid colour moves away from a red accent and stays put otherwise', () => {
    expect(colors('#0090ff', false).error).toBe(DEFAULT_LOOK.invalid);
    const rose = colors('#c85168', false);
    expect(hueDistance(oklchOf(rose.accent.fill).h, oklchOf(rose.error).h)).toBeGreaterThanOrEqual(
      30,
    );
  });
});
