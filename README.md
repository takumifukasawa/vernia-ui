# vernia-ui

React inputs for fine adjustment: a number you drag to adjust with a speed gauge, colour, on / off,
time and a knob. Every input takes `disabled` and `invalid`, shows its state with non-verbal cues
(position, fill, ticks, a ring) instead of words, and treats keys only as accelerators for what
the pointer already does. The look is a theme of CSS custom properties with the `--vn-` prefix.

vernia: coined from vernier (a scale for fine readings): move coarsely, then settle precisely.

Status: early (0.x). APIs may change.

## Install

```sh
npm install vernia-ui
```

React and react-dom (18 or later) are peer dependencies.

## Use

```tsx
import { useState } from 'react';
import { applyTheme, createTheme, NumberField } from 'vernia-ui';
import 'vernia-ui/styles.css';

// writes the --vn-* variables on <html> and adds the class `vn`; the styles apply under it
applyTheme(document.documentElement, createTheme({ accent: '#12a594' }));

export function Roughness() {
  const [v, setV] = useState(0.4);
  return (
    <NumberField
      label="Roughness"
      value={v}
      onChange={setV}
      spec={{ min: 0, max: 1, step: 0.01, snap: 0.1, precision: 2 }}
    />
  );
}
```

`label` is the accessible name (aria-label / title); nothing is written on screen. The default
face is Geist; load it yourself (for example with `@fontsource/geist`) or pass another
`font.family` to `createTheme`.

`styles.css` starts with a small reset (border-box, no default margins or padding, form controls
take the surrounding font, `svg` is a block, line height 1.5) that applies only to the library's own
elements (those with a `vn-` class and what is inside them). The rest of the page keeps its own
styles.

### Entries

| Import                      | What                                                                                                                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vernia-ui`                 | `NumberField`, `ColorField`, `ColorPopover`, `Switch`, `Checkbox`, `ToggleButton`, `Timecode`, `FramesField`, `Knob`, `Segmented`, their pure models, the theme and the drag helpers                                              |
| `vernia-ui/experimental`    | `Button`, `IconButton`, `TextField`, `VectorField`, `ColorDragField`, `ColorStrips`, `ColorStripsPopover`, `ColorWheel`, `ColorDisc`, `ColorTriangle`, `TimecodeClock` (may change or go away); `Segmented` is also exported here |
| `vernia-ui/styles.css`      | every stylesheet                                                                                                                                                                                                                  |
| `vernia-ui/field-state.css` | only the shared disabled / invalid look                                                                                                                                                                                           |

`Knob`'s modes `absolute`, `zoom`, `ruler` and `ring` are experimental too; `ring` is the first
candidate for the knob's main mode. The `zoom` overlay is rendered into
`document.body`, so it takes the theme on `<html>` (or `<body>`) but not a theme applied to an
element further down the page.

## Drag start and end

Every input whose value changes by dragging also takes `onDragStart` and `onDragEnd`
(`DragLifecycleProps`, 0.2.0), so the owner can group one drag into one undo step or record a
gesture:

```tsx
<NumberField
  {...field}
  onDragStart={() => history.begin()} // before the drag's first onChange
  onDragEnd={(end) => (end === 'cancel' ? history.discard() : history.commit())}
