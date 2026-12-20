/**
 * A row of mutually exclusive choices drawn as a strip of tabs (class `vn-seg`). Stable since
 * 0.3.0 (exported from `vernia-ui`; `vernia-ui/experimental` still exports it). Disabled: the choices stop and dim; invalid: a 1 px ring
 * in the invalid colour around the strip.
 */
import { elementAttrs, type DataAttrs, type ElementAttrs } from '../element-attrs';
import { FIELD_ROW_CLASS, rowStateAttrs, type FieldStateProps } from '../field-state';

/** A choice. `id` is the choice's value; `elementId` and `data-*` go to its button (0.3.2). */
export type SegmentedItem = DataAttrs & {
  id: string;
  label: string;
  /** a longer description shown on hover (the native tooltip for now, like Button's `tip`) */
  tip?: string;
  /** the button's HTML id (`id` is the choice's value) */
  elementId?: string;
};

/** `id` and `data-*` go to the strip (0.3.2). */
export type SegmentedProps = FieldStateProps &
  ElementAttrs & {
    items: readonly SegmentedItem[];
    /** the chosen item's id; an id that is not in `items` leaves every item unchosen */
    value: string;
    onChange: (id: string) => void;
    'aria-label': string;
  };

export function Segmented(p: SegmentedProps) {
  return (
    <div
      {...elementAttrs(p)}
      className={`vn-seg ${FIELD_ROW_CLASS}`}
      role="radiogroup"
      aria-label={p['aria-label']}
      aria-disabled={p.disabled || undefined}
      aria-invalid={(p.invalid && !p.disabled) || undefined}
      {...rowStateAttrs(p)}
    >
      {p.items.map((it) => (
        <button
          {...elementAttrs(it, 'elementId')}
          key={it.id}
          title={it.tip}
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
