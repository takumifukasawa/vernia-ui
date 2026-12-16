/**
 * The accent presets of the Look bar. The Look bar passes the preset's colour to the theme
 * (look.ts lookToTheme), which derives the shades every accent-coloured part reads (On / selected
 * / primary fill and its text, focus ring, value bar, dragging bar, value line, drag ticks, speed
 * gauge) and keeps the status colours (error / warning / success) away from an accent of a close
 * hue. "Muted" passes half of the accent's chroma (same hue and lightness).
 */
import { DEFAULT_THEME } from 'vernia-ui';

export type AccentId = 'violet' | 'blue' | 'rose' | 'amber' | 'teal' | 'purple' | 'mono';

export const ACCENTS: readonly { id: AccentId; label: string; hex: string }[] = [
  { id: 'violet', label: 'Violet (default)', hex: DEFAULT_THEME.accent },
  { id: 'blue', label: 'Blue', hex: '#0090ff' },
  { id: 'rose', label: 'Rose', hex: '#c85168' },
  { id: 'amber', label: 'Amber', hex: '#f5a524' },
  { id: 'teal', label: 'Teal', hex: '#12a594' },
  { id: 'purple', label: 'Purple', hex: '#8e4ec6' },
  { id: 'mono', label: 'Mono (no hue)', hex: '#d4d4d8' },
];

export const DEFAULT_ACCENT: AccentId = 'violet';

/** muted: same hue and lightness, this share of the chroma */
export const MUTED_CHROMA = 0.5;

export const accentHex = (id: AccentId): string =>
  (ACCENTS.find((a) => a.id === id) ?? ACCENTS[0]!).hex;
