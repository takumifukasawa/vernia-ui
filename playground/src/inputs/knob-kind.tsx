/**
 * The Knob kind of the Inputs lab (0..1 on a round knob). A card shows a
 * row-size knob and a 32 px one on the shared value; the Inspector rows show the row size.
 * F (`ring`) is the first candidate, so it comes first; the letters stay as they were named.
 */
import { Knob, type KnobMode } from 'vernia-ui';
import type { InputVariantProps } from './input-kinds';
import { defineKind } from './VariantBoard';

const knobVariant = (mode: KnobMode) =>
  function KnobVariant(p: InputVariantProps<number>) {
    const common = {
      label: p.label,
      value: p.value,
      onChange: p.onChange,
      mode,
      defaultValue: 0.5,
      disabled: p.disabled,
      invalid: p.invalid,
    };
    // a control-height row has no room under the knob: the number goes beside it
    if (p.inRow) return <Knob {...common} readout="beside" />;
    return (
      <div className="lab-knob-pair">
        <Knob {...common} />
        <Knob {...common} label={`${p.label} (big)`} size="big" />
      </div>
    );
  };

export const KNOB_KIND = defineKind<number>({
  id: 'knob',
  title: 'Knob',
  label: 'Amount',
  initial: 0.42,
  readout: (v) => v.toFixed(3),
  variants: [
    {
      id: 'F',
      name: 'Large arc (first candidate, experimental)',
      note: 'Press: the arc grows out around the knob, in place. Drag up / down for the value, right / left for a larger / smaller step (the ticks between show it); release shrinks it back.',
      Component: knobVariant('ring'),
    },
    {
      id: 'A',
      name: 'Knob + fader',
      note: 'Press: a fader shows beside the knob, its line at the pointer. Drag up / down; release hides it.',
      Component: knobVariant('fader'),
    },
    {
      id: 'B',
      name: 'Plain drag',
      note: 'Drag up / down on the knob; while dragging, clock-like ticks inside it show the speed (more = a larger step; drag right / left, or Ctrl largest / Alt smallest; Shift locks: the ticks turn accent).',
      Component: knobVariant('plain'),
    },
    {
      id: 'C',
      name: 'Knob + fader, absolute (experimental)',
      note: 'The fader opens at the knob; the value is where the pointer is on it. Click the knob to keep it open, then click the fader.',
      Component: knobVariant('absolute'),
    },
    {
      id: 'D',
      name: 'Enlarged in place (experimental)',
      note: 'Hover: the knob scales up a little where it is, the number under it (no fader, no gauge). Drag up / down on it at that size; moving off shrinks it back.',
      Component: knobVariant('zoom'),
    },
    {
      id: 'E',
      name: 'Plain drag + scale (experimental)',
      note: "B's drag with the number field's scale in place of B's fixed dial: ticks around the inside turn with the drag, closer together the faster it goes (drag right / left, or Ctrl largest / Alt smallest; Shift locks: the ticks turn accent). Hold Q: a cut across the arc at each 0.1.",
      Component: knobVariant('ruler'),
    },
  ],
});
