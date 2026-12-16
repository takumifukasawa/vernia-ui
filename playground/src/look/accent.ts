/**
 * The accent of the Look bar is any colour (a colour input); the theme derives the shades every
 * accent-coloured part reads (On / selected / primary fill and its text, focus ring, value bar,
 * dragging bar, value line, drag ticks, speed gauge) and keeps the status colours (error / warning
 * / success) away from an accent of a close hue. "Muted" passes this share of the accent's chroma
 * (same hue and lightness).
 */
export const MUTED_CHROMA = 0.5;
