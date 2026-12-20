// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { key, lifecycleLog, mount, pointer, type Mounted } from '../test-dom';
import { Knob, type KnobMode } from './Knob';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

function knob(mode: KnobMode) {
  const l = lifecycleLog<number>();
  let v = 0.5;
  const node = () => (
    <Knob
      label="K"
      mode={mode}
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
  return { log: l.log, el: m.host.querySelector('[role="slider"]')! };
}

it('plain: a vertical drag is start, changes, end (commit); a click is nothing', () => {
  const { log, el } = knob('plain');
  pointer(el, 'pointerdown', 10, 100);
  pointer(el, 'pointerup', 10, 100);
  expect(log).toEqual([]);
  pointer(el, 'pointerdown', 10, 100);
  pointer(el, 'pointermove', 10, 90);
  pointer(el, 'pointermove', 10, 80);
  pointer(el, 'pointerup', 10, 80);
  expect(log[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
  expect(log.slice(1, -1).every((s) => s.startsWith('change'))).toBe(true);
});

it('plain: Escape mid-drag restores the start value, then ends (cancel)', () => {
  const { log, el } = knob('plain');
  pointer(el, 'pointerdown', 10, 100);
  pointer(el, 'pointermove', 10, 80);
  key(el, 'Escape');
  expect(log.slice(-2)).toEqual(['change 0.5', 'end cancel']);
});
