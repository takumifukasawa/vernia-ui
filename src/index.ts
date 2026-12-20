/**
 * vernia-ui: inputs for fine adjustment. The main entry holds the stable inputs, their pure models
 * and the shared mechanics (theme, drag keys and speed, field states, overlay placement).
 * Experimental inputs are in `vernia-ui/experimental`; the styles are in `vernia-ui/styles.css`.
 */
export * from './core';
export * from './format';

export * from './number/number-model';
export {
  NumberField,
  SnapIcon,
  type FieldPosition,
  type NumberFieldProps,
} from './number/NumberField';

export * from './color/color-model';
export type { ColorInputProps } from './color/color-parts';
export { ColorField, type ColorFieldProps } from './color/ColorField';
export { ColorPopover } from './color/ColorPopover';

export * from './toggle/toggle-model';
export {
  Checkbox,
  type CheckboxProps,
  Switch,
  ToggleButton,
  type StrokeRow,
  type ToggleLook,
  type ToggleProps,
} from './toggle/Toggle';

export * from './time/time-model';
export { FramesField, Timecode, type TimeInputProps } from './time/Time';

export * from './knob/knob-model';
export { Knob, type KnobMode, type KnobProps } from './knob/Knob';
export type { KnobReadout } from './knob/knob-model';

export { Segmented, type SegmentedItem, type SegmentedProps } from './parts/Segmented';
