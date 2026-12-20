/**
 * TextField: a single-line text input (styles: base.css, `.vn-text`). Experimental: exported from
 * `vernia-ui/experimental`. A number typed as text takes `numeric` (a decimal keypad hint); the
 * value stays a string. Spell check and autocomplete are off. Disabled: no fill, a 1 px line, the
 * inert grey; invalid: a 1 px ring in the invalid colour, the text stays editable. The name goes
 * to `aria-label` (or a `<label>` the owner links); nothing is written inside the field.
 */
import { forwardRef, type InputHTMLAttributes } from 'react';
import type { FieldStateProps } from '../field-state';
import { TextInput } from '../parts/TextInput';

export type TextFieldProps = FieldStateProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'disabled'> & {
    /** a decimal keypad hint (`inputMode="decimal"`); the value is still text */
    numeric?: boolean;
  };

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { numeric, invalid, disabled, inputMode, ...rest },
  ref,
) {
  return (
    <TextInput
      ref={ref}
      inputMode={numeric ? 'decimal' : inputMode}
      disabled={disabled}
      invalid={invalid && !disabled}
      {...rest}
    />
  );
});
