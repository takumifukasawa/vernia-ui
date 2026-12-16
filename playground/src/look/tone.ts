/**
 * The greys of the Look bar (panel, value field, button). "dark" is the theme's default (field
 * lighter than the panel); "inset" draws the field darker than the panel. A tone becomes the
 * greys of the theme (look.ts lookToTheme).
 */
import { DEFAULT_THEME } from 'vernia-ui';

export type ToneId = 'dark' | 'inset';

export type Tone = {
  id: ToneId;
  label: string;
  /** pane background */
  panel: string;
  /** value field (text, number field); the accent shades are measured against it */
  input: string;
  inputHover: string;
  /** button and switch track */
  control: string;
  controlHover: string;
};

const G = DEFAULT_THEME.greys;

export const TONES: readonly Tone[] = [
  {
    id: 'dark',
    label: 'Dark panel, lighter fields (default)',
    panel: G.panel,
    input: G.input,
    inputHover: G.inputHover,
    control: G.control,
    controlHover: G.controlHover,
  },
  {
    id: 'inset',
    label: 'Lighter panel, darker fields',
    panel: '#2b2d31',
    input: '#1a1b1e',
    inputHover: '#202124',
    control: '#3b3f45',
    controlHover: '#44484f',
  },
];

export const DEFAULT_TONE: ToneId = 'dark';

export const toneOf = (id: ToneId): Tone => TONES.find((t) => t.id === id) ?? TONES[0]!;
