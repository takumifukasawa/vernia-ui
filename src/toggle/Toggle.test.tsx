// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, lifecycleLog, mount, pointer, type Mounted } from '../test-dom';
import { Checkbox, Switch, ToggleButton, type StrokeRow, type ToggleProps } from './Toggle';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

function toggle(Input: (p: ToggleProps) => React.ReactNode, stroke?: StrokeRow) {
  const l = lifecycleLog<boolean>();
  let v = false;
  const node = () => (
    <Input
      label="T"
      value={v}
      stroke={stroke}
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
  return { log: l.log, el: m.host.querySelector('button')! };
}

it('Switch: a sideways swipe is start, change, end (commit); a click toggles with onChange only', () => {
  const { log, el } = toggle(Switch);
  dragX(el, 50, [60, 70]);
  expect(log).toEqual(['start', 'change true', 'end commit']);
  log.length = 0;
  dragX(el, 50, [50]);
  expect(log).toEqual(['change false']);
});

it('a stroke: the row where it started reports one start / end for the whole sweep', () => {
  const rows: string[] = [];
  const stroke: StrokeRow = {
    begin: (s) => rows.push(`begin ${s}`),
    move: () => {},
    end: () => rows.push('end'),
  };
  const { log, el } = toggle(ToggleButton, stroke);
  pointer(el, 'pointerdown', 10, 10);
  pointer(el, 'pointermove', 10, 30);
  pointer(el, 'pointermove', 10, 60);
  pointer(el, 'pointerup', 10, 60);
  expect(log).toEqual(['start', 'end commit']);
  expect(rows).toEqual(['begin true', 'end']);
});

function mixedBox() {
  const changes: boolean[] = [];
  let mixed = true;
  let v = false;
  const node = () => (
    <Checkbox
      label="M"
      value={v}
      mixed={mixed}
      onChange={(n) => {
        changes.push(n);
        v = n;
        mixed = false;
        m!.render(node());
      }}
    />
  );
  m = mount(node());
  return { changes, el: m.host.querySelector('button')! };
}

it('Checkbox mixed: aria-checked is mixed; a click turns it on', () => {
  const { changes, el } = mixedBox();
  expect(el.getAttribute('aria-checked')).toBe('mixed');
  dragX(el, 50, [50]);
  expect(changes).toEqual([true]);
  expect(el.getAttribute('aria-checked')).toBe('true');
});

it('Checkbox mixed: a swipe to the left turns it off', () => {
  const { changes, el } = mixedBox();
  dragX(el, 50, [40, 20]);
  expect(changes).toEqual([false]);
  expect(el.getAttribute('aria-checked')).toBe('false');
});
