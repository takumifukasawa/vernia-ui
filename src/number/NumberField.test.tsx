// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, fire, key, lifecycleLog, mount, pointer, type Mounted } from '../test-dom';
import { NumberField } from './NumberField';
import type { NumberSpec } from './number-model';

const FREE: NumberSpec = { step: 1, snap: 1, precision: 0 };
const RANGED: NumberSpec = { min: 0, max: 100, step: 1, snap: 1, precision: 0 };

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

/** A field whose value follows onChange; the log records the lifecycle in order. */
function field(spec: NumberSpec, value: number) {
  const l = lifecycleLog<number>();
  let v = value;
  const node = () => (
    <NumberField
      label="X"
      spec={spec}
      value={v}
      onChange={(n) => {
        l.onChange(n);
        v = n;
        m!.render(node());
      }}
      onDragStart={l.onDragStart}
      onDragEnd={l.onDragEnd}
    />
  );
  m = mount(node());
  const box = m.host.querySelector('[role="spinbutton"]')!;
  return { log: l.log, box, host: m.host };
}

const starts = (log: string[]) => log.filter((s) => s === 'start').length;
const ends = (log: string[]) => log.filter((s) => s.startsWith('end')).length;

it('a drag: start, its changes, then one end (commit)', () => {
  const { log, box } = field(FREE, 10);
  dragX(box, 50, [55, 60, 70]);
  expect(log[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
  expect(log.slice(1, -1).every((s) => s.startsWith('change'))).toBe(true);
  expect(log.length).toBeGreaterThan(2);
  expect([starts(log), ends(log)]).toEqual([1, 1]);
});

it('Escape mid-drag that changed the value: onChange with the start value, then end (cancel)', () => {
  const { log, box } = field(FREE, 10);
  dragX(box, 50, [60, 70], false);
  key(box, 'Escape');
  pointer(box, 'pointerup', 70);
  expect(log.slice(-2)).toEqual(['change 10', 'end cancel']);
  expect([starts(log), ends(log)]).toEqual([1, 1]);
});

it('Escape mid-drag that left the value as it started: only end (cancel)', () => {
  const { log, box } = field(FREE, 10);
  // there and back: the value is the start value again
  dragX(box, 50, [60, 50], false);
  expect(log.at(-1)).toBe('change 10');
  const before = log.length;
  key(box, 'Escape');
  expect(log.slice(before)).toEqual(['end cancel']);
});

it('lost pointer capture mid-drag ends it (lost)', () => {
  const { log, box } = field(FREE, 10);
  dragX(box, 50, [60, 70], false);
  pointer(box, 'lostpointercapture', 70);
  expect(log.at(-1)).toBe('end lost');
  expect([starts(log), ends(log)]).toEqual([1, 1]);
});

it('a window blur or an unmount mid-drag ends it (lost)', () => {
  const a = field(FREE, 10);
  dragX(a.box, 50, [60], false);
  fire(window, new Event('blur'));
  pointer(a.box, 'pointermove', 80);
  pointer(a.box, 'pointerup', 80);
  expect(a.log.at(-1)).toBe('end lost');
  expect([starts(a.log), ends(a.log)]).toEqual([1, 1]);
  m!.unmount();

  const b = field(FREE, 10);
  dragX(b.box, 50, [60], false);
  m!.unmount();
  m = null;
  expect(b.log.at(-1)).toBe('end lost');
});

it('a click without moving types: no lifecycle, no change', () => {
  const { log, box, host } = field(FREE, 10);
  dragX(box, 50, [51]);
  expect(log).toEqual([]);
  expect(host.querySelector('input')).not.toBeNull();
});

it('arrow keys and the step buttons call only onChange', () => {
  const { log, box, host } = field(FREE, 10);
  key(box, 'ArrowUp');
  fire(host.querySelector('[data-side="inc"]')!, new MouseEvent('click', { bubbles: true }));
  expect(log).toEqual(['change 11', 'change 12']);
});

it('a ranged press away from the value line: start comes before the jump (its first change)', () => {
  // value 10 of 0..100 on a 200 px field: the line is at x = 20; the press at 150 jumps to ~75
  const { log, box } = field(RANGED, 10);
  dragX(box, 150, [154]);
  expect(log[0]).toBe('start');
  expect(Number(log[1]?.split(' ')[1])).toBeGreaterThan(70);
  expect(log.at(-1)).toBe('end commit');
});

it('modifier keys mid-drag do not start another drag', () => {
  const { log, box } = field(FREE, 10);
  dragX(box, 50, [60], false);
  fire(window, new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', shiftKey: true }));
  fire(window, new KeyboardEvent('keydown', { key: 'q', code: 'KeyQ' }));
  fire(window, new KeyboardEvent('keyup', { key: 'q', code: 'KeyQ' }));
  pointer(box, 'pointermove', 70);
  pointer(box, 'pointerup', 70);
  expect([starts(log), ends(log)]).toEqual([1, 1]);
});