/>
```

- A drag is a press that becomes continuous adjustment. `onDragStart` comes once, before the
  drag's first `onChange`; Shift / Ctrl / Alt / Q mid-drag do not start another one. A press that
  ends as a click (click-to-type) calls neither.
- `onDragEnd(end: DragEnd)` comes exactly once per `onDragStart`, after the drag's last `onChange`:
  `'commit'` on release; `'cancel'` on Escape (on the colour planes, strips, wheels and discs too,
  and a popover around them stays open): the input first calls `onChange` with the start value
  when the drag had changed it, otherwise only `onDragEnd('cancel')`; `'lost'` when the pointer
  capture is lost, the window loses focus, or the input unmounts mid-drag (the value stays as it
  is). The unmount case may arrive while the owner's own component is unmounting.
- Discrete edits call only `onChange`: arrow keys, the ◂ ▸ step buttons, a typed value or
  expression, the wheel, double-click reset, the letter keys and Space / Enter on toggles, clicks
  on recent colours.

Inputs: `NumberField`, `VectorField` (a drag of any one component; `onDragStart(index)` / `onDragEnd(end, index)` name it), `ColorPopover` (plane, hue and opacity strips, the H S V A fields),
`Switch` / `Checkbox` / `ToggleButton`, `Timecode`, `FramesField`, `Knob`, and the experimental
colour inputs. `ColorField` has no drag of its own; with `picker` its popover's plane, hue strip
and H S V fields bracket their drags the same way. The hooks `useDragValue` / `usePickDrag` take the same
callbacks as `lifecycle`.

## Keys

Keys speed up what the pointer does; every operation also works without them. Alt is Option on
macOS; Cmd is Ctrl elsewhere. While dragging, Ctrl is the Control key on every platform (on macOS
press it after the drag has started: Control + click is a right-click).

### NumberField

| While dragging           | Effect                                                 |
| ------------------------ | ------------------------------------------------------ |
| move up / down           | faster / slower (continuous, x0.01 to x100)            |
| Ctrl / Alt               | largest / smallest step (x100 / x0.01)                 |
| Q (held)                 | snap to the snap step                                  |
| Shift (pressed mid-drag) | hold the current speed                                 |
| Escape                   | cancel: back to the start value                        |
| **Focused**              |                                                        |
| ↑ ↓                      | ±1 step (Shift: ± the snap step, Alt: ±0.1 step)       |
| PageUp / PageDown        | ±10 steps (a tenth of a range)                         |
| Home / End               | min / max (when the spec has it)                       |
| Enter, or Cmd+=          | type a number or an expression in `x` (Enter / Escape) |
| Backspace / Delete       | reset to `defaultValue` (when given)                   |
| **Pointer**              |                                                        |
| double-click             | reset to `defaultValue` (when given)                   |

A click without moving also types. On a ranged field a press away from the value line jumps there
once the press moves; that jump is the drag's first `onChange` (after `onDragStart`).

`typed={false}` makes a seek bar: no typing (click, Enter and Cmd+= do nothing to the text), a
click without moving on a ranged field sets the value under the pointer (one `onChange`, no
`onDragStart`), and the field's role is `slider`. `valueText(v)` gives `aria-valuetext` ("1:23").
`spec.fixedPrecision` shows every one of `precision` decimals (1.00, not 1). `data-*` props go on
the field's root (`VectorField`: its group); `data-force="hover"` draws the hover state (the fill
and the ◂ ▸ buttons) without a pointer, like the other parts.
The ◂ ▸ step buttons appear on hover; a field 64 px wide or narrower does not show them, so its middle
stays free for click-to-type (the drag and ↑ ↓ still step).

A slider row (a photo editor's white balance or HSL) is one field with these (0.4.0):

```tsx
<NumberField
  label="Temperature"
  value={kelvin}
  onChange={setKelvin}
  spec={{ min: 2000, max: 50000, step: 50, snap: 100, precision: 0, unit: 'K', scale: 'log' }}
  track="linear-gradient(90deg, #3d6fe0, #f2efe6 55%, #e88a1f)"
  defaultValue={6500}
/>
```

- `track?: string`: a colour ramp along the range, any CSS background (a `linear-gradient(90deg,
…)` from min to max). It is drawn in a 3 px strip along the field's bottom edge instead of the
  accent bar; the value text stays on the field's grey, so its contrast does not depend on the
  ramp. The value line is light with dark edges, so it reads on any colour of the ramp and at both
  ends. While dragging, the speed ticks sit just above the strip. Ignored when the spec has no
  range.
- `spec.scale?: 'linear' | 'log'` (default `'linear'`): with `'log'` and 0 < min < max, the
  position along the field is logarithmic: the value line, a press away from the line, a seek click
  and the drag rate (one field width of drag at x1 crosses the whole range, whatever the value). A
  `track` is laid along that position. Typed values, ↑ ↓, the ◂ ▸ steps, Home / End / PageUp /
  PageDown, clamping, snapping and precision stay in real units. A log field draws no snap ticks
  (they would not be evenly spaced); Q and the snap button still snap. Any other range falls back
  to linear.
- `defaultValue?: number`: a double-click on the field (or Backspace / Delete while it is focused)
  sets it, clamped to the range: one `onChange` (none when the value is already it), no
  `onDragStart` / `onDragEnd`. The first click of a double-click opens the text as a click does;
  the second closes it without committing what is typed, and the field keeps the focus. With
  `typed={false}` the first click seeks (its own `onChange`) and the double-click then resets. A
  double-click within 0.5 s of a drag's release, on the ◂ ▸ buttons, or in text opened earlier (it
  selects a word there) does not reset. The field's title says "double-click resets to …".

The hover descriptions (native tooltips) are in English. For another language, or other words, pass
your own (0.5.0); each replaces the built-in text as a whole:

- `tip?: string`: the field's. It is used in every state, so pass another one while `disabled` if it
  should say so. `''` shows no tooltip.
- `typingTip?: string`: the text's, while typing.
- `stepLabels?: { decrease: string; increase: string }`: the ◂ ▸ buttons' (also their accessible
  names).

### ColorField, ColorPopover

`ColorPopover` is the first candidate of the colour inputs. Its popover holds the colour it opened
with next to the current one (press the left half to go back to it), an eyedropper where the browser
has `EyeDropper` (the sample keeps the alpha), the plane, the hue and opacity strips, H S V A number
fields (`NumberField`: drag, step or type) and the recent colours. The hex text also takes a pasted
`rgb()` / `rgba()` / `hsl()` / `hsla()` and shows it as hex once committed (`parseColor`).

`ColorField` is an opaque `#rrggbb` with one `onChange` per commit (Enter / blur), so one edit is
one undo step. `invalidCommit="revert"` makes Enter / blur on text that is no colour show the value
again instead of keeping the text; `onInvalidCommit(text)` hears such a commit (before the revert).
`picker` (experimental) makes its swatch open a popover like
`ColorPopover`'s without opacity: the colour it opened with, the eyedropper, the plane, the hue
strip, H S V fields and recent colours. Each change there calls `onChange`; a drag is bracketed by
`onDragStart` / `onDragEnd`. Focus moving from the hex text to the swatch or the popover does not
commit the text: a colour picked there replaces it, and when the popover closes without one, focus
goes back to the text.

