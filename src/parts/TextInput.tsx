/** A single-line text input in the library's look (class `vn-text`). Numbers are typed text. */
import { forwardRef, type InputHTMLAttributes } from 'react';

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  invalid?: boolean;
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { invalid, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      type="text"
      spellCheck={false}
      autoComplete="off"
      aria-invalid={invalid || undefined}
      className={`vn-text${className ? ` ${className}` : ''}`}
      {...rest}
    />
  );
});
