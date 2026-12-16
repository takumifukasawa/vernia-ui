/**
 * ColorField: a swatch and a hex text field for an opaque "#rrggbb" colour. The swatch follows
 * every keystroke once the text is a valid colour; the value changes on commit (Enter / blur). An invalid partial text keeps the last valid preview and turns invalid only on
 * commit (Enter / blur). Escape reverts.
 */
import { useState } from 'react';
import { rowStateAttrs, type FieldStateProps } from '../core';
import { parseHexColor } from '../format';
import { TextInput } from '../parts/TextInput';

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
      const hex = parseHexColor(draft.text);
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
    <span className="vn-row vn-field-row" {...rowStateAttrs(p)}>
      <span
        className="vn-swatch"
        aria-hidden="true"
        style={{ background: draft ? draft.preview : p.value }}
      />
      <span className="vn-text-wrap" style={{ width: '7em' }} {...rowStateAttrs({ invalid })}>
        <TextInput
          aria-label={p.label}
          disabled={p.disabled}
          value={draft ? draft.text : p.value}
          invalid={invalid}
          onChange={(e) => {
            const text = e.target.value;
            const hex = parseHexColor(text);
            setTyped({
              text,
              base: p.value,
              preview: hex ?? draft?.preview ?? p.value,
              invalid: false,
            });
          }}
          onBlur={() => {
            commit();
            // an invalid text on blur: show the invalid state, then fall back to the committed value
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            else if (e.key === 'Escape') revert();
          }}
        />
      </span>
    </span>
  );
}
