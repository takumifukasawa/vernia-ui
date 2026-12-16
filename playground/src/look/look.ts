/**
 * The Look bar's model. A look is the type face, text size, button weight, control box size,
 * greys, On style, accent colour and invalid colour of the playground; it becomes a theme (`lookToTheme`) written
 * on <html> as the theme's `--vn-*` variables. The selection lives in the URL hash so a look can be
 * reloaded or shared. The faces are bundled (@fontsource packages); nothing loads from the network.
 */
import {
  DEFAULT_THEME,
  applyTheme,
  createTheme,
  parseHexColor,
  themeToCssVars,
  type OnStyle,
  type Theme,
} from 'vernia-ui';
import { MUTED_CHROMA } from './accent';
import { DEFAULT_TONE, TONES, toneOf, type ToneId } from './tone';

export type LookFont = 'geist' | 'inter' | 'system';

/** how On / selected states and value bars are drawn (the theme's `onStyle`) */
export type LookStyle = OnStyle;
export const LOOK_STYLES: readonly { id: LookStyle; label: string }[] = [
  { id: 'soft', label: 'Soft (round switch, value line)' },
  { id: 'flat', label: 'Flat (square switch, no value line)' },
];

/** the numeric fields of a look */
export type NumericKey = 'size' | 'weight' | 'height' | 'pad' | 'radius';

/** the face and box of a look (what a preset sets) */
export type LookShape = {
  font: LookFont;
  /** UI text size, px */
  size: number;
  /** weight of buttons, chips and tabs */
  weight: number;
  /** control height, px */
  height: number;
  /** horizontal padding of buttons and chips, px */
  pad: number;
  /** control corner radius, px */
  radius: number;
  /** panel / field / button greys */
  tone: ToneId;
  /** On / value bar drawing */
  style: LookStyle;
};

/** the shape plus the colours; a preset keeps the colours the user picked */
export type Look = LookShape & {
  /** accent colour, "#rrggbb" */
  accent: string;
  /** same hue, lower chroma (any accent) */
  muted: boolean;
  /** the invalid ring and error colour (the theme's `status.error`), "#rrggbb" */
  invalid: string;
};

export type LookPreset = { name: string; look: LookShape };

/** the Japanese and OS faces after the chosen Latin face */
const FONT_TAIL =
  "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Meiryo', sans-serif";

export const LOOK_FONTS: readonly { id: LookFont; label: string; stack: string }[] = [
  { id: 'geist', label: 'Geist', stack: `'Geist', ${FONT_TAIL}` },
  { id: 'inter', label: 'Inter', stack: `'Inter', ${FONT_TAIL}` },
  {
    id: 'system',
    label: 'system-ui',
    stack: `system-ui, -apple-system, 'Segoe UI', ${FONT_TAIL}`,
  },
];

/** the range of each numeric field (the Look bar's fields and the hash accept whole numbers in
 * it) and the step its snap goes by */
export const LOOK_RANGES = {
  size: { min: 9, max: 16, snap: 1 },
  weight: { min: 100, max: 900, snap: 100 },
  height: { min: 16, max: 40, snap: 1 },
  pad: { min: 0, max: 24, snap: 1 },
  radius: { min: 0, max: 12, snap: 1 },
} as const satisfies Record<NumericKey, { min: number; max: number; snap: number }>;

/** the sizes with a measured optical offset (OPTICAL_Y); other sizes use 2 px */
export const MEASURED_SIZES = [11, 12] as const;

/** the library's default theme as a look */
export const DEFAULT_SHAPE: LookShape = {
  font: 'geist',
  size: 11,
  weight: 400,
  height: 18,
  pad: 8,
  radius: 3,
  tone: DEFAULT_TONE,
  style: 'soft',
};

export const DEFAULT_LOOK: Look = {
  ...DEFAULT_SHAPE,
  accent: DEFAULT_THEME.accent,
  muted: false,
  invalid: DEFAULT_THEME.status.error,
};

export const LOOK_PRESETS: readonly LookPreset[] = [
  { name: 'Default', look: DEFAULT_SHAPE },
  {
    name: 'Roomy',
    look: { ...DEFAULT_SHAPE, font: 'inter', size: 12, weight: 500, height: 24, radius: 4 },
  },
  {
    name: 'Dense',
    look: { ...DEFAULT_SHAPE, font: 'system', height: 20, pad: 6, radius: 2 },
  },
  {
    name: 'Compact flat',
    look: {
      ...DEFAULT_SHAPE,
      font: 'inter',
      height: 16,
      pad: 4,
      radius: 0,
      tone: 'inset',
      style: 'flat',
    },
  },
];

