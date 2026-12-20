/**
 * VectorField: two to four NumberFields joined in one row, one per component (Vector2 / 3 / 4: a
 * position, a rotation, a scale, a UV). Experimental: exported from `vernia-ui/experimental`.
 * Each field is a NumberField with its axis glyph (X Y Z W, or `axes`) and its corners joined
 * (`position`), so every NumberField gesture, key and hint works per component. The row is a
 * `role="group"` named `label`; each field's name is `label` + its axis ("Position X").
 *
 * `onChange(next, index)` gives the whole new vector and the component that moved.
 * `onDragStart` / `onDragEnd` bracket a drag of any one component (only one drags at a time), with
 * the meaning of DragLifecycleProps. Disabled / invalid apply to every component.
 */
import type { DragLifecycleProps } from '../drag-lifecycle';
import type { FieldStateProps } from '../field-state';
import type { NumberSpec } from '../number/number-model';
import { NumberField } from '../number/NumberField';
import { axisAt, specAt, vectorPosition, withComponent } from './vector-model';

export type VectorFieldProps = FieldStateProps &
  DragLifecycleProps & {
    /** the group's accessible name ("Position"); each field adds its axis */
    label: string;
    /** 2 to 4 components */
    value: readonly number[];
    /** one spec for every component, or one per component */
    spec: NumberSpec | readonly NumberSpec[];
    onChange: (next: number[], index: number) => void;
    /** the axis glyphs; default X Y Z W */
    axes?: readonly string[];
    /** the owner's snap button is on */
    snap?: boolean;
  };

export function VectorField(p: VectorFieldProps) {
  const n = p.value.length;
  return (
    <div className="vn-num-vector" role="group" aria-label={p.label}>
      {p.value.map((v, i) => (
        <NumberField
          key={i}
          label={p.label}
          axis={axisAt(p.axes, i)}
          position={vectorPosition(i, n)}
          value={v}
          spec={specAt(p.spec, i)}
          snap={p.snap}
          disabled={p.disabled}
          invalid={p.invalid}
          onChange={(nv) => p.onChange(withComponent(p.value, i, nv), i)}
          onDragStart={p.onDragStart}
          onDragEnd={p.onDragEnd}
        />
      ))}
    </div>
  );
}
