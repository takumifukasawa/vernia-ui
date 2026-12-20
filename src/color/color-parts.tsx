/**
 * Parts shared by the colour inputs: the hex field (ColorField behaviour: it also takes a pasted
 * `rgb()` / `hsl()` (parseColor) and shows it as hex once committed; the value follows each valid keystroke, so the swatch previews live; Enter / blur commits, Escape
 * reverts, an invalid text shows the invalid state on Enter), the swatch (left half opaque, right
 * half with alpha over a checkerboard) and the drag feedback ticks of NumberField.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  tickGap,
  type DragFeedback,
  type DragLifecycleProps,
  rowStateAttrs,
  type FieldStateProps,
} from '../core';
import { TextInput } from '../parts/TextInput';
import { formatHex, formatOpaqueHex, parseColor, sameHsva, type Hsva } from './color-model';
import { SnapIcon } from '../number/NumberField';

/** `onDragStart` / `onDragEnd` (DragLifecycleProps) bracket a drag on any of the input's drag
 * surfaces (plane, strips, wheel, H S V A fields); typing, keys and recent chips call only
 * onChange. */
/** usePickDrag's `restorer` for a colour input: the press keeps the value; Escape mid-drag calls
 * the latest onChange with it when the drag changed the value. */
export function useHsvaRestorer(p: { value: Hsva; onChange: (c: Hsva) => void }) {
  const latest = useRef(p);
  useEffect(() => {
    latest.current = p;
  });
  return () => {
    const start = latest.current.value;
    return () => {
      if (!sameHsva(latest.current.value, start)) latest.current.onChange(start);
    };
  };
}

export type ColorInputProps = FieldStateProps &
  DragLifecycleProps & {
    /** Accessible name ("Base colour"). */
    label: string;
    value: Hsva;
    onChange: (c: Hsva) => void;
  };

type Draft = { text: string; start: Hsva; invalid: boolean };

export type HexInputProps = ColorInputProps & {
  autoFocus?: boolean;
  /** Typing ended (commit or revert): the owner may switch back from text to its own display. */
  onDone?: () => void;
  className?: string;
};

export function HexInput(p: HexInputProps) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const shown = formatHex(p.value);
  const finish = () => {
    setDraft(null);
    p.onDone?.();
  };
  const commit = (fromBlur: boolean) => {
    if (!draft) return finish();
    if (parseColor(draft.text) !== null) return finish();
    // invalid: Enter keeps the text and shows the state; blur falls back to the last valid value
    if (fromBlur) {
      p.onChange(draft.start);
      finish();
    } else setDraft({ ...draft, invalid: true });
  };
  const invalid = draft?.invalid === true || (p.invalid === true && !p.disabled);
  return (
    <span className={`vn-text-wrap ${p.className ?? ''}`} {...rowStateAttrs({ ...p, invalid })}>
      <TextInput
        aria-label={p.label}
        disabled={p.disabled}
        autoFocus={p.autoFocus}
        spellCheck={false}
        value={draft ? draft.text : shown}
        invalid={invalid}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const text = e.target.value;
          const start = draft?.start ?? p.value;
          const c = parseColor(text, p.value);
          if (c) p.onChange(c);
          setDraft({ text, start, invalid: false });
        }}
        onBlur={() => commit(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit(false);
          else if (e.key === 'Escape') {
            if (draft) p.onChange(draft.start);
            finish();
          }
        }}
      />
    </span>
  );
}

/** The fill of a swatch: left half opaque, right half with its alpha over the checkerboard. */
export function swatchStyle(c: Hsva): CSSProperties {
  const solid = formatOpaqueHex(c);
  const alpha = formatHex(c);
  return {
    backgroundImage: `linear-gradient(90deg, ${solid} 50%, transparent 50%), linear-gradient(${alpha}, ${alpha}), var(--vn-color-checker)`,
  };
}

export function Swatch(p: {
  value: Hsva;
  label: string;
  onClick?: () => void;
  expanded?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}) {
  if (!p.onClick)
    return <span className="vn-color-swatch" aria-hidden="true" style={swatchStyle(p.value)} />;
  return (
    <button
      type="button"
      className="vn-color-swatch"
      aria-label={p.label}
      title={p.label}
      aria-expanded={p.expanded}
      disabled={p.disabled}
      style={swatchStyle(p.value)}
      onClick={p.onClick}
    >
      {p.children}
    </button>
  );
}

/** Q held during a drag: a magnet glyph at the left end (no words). */
export function SnapGlyph() {
  return (
    <span className="vn-color-snap-glyph" aria-hidden="true">
      <SnapIcon />
    </span>
  );
}

/** NumberField's drag feedback: ticks along the bottom edge, denser = faster, sliding. */
export function DragTicks({ drag }: { drag: DragFeedback }) {
  return (
    <>
      <span
        className="vn-color-ticks"
        data-x1={drag.exp === 0 || undefined}
        data-snap={drag.snap || undefined}
        style={
          {
            '--vn-num-gap': `${tickGap(drag.exp)}px`,
            backgroundPosition: `${drag.offset}px 0`,
          } as CSSProperties
        }
      />
      {drag.snap && <SnapGlyph />}
    </>
  );
}
