/**
 * The Knob kind of the Inputs lab (0..1 on a round knob). A card shows a
 * row-size knob and a 32 px one on the shared value; the Inspector rows show the row size.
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
    if (p.inRow) return <Knob {...common} />;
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
      id: 'A',
      name: 'Knob + fader',
      note: 'Press: a fader shows beside the knob, its line at the pointer. Drag up / down; release hides it.',
      Component: knobVariant('fader'),
    },
    {
      id: 'B',
      name: 'Plain drag',
      note: 'Drag up / down on the knob; a thin bar shows in the knob while dragging. Move right to go faster, left to go finer.',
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
      note: 'Press and drag: the knob scales up where it is (number in the centre; no fader, no gauge). Drag up / down (right faster, left finer); release shrinks it back.',
      Component: knobVariant('zoom'),
    },
    {
      id: 'E',
      name: 'Plain drag + scale (experimental)',
      note: "B with the number field's scale inside the knob: ticks around the inside turn with the drag, closer together the faster it goes (right faster, left finer). Hold Q: a cut across the arc at each 0.1.",
      Component: knobVariant('ruler'),
    },
  ],
});
