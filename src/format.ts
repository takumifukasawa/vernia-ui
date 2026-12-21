/** Small helpers shared by the inputs: number display, hex colour parsing and the drag threshold. */

/** A press that moves less than this (px) before release is a click, not a drag. */
export const SCRUB_THRESHOLD_PX = 3;

/** `v` with at most `precision` decimals, trailing zeros dropped ("1.50" -> "1.5", "-0" -> "0"). */
export function formatNumber(v: number, precision: number, fixed = false): string {
  const s = v.toFixed(precision);
  const t = fixed || !s.includes('.') ? s : s.replace(/0+$/, '').replace(/\.$/, '');
  return /^-0(\.0*)?$/.test(t) ? t.slice(1) : t;
}

/** "#rgb" / "#rrggbb" (the # optional, any case) as lower-case "#rrggbb", or null. */
export function parseHexColor(text: string): string | null {
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(text.trim());
  if (!m) return null;
  const h = m[1]!.toLowerCase();
  return `#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`;
}