const SHAPE_KEYS: readonly (keyof LookShape)[] = [
  'font',
  'size',
  'weight',
  'height',
  'pad',
  'radius',
  'tone',
  'style',
];
const LOOK_KEYS: readonly (keyof Look)[] = [...SHAPE_KEYS, 'accent', 'muted', 'invalid'];
/** hash key per field (h for height keeps the hash short) */
const HASH_KEY: Record<keyof Look, string> = {
  font: 'font',
  size: 'size',
  weight: 'weight',
  height: 'h',
  pad: 'pad',
  radius: 'radius',
  tone: 'tone',
  style: 'style',
  accent: 'accent',
  muted: 'muted',
  invalid: 'invalid',
};

/** the preset whose shape matches (the colours do not take part) */
export function findPreset(look: Look): LookPreset | undefined {
  return LOOK_PRESETS.find((p) => SHAPE_KEYS.every((k) => p.look[k] === look[k]));
}

/** the look after picking a preset: its shape, the user's colours */
export function applyPreset(look: Look, preset: LookPreset): Look {
  return { ...look, ...preset.look };
}

export function lookToHash(look: Look): string {
  return `#${LOOK_KEYS.map((k) => {
    const v = look[k];
    // a colour without its "#", which would start a new fragment
    const text =
      typeof v === 'boolean' ? Number(v) : typeof v === 'string' ? v.replace('#', '') : v;
    return `${HASH_KEY[k]}=${text}`;
  }).join('&')}`;
}

/** reads a look from a URL hash; a missing or unknown value keeps the default (whole numbers in a
 * range are accepted for the numeric fields, so an off-list value survives) */
export function lookFromHash(hash: string): Look {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const look: Look = { ...DEFAULT_LOOK };
  const font = params.get(HASH_KEY.font);
  if (LOOK_FONTS.some((f) => f.id === font)) look.font = font as LookFont;
  const colour = (key: 'accent' | 'invalid'): string | undefined => {
    const raw = params.get(HASH_KEY[key]);
    return raw === null || !/^[0-9a-f]{6}$/i.test(raw)
      ? undefined
      : (parseHexColor(raw) ?? undefined);
  };
  look.accent = colour('accent') ?? look.accent;
  look.invalid = colour('invalid') ?? look.invalid;
  look.muted = params.get(HASH_KEY.muted) === '1';
  const tone = params.get(HASH_KEY.tone);
  if (TONES.some((t) => t.id === tone)) look.tone = tone as ToneId;
  const style = params.get(HASH_KEY.style);
  if (LOOK_STYLES.some((s) => s.id === style)) look.style = style as LookStyle;
  const num = (key: NumericKey): number | undefined => {
    const raw = params.get(HASH_KEY[key]);
    if (raw === null || !/^\d+$/.test(raw)) return undefined;
    const n = Number(raw);
    const { min, max } = LOOK_RANGES[key];
    return n >= min && n <= max ? n : undefined;
  };
  look.size = num('size') ?? look.size;
  look.weight = num('weight') ?? look.weight;
  look.height = num('height') ?? look.height;
  look.pad = num('pad') ?? look.pad;
  look.radius = num('radius') ?? look.radius;
  return look;
}

/**
 * Optical vertical centring (the theme's `opticalY`): one top padding that moves the centred text
 * down by half of it. The cap-height centre of these faces sits within a fraction of a pixel of
 * the line centre, so what is left is how the baseline rounds; that depends on the face and the
 * text size, not on the control height. Values picked from headless measurements of every
 * face x size x height: each keeps the offset within half a pixel in fields, buttons and tabs.
 */
export const OPTICAL_Y: Record<LookFont, Record<number, number>> = {
  geist: { 11: 2, 12: 1 },
  inter: { 11: 2, 12: 2 },
  system: { 11: 0, 12: 1 },
};

/** never more than the room the tight line (1.2) leaves in the box: a 12 px line in a 16 px box
 * has 1 px left */
export function opticalY(look: LookShape): number {
  const room = look.height - Math.ceil(look.size * 1.2);
  return Math.min(OPTICAL_Y[look.font][look.size] ?? 2, Math.max(0, room));
}

/** The theme of a look: its face, box sizes, greys, On style, accent and invalid colour. */
export function lookToTheme(look: Look): Theme {
  const font = LOOK_FONTS.find((f) => f.id === look.font) ?? LOOK_FONTS[0]!;
  const tone = toneOf(look.tone);
  return createTheme({
    font: { family: font.stack, size: look.size, weight: look.weight },
    controlHeight: look.height,
    padding: look.pad,
    radius: look.radius,
    opticalY: opticalY(look),
    onStyle: look.style,
    greys: {
      panel: tone.panel,
      input: tone.input,
      inputHover: tone.inputHover,
      control: tone.control,
      controlHover: tone.controlHover,
    },
    accent: look.accent,
    accentChroma: look.muted ? MUTED_CHROMA : 1,
    status: { error: look.invalid },
  });
}

/** every variable a look writes */
export function lookCssVars(look: Look): Record<string, string> {
  return themeToCssVars(lookToTheme(look));
}

/** writes the look on an element (<html> in the page) */
export function applyLook(el: HTMLElement, look: Look): void {
  applyTheme(el, lookToTheme(look));
}
