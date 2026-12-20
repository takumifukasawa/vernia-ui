// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, key, lifecycleLog, mount, type Mounted } from '../test-dom';
import { VectorField } from './VectorField';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

it('one NumberField per component, named label + axis; a key on Y gives the new vector', () => {
  const got: [number[], number][] = [];
  m = mount(
    <VectorField
      label="Position"
      value={[0, 1, 2]}
      spec={{ step: 1, snap: 1, precision: 0 }}
      onChange={(next, i) => got.push([next, i])}
    />,
  );
  const group = m.host.querySelector('[role="group"]')!;
  expect(group.getAttribute('aria-label')).toBe('Position');
  const fields = [...m.host.querySelectorAll('[role="spinbutton"]')];
  expect(fields.map((f) => f.getAttribute('aria-label'))).toEqual([
    'Position X',
    'Position Y',
    'Position Z',
  ]);
  key(fields[1]!, 'ArrowUp');
  expect(got).toEqual([[[0, 2, 2], 1]]);
});

it('a drag on Z: start (index 2), changes of the whole vector, one end (commit, index 2)', () => {
  const l = lifecycleLog<string>();
  let v = [0, 0, 10];
  const node = () => (
    <VectorField
      label="Position"
      value={v}
      spec={{ step: 1, snap: 1, precision: 0 }}
      onChange={(next, i) => {
        l.onChange(`${i}:${next.join(',')}`);
        v = next;
        m!.render(node());
      }}
      onDragStart={(i) => l.log.push(`start ${i}`)}
      onDragEnd={(end, i) => l.log.push(`end ${end} ${i}`)}
    />
  );
  m = mount(node());
  const z = m.host.querySelectorAll('[role="spinbutton"]')[2]!;
  dragX(z, 50, [55, 60, 70]);
  expect(l.log[0]).toBe('start 2');
  expect(l.log.at(-1)).toBe('end commit 2');
  const changes = l.log.slice(1, -1);
  expect(changes.length).toBeGreaterThan(0);
  expect(changes.every((s) => /^change 2:0,0,\d+$/.test(s))).toBe(true);
});

it('lock: ↑ on X (0.1 → 0.2) scales Y the same (0.2 → 0.4); the lock button toggles', () => {
  const got: number[][] = [];
  const locks: boolean[] = [];
  m = mount(
    <VectorField
      label="Scale"
      value={[0.1, 0.2, 0]}
      spec={{ step: 0.1, snap: 0.1, precision: 2 }}
      lock
      onLockChange={(l) => locks.push(l)}
      onChange={(next) => got.push(next)}
    />,
  );
  key(m.host.querySelectorAll('[role="spinbutton"]')[0]!, 'ArrowUp');
  expect(got).toEqual([[0.2, 0.4, 0]]);
  const btn = m.host.querySelector('button[aria-pressed]')!;
  expect(btn.getAttribute('aria-pressed')).toBe('true');
  (btn as HTMLButtonElement).click();
  expect(locks).toEqual([false]);
});

it('lock: a drag scales from the vector at its start', () => {
  let v = [1, 2];
  const got: number[][] = [];
  const node = () => (
    <VectorField
      label="Size"
      value={v}
      spec={{ step: 1, snap: 1, precision: 0 }}
      lock
      onChange={(next) => {
        got.push(next);
        v = next;
        m!.render(node());
      }}
    />
  );
  m = mount(node());
  dragX(m.host.querySelectorAll('[role="spinbutton"]')[0]!, 50, [60, 70, 80]);
  expect(got.length).toBeGreaterThan(0);
  expect(got.every(([x, y]) => Math.abs(y! - 2 * x!) < 1e-6)).toBe(true);
});
