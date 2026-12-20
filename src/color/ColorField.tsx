/**
 * ColorField: a swatch and a hex text field for an opaque "#rrggbb" colour. The text also takes a
 * pasted `rgb()` / `hsl()` (alpha is dropped) and shows it as hex once committed. The swatch
 * follows every keystroke once the text is a valid colour; the value changes on commit (Enter /
 * blur), once per edit. An invalid text keeps the last valid preview; on commit it stays on
 * screen in the invalid state, or with `invalidCommit="revert"` the text goes back to the value.
 * Escape reverts. `onInvalidCommit` hears each commit of such text (before a revert). The swatch
 * and the text have the same sizes as the other colour inputs' rows.
 *
 * With `picker` (experimental since 0.3.1) the swatch opens a popover: the colour it opened with
 * | the current one (and an eyedropper where the browser has one), a saturation / value plane, a
 * hue strip, the H S V fields and recent colours. Each change there calls onChange; a drag on the
 * plane, the strip or a field is bracketed by onDragStart / onDragEnd (DragLifecycleProps), so an
 * owner can make one undo step of it; Escape mid-drag puts the colour from before the press back and
 * ends the drag ('cancel'), the popover stays open. Escape closes it and restores the colour it
 * opened with; a press outside closes it and keeps the colour. Focus moving from the text to the
 * swatch or the popover does not commit the text: a change in the popover replaces it, and when
 * the popover closes with the text unchanged, focus goes back to the text.
 */
import { useRef, useState, type RefObject } from 'react';
import { rowStateAttrs, type DragLifecycleProps, type FieldStateProps } from '../core';
import { TextInput } from '../parts/TextInput';
import {
  formatOpaqueHex,
  hsvaFromHex,
  parseOpaqueColor,
  pushRecent,
  type Hsva,
} from './color-model';
import { Swatch } from './color-parts';
import {
  ChannelNumbers,
  PickStrip,
  Plane,
  PopoverHead,
  PopoverShell,
  RecentRow,
  SEED_RECENT,
  RECENT_LIMIT,
} from './ColorPopover';

export type ColorFieldProps = FieldStateProps &
  DragLifecycleProps & {
    value: string;
    onChange: (hex: string) => void;
    label: string;
    /** What Enter / blur do with text that is no colour: `'keep'` (default) leaves it on screen
     * in the invalid state; `'revert'` shows the value again. */
    invalidCommit?: 'keep' | 'revert';
    /** Enter / blur found text that is no colour (called before a revert clears it). */
    onInvalidCommit?: (text: string) => void;
    /** The swatch opens a picker popover (experimental). */
    picker?: boolean;
  };

type Draft = { text: string; base: string; preview: string; invalid: boolean };

const OPAQUE_HSV = ['h', 's', 'v'] as const;
const BLACK: Hsva = { h: 0, s: 0, v: 0, a: 1 };

export function ColorField(p: ColorFieldProps) {
  const [typed, setTyped] = useState<Draft | null>(null);
  const draft = typed && typed.base === p.value ? typed : null;
  const commit = () => {
    if (draft) {
      const hex = parseOpaqueColor(draft.text);
      if (hex === null) {
        p.onInvalidCommit?.(draft.text);
        if (p.invalidCommit === 'revert') setTyped(null);
        else setTyped({ ...draft, invalid: true });
      } else {
        if (hex !== p.value) p.onChange(hex);
        setTyped(null);
      }
    }
  };
  const revert = () => setTyped(null);
  const invalid = draft?.invalid === true || (p.invalid === true && !p.disabled);
  const preview = draft ? draft.preview : p.value;
  const row = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className="vn-color-row vn-field-row" ref={row} {...rowStateAttrs(p)}>
      {p.picker ? (
        <PickerSwatch
          {...p}
          preview={preview}
          anchor={row}
          onClosed={() => {
            if (draft) input.current?.focus();
            return draft !== null;
          }}
        />
      ) : (
        <span className="vn-color-swatch" aria-hidden="true" style={{ background: preview }} />
      )}
      <span className="vn-text-wrap vn-color-hex" {...rowStateAttrs({ invalid })}>
        <TextInput
          ref={input}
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
          // an invalid text on blur shows the invalid state (or reverts); Escape falls back. Focus
          // going to the swatch or the popover leaves the text as typed.
          onBlur={(e) => {
            const to = e.relatedTarget as Node | null;
            if (p.picker && to && to !== e.target && row.current?.contains(to)) return;
            commit();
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

/** The swatch as a button that opens the picker popover. HSV is kept here so a grey or black
 * keeps its hue and saturation while the value is only a hex. */
function PickerSwatch(
  p: ColorFieldProps & {
    preview: string;
    anchor: RefObject<HTMLSpanElement | null>;
    /** The popover closed: true when the owner took focus (the text is still being typed). */
    onClosed: () => boolean;
  },
) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>(SEED_RECENT);
  const [kept, setKept] = useState<Hsva>(() => hsvaFromHex(p.value) ?? BLACK);
  const [opened, setOpened] = useState<Hsva>(kept);
  const anchor = p.anchor;
  const value =
    formatOpaqueHex(kept) === p.value.toLowerCase() ? kept : (hsvaFromHex(p.value, kept) ?? kept);
  const pick = (c: Hsva) => {
    const next = { ...c, a: 1 };
    setKept(next);
    const hex = formatOpaqueHex(next);
    if (hex !== p.value.toLowerCase()) p.onChange(hex);
  };
  const close = (restore: boolean) => {
    setOpen(false);
    if (restore) pick(opened);
    else if (formatOpaqueHex(value) !== formatOpaqueHex(opened))
      setRecent((r) => pushRecent(r, formatOpaqueHex(value), RECENT_LIMIT));
    if (!p.onClosed() && restore)
      anchor.current?.querySelector<HTMLElement>('.vn-color-swatch')?.focus();
  };
  const q = {
    label: p.label,
    value,
    onChange: pick,
    onDragStart: p.onDragStart,
    onDragEnd: p.onDragEnd,
    disabled: p.disabled,
  };
  return (
    <>
      <Swatch
        value={hsvaFromHex(p.preview, value) ?? value}
        label={`${p.label}: open picker`}
        expanded={open}
        disabled={p.disabled}
        onClick={() => {
          if (open) return close(false);
          setOpened(value);
          setOpen(true);
        }}
      />
      {open && (
        <PopoverShell {...q} anchor={anchor} onClose={close}>
          <PopoverHead {...q} opened={opened} />
          <Plane {...q} />
          <PickStrip {...q} channel="h" />
          <ChannelNumbers {...q} channels={OPAQUE_HSV} />
          <RecentRow {...q} recent={recent} />
        </PopoverShell>
      )}
    </>
  );
}
