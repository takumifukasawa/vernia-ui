/**
 * VectorField: two to four NumberFields joined in one row, one per component (Vector2 / 3 / 4: a
 * position, a rotation, a scale, a UV). Experimental: exported from `vernia-ui/experimental`.
 * Each field is a NumberField with its axis glyph (X Y Z W, or `axes`) and its corners joined
 * (`position`), so every NumberField gesture, key and hint works per component. The row is a
 * `role="group"` named `label`; each field's name is `label` + its axis ("Position X").
 *
 * `onChange(next, index)` gives the whole new vector and the component that moved.
 * `onDragStart(index)` / `onDragEnd(end, index)` bracket a drag of any one component (only one
 * drags at a time), with the meaning of DragLifecycleProps; `index` is the component (0.3.3). Disabled / invalid apply to every component.
 *
 * Locked ratio (`lock`): a change of one component scales the others by the same factor, so x 0.1,
 * y 0.2 stays 1 : 2 (scaleLocked in vector-model.ts). A drag scales from the vector at its start;
 * a key, a step button or a typed value from the current vector. With `onLockChange` a lock
 * button (a chain glyph, `aria-pressed`) sits at the row's end; without it the owner sets `lock`.
 */
import { useRef } from 'react';
import type { DragEnd } from '../drag-lifecycle';
import type { FieldStateProps } from '../field-state';
import { dataAttrs, type DataAttrs } from '../element-attrs';
import { clampValue, type NumberSpec } from '../number/number-model';
import { NumberField } from '../number/NumberField';
import { axisAt, scaleLocked, specAt, vectorPosition, withComponent } from './vector-model';

export type VectorFieldProps = FieldStateProps &
  DataAttrs & {
    /** the group's accessible name ("Position"); each field adds its axis */
    label: string;
    /** 2 to 4 components */
    value: readonly number[];
    /** one spec for every component, or one per component */
    spec: NumberSpec | readonly NumberSpec[];
    onChange: (next: number[], index: number) => void;
    /** once per drag of component `index`, before its first onChange */
    onDragStart?: (index: number) => void;
    /** once per drag that called onDragStart, after its last onChange */
    onDragEnd?: (end: DragEnd, index: number) => void;
    /** the axis glyphs; default X Y Z W */
    axes?: readonly string[];
    /** the owner's snap button is on */
    snap?: boolean;
    /** keep the components' ratio: a change of one scales the others */
    lock?: boolean;
    /** shows the lock button at the row's end; it reports the new state */
    onLockChange?: (lock: boolean) => void;
  };

export function VectorField(p: VectorFieldProps) {
  const n = p.value.length;
  /** the vector at the start of the drag in progress: a locked drag scales from it */
  const base = useRef<readonly number[] | null>(null);

  const change = (i: number, v: number) => {
    const next = p.lock
      ? scaleLocked(base.current ?? p.value, i, v, (j, x) => clampValue(specAt(p.spec, j), x))
      : withComponent(p.value, i, v);
    p.onChange(next, i);
  };
  const dragStart = (i: number) => {
    base.current = p.value;
    p.onDragStart?.(i);
  };
  const dragEnd = (end: DragEnd, i: number) => {
    base.current = null;
    p.onDragEnd?.(end, i);
  };

  return (
    <div className="vn-num-vector" role="group" aria-label={p.label} {...dataAttrs(p)}>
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
          onChange={(nv) => change(i, nv)}
          onDragStart={() => dragStart(i)}
          onDragEnd={(end) => dragEnd(end, i)}
        />
      ))}
      {p.onLockChange && (
        <button
          type="button"
          className="vn-vector-lock"
          aria-label={`${p.label}: keep ratio`}
          title={`${p.label}: keep ratio`}
          aria-pressed={!!p.lock}
          disabled={p.disabled}
          onClick={() => p.onLockChange!(!p.lock)}
        >
          <svg viewBox="0 0 10 10" aria-hidden="true">
            {p.lock ? (
              <path d="M4.2 3.4 5.4 2.2a1.7 1.7 0 0 1 2.4 2.4L6.6 5.8M5.8 6.6 4.6 7.8a1.7 1.7 0 0 1-2.4-2.4L3.4 4.2M3.9 6.1l2.2-2.2" />
            ) : (
              <path d="M4.2 3.4 5.4 2.2a1.7 1.7 0 0 1 2.4 2.4L6.6 5.8M5.8 6.6 4.6 7.8a1.7 1.7 0 0 1-2.4-2.4L3.4 4.2" />
            )}
          </svg>
        </button>
      )}
    </div>
  );
}
