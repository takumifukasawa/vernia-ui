/**
 * The stroke demo: three columns of five toggles (Switch, Checkbox, ToggleButton). Press a toggle
 * and drag up / down over the rows: they all take the state the first one took. The rows a stroke
 * sweeps flash the soft accent (styles: lab.css).
 */
import { useRef, useState } from 'react';
import {
  applyStroke,
  Checkbox,
  inStroke,
  rowAtY,
  strokeRange,
  Switch,
  ToggleButton,
  type FieldStateProps,
  type StrokeRow,
  type ToggleLook,
} from 'vernia-ui';

const TOGGLE_LOOKS = {
  switch: Switch,
  checkbox: Checkbox,
  button: ToggleButton,
} as const;

const STROKE_ROWS = 5;
const START_ROWS: readonly boolean[] = [true, false, false, true, false];

/** One column of 5 toggles of one kind: a vertical stroke sets the rows it sweeps. */
function StrokeColumn({ look, state }: { look: ToggleLook; state: FieldStateProps }) {
  const [values, setValues] = useState<boolean[]>([...START_ROWS]);
  const [swept, setSwept] = useState<{ from: number; to: number } | null>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const live = useRef<{ before: boolean[]; start: number; state: boolean } | null>(null);
  const Toggle = TOGGLE_LOOKS[look];

  const strokeOf = (i: number): StrokeRow => ({
    begin(s) {
      live.current = { before: values, start: i, state: s };
      setValues(applyStroke(values, i, i, s));
      setSwept(strokeRange(i, i));
    },
    move(y) {
      const l = live.current;
      if (!l) return;
      const rects = cells.current.map((c) => {
        const r = c?.getBoundingClientRect();
        return { top: r?.top ?? 0, bottom: r?.bottom ?? 0 };
      });
      const at = rowAtY(y, rects);
      setValues(applyStroke(l.before, l.start, at, l.state));
      setSwept(strokeRange(l.start, at));
    },
    end() {
      live.current = null;
      setSwept(null);
    },
  });

  return (
    <div className="lab-stroke-col" data-look={look}>
      {values.map((v, i) => (
        <div
          key={i}
          ref={(el) => {
            cells.current[i] = el;
          }}
          className="lab-stroke-cell"
          data-swept={(swept && inStroke(i, swept)) || undefined}
        >
          <Toggle
            label={`Track ${i + 1} ${look}`}
            value={v}
            onChange={(nv) => setValues((vs) => vs.map((x, j) => (j === i ? nv : x)))}
            stroke={strokeOf(i)}
            inRow
            {...state}
          />
        </div>
      ))}
    </div>
  );
}

/** The stroke panel: a column of 5 rows per toggle input (Switch, Checkbox, ToggleButton). */
export function StrokeDemo(state: FieldStateProps) {
  return (
    <div className="lab-stroke" data-testid="toggle-stroke">
      <div className="lab-stroke-col lab-stroke-labels" aria-hidden="true">
        {Array.from({ length: STROKE_ROWS }, (_, i) => (
          <div key={i} className="lab-stroke-cell">
            {i + 1}
          </div>
        ))}
      </div>
      <StrokeColumn look="switch" state={state} />
      <StrokeColumn look="checkbox" state={state} />
      <StrokeColumn look="button" state={state} />
    </div>
  );
}