| Where                         | Keys                                                                   |
| ----------------------------- | ---------------------------------------------------------------------- |
| hex text                      | Enter / blur commits, Escape reverts                                   |
| hex text, invalid on commit   | stays, marked invalid (`ColorField` `invalidCommit="revert"`: reverts) |
| popover plane                 | ← → saturation, ↑ ↓ brightness (Shift: the snap interval, Alt: x0.1)   |
| popover strips (hue, alpha)   | ← → (Shift: the snap interval, Alt: x0.1)                              |
| while dragging in the popover | Ctrl x10 / Alt x0.1 (the handle leaves the pointer); Q snaps           |
| while dragging in the popover | Escape: back to the colour before the press, the popover stays open    |
| popover                       | Escape closes and restores the colour it opened with                   |

### Switch, Checkbox, ToggleButton

| Focused       | Effect |
| ------------- | ------ |
| Space / Enter | toggle |
| T, Y, 1, P    | on     |
| F, N, 0, M    | off    |

Every toggle's button is the control height tall, so its hit area is a whole row; the Switch and
Checkbox draw their smaller mark inside it. A sideways drag on a Switch or Checkbox sets on (right) / off (left). With the `stroke` prop a
vertical drag across a column of toggles sets every row it sweeps to the first one's new state.
A swipe and a stroke are drags (`onDragStart` / `onDragEnd`; a stroke is reported once, by the row
where it started); a click toggles with `onChange` only.

A Checkbox with `mixed` is neither on nor off (`aria-checked="mixed"`, a dash): a click, Space /
Enter turn it on; a swipe or a letter key sets the state it names.

`id` and `data-*` props go to the toggle's button. `children` on a Switch or Checkbox is visible
text after it (outside the input); clicking the text toggles like a click on the toggle. The
accessible name stays `label`. `tip` replaces the built-in English hover description, as
`NumberField`'s does (0.5.0).

### Segmented

A strip of mutually exclusive choices (`role="radiogroup"`). An item is `{ id, label }`, where `id`
is the choice's value; `tip` is its hover description (the native tooltip for now, like Button's
`tip`), and `elementId` and `data-*` go to its button. `id` and `data-*` on `Segmented` go to the
strip.

### Timecode, FramesField

| While dragging a Timecode segment | Effect                                               |
| --------------------------------- | ---------------------------------------------------- |
| H / M / S / F                     | pick the unit the drag changes                       |
| Q (held)                          | change only that unit's digits (no carry)            |
| Ctrl / Alt                        | largest / smallest step (x100 / x0.01)               |
| Escape                            | cancel                                               |
| **Focused**                       |                                                      |
| Enter                             | type a timecode, frames (`855f`) or seconds (`1.5s`) |
| right-click                       | switch timecode / frames                             |

FramesField is a NumberField in whole frames; Q and Shift+↑ snap to one second.

### Knob

