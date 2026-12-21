/**
 * Attributes an owner puts on a part's real element (the button of a toggle, a choice of
 * Segmented): an `id` and any `data-*` (data-testid and the like). The part's own attributes win
 * over them.
 */
export type DataAttrs = { [k: `data-${string}`]: string | number | boolean | undefined };
export type ElementAttrs = DataAttrs & { id?: string };

/** the `id` and `data-*` entries of `p` */
export function elementAttrs(p: object, idKey = 'id'): ElementAttrs {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (k.startsWith('data-')) out[k] = v;
    else if (k === idKey && v !== undefined) out.id = v;
  }
  return out as ElementAttrs;
}

/** only the `data-*` entries of `p` (a part whose `id` belongs elsewhere) */
export function dataAttrs(p: object): DataAttrs {
  return Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith('data-')));
}
