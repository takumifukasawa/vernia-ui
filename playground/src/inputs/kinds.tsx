/**
 * The kinds of value in the Inputs lab and their inputs (variants). Adding a kind = one more
 * `defineKind(...)` entry in INPUT_KINDS. Experimental inputs come from `vernia-ui/experimental`.
 */
import {
  Checkbox,
  ColorField,
  ColorPopover,
  FramesField,
  Switch,
  Timecode,
  ToggleButton,
  formatHex,
  formatOpaqueHex,
  formatTimecode,
  hsvaFromHex,
  type Hsva,
  type TimeValue,
} from 'vernia-ui';
import {
  ColorDisc,
  ColorDragField,
  ColorStrips,
  ColorStripsPopover,
  ColorWheel,
  TimecodeClock,
} from 'vernia-ui/experimental';
import type { AnyInputKind } from './input-kinds';
import { KNOB_KIND } from './knob-kind';
import { StrokeDemo } from './StrokeDemo';
import { defineKind } from './VariantBoard';

const pct = (x: number) => `${Math.round(x * 100)}`;

export const COLOR_KIND = defineKind<Hsva>({
  id: 'color',
  title: 'Colour',
  label: 'Base colour',
  initial: { ...hsvaFromHex('#f5a524')!, a: 0.85 },
  readout: (c) =>
    `${formatHex(c)}  h ${Math.round(c.h)}  s ${pct(c.s)}  v ${pct(c.v)}  a ${pct(c.a)}`,
  variants: [
    {
      id: 'A',
      name: 'Popover picker',
      note: 'Swatch opens plane + hue + opacity + recent. Type in the hex field.',
      Component: ColorPopover,
    },
    {
      id: 'B',
      name: 'Drag in the field (experimental)',
      note: 'Drag sideways = the bright strip at the right; press a strip to pick it. Up / down = speed. Click = type.',
      Component: ColorDragField,
    },
    {
      id: 'C',
      name: 'Inline strips (experimental)',
      note: 'Swatch or chevron opens the strips under the row. Drag a strip like a bar; click to set.',
      Component: (p) => <ColorStrips {...p} defaultOpen={!p.inRow} />,
    },
    {
      id: 'D',
      name: 'Strips in a popover (experimental)',
      note: "Swatch opens C's strips + recent colours in A's popover; the row stays one line.",
      Component: ColorStripsPopover,
    },
    {
      id: 'E',
      name: 'Hue wheel (experimental)',
      note: 'Swatch opens a hue ring around a saturation / brightness square, an opacity strip and recent colours.',
      Component: ColorWheel,
    },
    {
      id: 'F',
      name: 'Hue disc (experimental)',
      note: 'Swatch opens one filled disc (angle = hue, centre to edge = saturation), a brightness strip, an opacity strip and recent colours.',
      Component: ColorDisc,
    },
    {
      id: 'G',
      name: 'Hex field',
      note: 'ColorField: swatch + hex text for an opaque colour. The swatch follows each valid keystroke; Enter / blur commits, Escape reverts.',
      Component: (p) => (
        <ColorField
          label={p.label}
          value={formatOpaqueHex(p.value)}
          onChange={(hex) => p.onChange({ ...hsvaFromHex(hex, p.value)!, a: p.value.a })}
          disabled={p.disabled}
          invalid={p.invalid}
        />
      ),
    },
  ],
});

/** On / Off: Switch, Checkbox, ToggleButton and a multi-row stroke column. */
export const TOGGLE_KIND = defineKind<boolean>({
  id: 'toggle',
  title: 'On / Off',
  label: 'Visible',
  initial: true,
  readout: (v) => (v ? 'on' : 'off'),
  variants: [
    {
      id: 'A',
      name: 'Switch',
      note: 'Click toggles. Drag right = on, left = off (the knob follows). Keys T Y 1 P on, F N 0 M off.',
      Component: Switch,
    },
    {
      id: 'B',
      name: 'Checkbox',
      note: 'Same as A: click, or swipe right / left; the same keys.',
      Component: Checkbox,
    },
    {
      id: 'C',
      name: 'Flat button',
      note: 'A flat square, accent fill when on. Click toggles; the same keys.',
      Component: ToggleButton,
    },
  ],
  extras: [
    {
      id: 'stroke',
      name: 'Stroke across rows',
      note: 'Press a toggle and drag up / down over the rows: they all take the state the first one took. Columns: A, B, C.',
      Component: StrokeDemo,
    },
  ],
});

/** A time in frames at 24 / 30 / 60 fps. */
export const TIME_KIND = defineKind<TimeValue>({
  id: 'time',
  title: 'Time',
  label: 'Start',
  initial: { frames: 855, fps: 24 },
  readout: (t) => `${formatTimecode(t.frames, t.fps)}  ${t.frames}F  @${t.fps}`,
  variants: [
    {
      id: 'A',
      name: 'Timecode',
      note: 'Drag sideways on a unit (H M S F mid-drag pick it, Q = that unit only). Click types; right-click = timecode / frames.',
      Component: Timecode,
    },
    {
      id: 'B',
      name: 'Frames',
      note: 'A number field in whole frames; Q / Shift+↑ snap to a second. Hover shows the timecode inside.',
      Component: FramesField,
    },
    {
      id: 'C',
      name: 'Timecode + clock (experimental)',
      note: "A's field; while dragging, a clock shows the hands, the dragged unit's in the accent.",
      Component: TimecodeClock,
    },
  ],
});

export const INPUT_KINDS: readonly AnyInputKind[] = [COLOR_KIND, TOGGLE_KIND, TIME_KIND, KNOB_KIND];