| While dragging        | Effect                                     |
| --------------------- | ------------------------------------------ |
| up / down             | more / less                                |
| sideways              | speed: right faster, left finer            |
| Ctrl / Alt            | largest / smallest step (x100 / x0.01)     |
| Q (held)              | snap to 0.1                                |
| Shift                 | hold the current speed                     |
| Escape                | cancel                                     |
| **Focused / hovered** |                                            |
| ↑ ↓                   | ±0.01 (Shift: ±0.1, Alt: ±0.001)           |
| wheel                 | ±0.01 (Shift: ±0.1)                        |
| Enter                 | type a number from 0 to 1 or an expression |
| double-click          | reset to the default value                 |

In `absolute` mode a press on the open fader starts a drag at once (the value jumps to the pointer
after `onDragStart`); elsewhere a drag starts after 3 px of travel.

## Basic parts (experimental)

- `Button`: `variant` = `default` | `primary` | `danger` | `ghost` | `link`; `tip` is a longer
  description (the native tooltip for now, a Tooltip part later with the same prop);
  `aria-pressed` makes it a toggle. One height, the theme's `controlHeight`; no size prop.
- `IconButton`: a square button; `label` is its accessible name and tip, the children are the icon
  (an inline SVG drawn in `currentColor`).
- `TextField`: a single-line text input with `disabled`, `invalid` and `numeric` (a decimal keypad
  hint; the value stays text). Spell check and autocomplete are off.
- `VectorField`: 2 to 4 joined NumberFields (Vector2 / 3 / 4). `value: readonly number[]`,
  `onChange(next, index)`, `spec` (one for all or one per component), `axes` (default X Y Z W),
  `snap`, `disabled`, `invalid`, `onDragStart` / `onDragEnd`. Each field is named `label` + its axis.
  `lock` keeps the components' ratio: x 0.1, y 0.2 → moving x to 0.3 sets y to 0.6 (a drag scales
  from the vector at its start; a component whose start is 0 changes alone). With `onLockChange` a
  lock button sits at the row's end.

```tsx
<VectorField
  label="Position"
  value={position}
  spec={{ step: 0.01, snap: 0.5, precision: 2 }}
  onChange={(next) => setPosition(next)}
/>
```

## Theme variables

`createTheme(input)` lays `input` over the defaults; `themeToCssVars` turns a theme into these
variables and `applyTheme(el, theme)` writes them on `el` and adds the class `vn`. The accent shades
and status colours are computed: the shades are measured against the value field's grey, and a
status colour within 30° of the accent's hue turns away from it.

| Variable                                                     | From the theme                                         |
| ------------------------------------------------------------ | ------------------------------------------------------ |
| `--vn-font`, `--vn-font-size`, `--vn-font-weight`            | `font.family`, `font.size`, `font.weight`              |
| `--vn-control-height`                                        | `controlHeight` (px)                                   |
| `--vn-padding`, `--vn-radius`, `--vn-ring-width`             | `padding`, `radius`, `ringWidth` (px)                  |
| `--vn-optical-y`                                             | `opticalY`: top padding that centres text optically    |
| `--vn-flat`                                                  | `onStyle`: `0` soft, `1` flat                          |
| `--vn-gap-related`, `--vn-gap-control`, `--vn-gap-section`   | `gaps`                                                 |
| `--vn-panel`, `--vn-input`, `--vn-input-hover`               | `greys.panel`, `greys.input`, `greys.inputHover`       |
| `--vn-control`, `--vn-control-hover`, `--vn-border`          | `greys.control`, `greys.controlHover`, `greys.border`  |
| `--vn-text`, `--vn-text-muted`, `--vn-text-inert`            | `text.primary`, `text.muted`, `text.inert`             |
| `--vn-accent`, `--vn-accent-fg`                              | the accent fill and the text on it (≥ 4.5:1)           |
| `--vn-accent-soft`, `--vn-accent-soft-active`                | value bar, value bar while dragging                    |
| `--vn-accent-line`                                           | value line, drag ticks, speed gauge                    |
| `--vn-focus`                                                 | focus ring (the accent fill)                           |
| `--vn-error`, `--vn-warning`, `--vn-success`, `--vn-invalid` | status colours; the invalid ring uses the error colour |

## Development

```sh
npm install
npm run dev      # the playground on http://localhost:5190
npm run check    # format check, lint, typecheck, tests
npm run build    # dist/: ESM, type declarations, styles.css
```

The playground (`playground/`) imports the library by its package name, pointed at `src/`. It has
the Inputs lab (every input side by side on one value, with normal / disabled / invalid), a
NumberField panel, and a Guidelines page with heading options on an Inspector-like panel. The
Look bar at the top switches the theme.

## Licence

MIT
