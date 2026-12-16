/** A row of mutually exclusive choices drawn as a strip of tabs (class `vn-seg`). */
export type SegmentedItem = { id: string; label: string };

export function Segmented(p: {
  items: readonly SegmentedItem[];
  value: string;
  onChange: (id: string) => void;
  'aria-label': string;
}) {
  return (
    <div className="vn-seg" role="radiogroup" aria-label={p['aria-label']}>
      {p.items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="radio"
          aria-checked={it.id === p.value}
          className="vn-seg-item"
          onClick={() => p.onChange(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
