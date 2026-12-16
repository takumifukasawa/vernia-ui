// The Look bar's model (presets, URL hash, theme variables).
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, themeToCssVars } from 'vernia-ui';
import {
  DEFAULT_LOOK,
  LOOK_FONTS,
  MEASURED_SIZES,
  LOOK_PRESETS,
  OPTICAL_Y,
  applyPreset,
  findPreset,
  lookCssVars,
  lookFromHash,
  lookToHash,
  opticalY,
  type Look,
} from './look';

describe('look model', () => {
  it('the default is the library default theme', () => {
    expect(DEFAULT_LOOK).toEqual({
      font: 'geist',
      size: 11,
      weight: 400,
      height: 18,
      pad: 8,
      radius: 3,
      tone: 'dark',
      style: 'soft',
      accent: DEFAULT_THEME.accent,
      muted: false,
      invalid: DEFAULT_THEME.status.error,
    });
    expect(findPreset(DEFAULT_LOOK)?.name).toBe('Default');
    // the same theme, but for the face's fallback list
    const { '--vn-font': face, ...rest } = lookCssVars(DEFAULT_LOOK);
    const { '--vn-font': libFace, ...libRest } = themeToCssVars(DEFAULT_THEME);
    expect(rest).toEqual(libRest);
    expect(face!.split(',')[0]).toBe(libFace!.split(',')[0]);
  });

  it('every preset is a different shape', () => {
    const keys = LOOK_PRESETS.map((p) => JSON.stringify(p.look));
    expect(new Set(keys).size).toBe(LOOK_PRESETS.length);
    for (const p of LOOK_PRESETS) expect(findPreset(applyPreset(DEFAULT_LOOK, p))).toBe(p);
  });

  it('applying a preset keeps the user accent', () => {
    const rose: Look = { ...DEFAULT_LOOK, accent: '#c85168', muted: true, invalid: '#e5484d' };
    const compact = LOOK_PRESETS.find((p) => p.name === 'Compact flat')!;
    expect(applyPreset(rose, compact)).toEqual({ ...rose, ...compact.look });
  });

  it('round-trips through the URL hash', () => {
    for (const p of LOOK_PRESETS) {
      const look = applyPreset(DEFAULT_LOOK, p);
      expect(lookFromHash(lookToHash(look))).toEqual(look);
    }
    expect(lookToHash(DEFAULT_LOOK)).toBe(
      '#font=geist&size=11&weight=400&h=18&pad=8&radius=3&tone=dark&style=soft&accent=fa934e&muted=0&invalid=ff6369',
    );
    const rose: Look = { ...DEFAULT_LOOK, accent: '#c85168', muted: true, invalid: '#e5484d' };
    expect(lookFromHash(lookToHash(rose))).toEqual(rose);
  });

  it('a preset matches by shape only: the accent does not make the look "Custom"', () => {
    const mono: Look = { ...DEFAULT_LOOK, accent: '#d4d4d8', muted: true, invalid: '#ff00aa' };
    expect(findPreset(mono)?.name).toBe('Default');
  });

  it('ignores unknown or missing hash values (an anchor such as #inputs keeps the default)', () => {
    expect(lookFromHash('#inputs')).toEqual(DEFAULT_LOOK);
    expect(
      lookFromHash('#font=comic&size=99&h=20&accent=pink&invalid=12345&tone=grey&style=puffy'),
    ).toEqual({
      ...DEFAULT_LOOK,
      height: 20,
    });
  });

  it('turns a look into the theme variables', () => {
    const vars = lookCssVars({
      ...DEFAULT_LOOK,
      ...LOOK_PRESETS.find((p) => p.name === 'Dense')!.look,
      accent: '#0090ff',
      invalid: '#e5484d',
    });
    expect(vars['--vn-control-height']).toBe('20px');
    expect(vars['--vn-font-size']).toBe('11px');
    expect(vars['--vn-padding']).toBe('6px');
    expect(vars['--vn-radius']).toBe('2px');
    expect(vars['--vn-font']).toContain('system-ui');
    expect(vars['--vn-optical-y']).toBe('0px');
    expect(vars['--vn-accent']).toBe('#0090ff');
    expect(vars['--vn-invalid']).toBe('#e5484d');
    expect(vars['--vn-panel']).toBe('#111113');
    expect(vars['--vn-flat']).toBe('0');
  });

  it('the compact flat look writes its greys and the flat On style', () => {
    const compact = LOOK_PRESETS.find((p) => p.name === 'Compact flat')!;
    const vars = lookCssVars(applyPreset(DEFAULT_LOOK, compact));
    expect(vars['--vn-control-height']).toBe('16px');
    expect(vars['--vn-radius']).toBe('0px');
    expect(vars['--vn-flat']).toBe('1');
    expect(vars['--vn-input']).toBe('#1a1b1e');
    // the accent shades are measured against this look's field
    expect(vars['--vn-accent-soft']).not.toBe(lookCssVars(DEFAULT_LOOK)['--vn-accent-soft']);
  });

  it('has optical offsets for every font and size', () => {
    for (const f of LOOK_FONTS)
      for (const size of MEASURED_SIZES) expect(OPTICAL_Y[f.id][size]).toBeTypeOf('number');
    // a 12 px line in a 16 px box leaves 1 px: the optical padding never takes more than that
    expect(opticalY({ ...DEFAULT_LOOK, font: 'inter', size: 12, height: 16 })).toBe(1);
    expect(opticalY({ ...DEFAULT_LOOK, font: 'inter', size: 12, height: 18 })).toBe(2);
    expect(opticalY(DEFAULT_LOOK)).toBe(DEFAULT_THEME.opticalY);
  });
});
