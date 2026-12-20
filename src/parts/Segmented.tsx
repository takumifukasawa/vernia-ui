/**
 * A row of mutually exclusive choices drawn as a strip of tabs (class `vn-seg`). Stable since
 * 0.3.0 (exported from `vernia-ui`; `vernia-ui/experimental` still exports it). Disabled: the choices stop and dim; invalid: a 1 px ring
 * in the invalid colour around the strip.
 */
import { FIELD_ROW_CLASS, rowStateAttrs, type FieldStateProps } from '../field-state';

export type SegmentedItem = { id: string; label: string };

export type SegmentedProps = FieldStateProps & {
  items: readonly SegmentedItem[];
  /** the chosen item's id; an id that is not in `items` leaves every item unchosen */
  value: string;
  onChange: (id: string) => void;
  'aria-label': string;
};

export function Segmented(p: SegmentedProps) {
  return (
    <div
      className={`vn-seg ${FIELD_ROW_CLASS}`}
      role="radiogroup"
      aria-label={p['aria-label']}
      aria-disabled={p.disabled || undefined}
      aria-invalid={(p.invalid && !p.disabled) || undefined}
      {...rowStateAttrs(p)}
    >
      {p.items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="radio"
          aria-checked={it.id === p.value}
          className="vn-seg-item"
          disabled={p.disabled}
          onClick={() => p.onChange(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
