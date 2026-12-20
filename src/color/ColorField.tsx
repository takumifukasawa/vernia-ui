/**
 * ColorField: a swatch and a hex text field for an opaque "#rrggbb" colour. The text also takes a
 * pasted `rgb()` / `hsl()` (alpha is dropped) and shows it as hex once committed. The swatch
 * follows every keystroke once the text is a valid colour; the value changes on commit (Enter /
 * blur). An invalid partial text keeps the last valid preview and turns invalid only on commit.
 * Escape reverts. The swatch and the text have the same sizes as the other colour inputs' rows.
 */
import { useState } from 'react';
import { rowStateAttrs, type FieldStateProps } from '../core';
import { TextInput } from '../parts/TextInput';
import { parseOpaqueColor } from './color-model';

export type ColorFieldProps = FieldStateProps & {
  value: string;
  onChange: (hex: string) => void;
  label: string;
};

type Draft = { text: string; base: string; preview: string; invalid: boolean };

export function ColorField(p: ColorFieldProps) {
  const [typed, setTyped] = useState<Draft | null>(null);
  const draft = typed && typed.base === p.value ? typed : null;
  const commit = () => {
    if (draft) {
      const hex = parseOpaqueColor(draft.text);
      if (hex === null) setTyped({ ...draft, invalid: true, text: draft.text });
      else {
        if (hex !== p.value) p.onChange(hex);
        setTyped(null);
      }
    }
  };
  const revert = () => setTyped(null);
  const invalid = draft?.invalid === true || (p.invalid === true && !p.disabled);
  return (
    <span className="vn-color-row vn-field-row" {...rowStateAttrs(p)}>
      <span
        className="vn-color-swatch"
        aria-hidden="true"
        style={{ background: draft ? draft.preview : p.value }}
      />
      <span className="vn-text-wrap vn-color-hex" {...rowStateAttrs({ invalid })}>
        <TextInput
          aria-label={p.label}
          disabled={p.disabled}
          spellCheck={false}
          value={draft ? draft.text : p.value}
          invalid={invalid}
          onChange={(e) => {
            const text = e.target.value;
            setTyped({
              text,
              base: p.value,
              preview: parseOpaqueColor(text) ?? draft?.preview ?? p.value,
              invalid: false,
            });
          }}
          // an invalid text on blur shows the invalid state; Escape falls back to the value
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            else if (e.key === 'Escape') revert();
          }}
        />
      </span>
    </span>
  );
}
