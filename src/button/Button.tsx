/**
 * Button and IconButton (styles: button.css, `.vn-btn`). Experimental: exported from
 * `vernia-ui/experimental`.
 *
 * A button carries the owner's label (an action's name is the button's content, unlike a value
 * input, which shows no words; decision 0008). The height is the theme's control height; there is
 * no size prop.
 * - `variant`: `default` (control grey), `primary` (accent fill), `danger` (the error colour's
 *   text), `ghost` (no fill until hover), `link` (accent text, no box).
 * - `tip`: a longer description, the native tooltip (`title`) for now; a Tooltip part will show it
 *   later without a change of props.
 * - Disabled: no fill, a 1 px line, the inert grey; it takes no clicks.
 * - `aria-pressed` makes a toggle button: pressed shows the accent line underneath.
 */
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export type ButtonVariant = 'default' | 'primary' | 'danger' | 'ghost' | 'link';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> & {
  variant?: ButtonVariant;
  /** a longer description shown on hover (now the native tooltip) */
  tip?: string;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', tip, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      title={tip}
      data-variant={variant}
      className={`vn-btn${className ? ` ${className}` : ''}`}
      {...rest}
    />
  );
});

export type IconButtonProps = Omit<ButtonProps, 'children' | 'tip' | 'aria-label'> & {
  /** the accessible name, also the tip */
  label: string;
  /** the icon: an inline SVG (it takes `currentColor`) or a glyph */
  children: ReactNode;
};

/** A square button of the control height with an icon; the name is `label`. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, className, ...rest },
  ref,
) {
  return (
    <Button
      ref={ref}
      aria-label={label}
      tip={label}
      className={`vn-icon-btn${className ? ` ${className}` : ''}`}
      {...rest}
    />
  );
});
