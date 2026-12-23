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

it('id and data-* go to the button; the visible text toggles on click, not when disabled', () => {
  const log: boolean[] = [];
  m = mount(
    <Checkbox label="Loop" value={false} onChange={(v) => log.push(v)} id="loop" data-testid="t">
      Loop
    </Checkbox>,
  );
  const btn = m.host.querySelector('button')!;
  expect(btn.id).toBe('loop');
  expect(btn.getAttribute('data-testid')).toBe('t');
  expect(btn.getAttribute('aria-label')).toBe('Loop');
  const text = m.host.querySelector<HTMLElement>('.vn-toggle-text')!;
  text.click();
  expect(log).toEqual([true]);
  m.render(
    <Switch label="On" value={false} onChange={(v) => log.push(v)} disabled>
      On
    </Switch>,
  );
  m.host.querySelector<HTMLElement>('.vn-toggle-text')!.click();
  expect(log).toEqual([true]);
});

it('a mixed checkbox: a click on its text turns it on', () => {
  const log: boolean[] = [];
  m = mount(
    <Checkbox label="All" value={false} mixed onChange={(v) => log.push(v)}>
      All
    </Checkbox>,
  );
  m.host.querySelector<HTMLElement>('.vn-toggle-text')!.click();
  expect(log).toEqual([true]);
});

it('no children: no text element', () => {
  m = mount(<Switch label="S" value={false} onChange={() => {}} />);
  expect(m.host.querySelector('.vn-toggle-text')).toBeNull();
});

it.each([Switch, Checkbox, ToggleButton])('tip replaces the built-in description', (Input) => {
  m = mount(<Input label="T" value={false} onChange={() => {}} tip="クリックで切り替え" />);
  const btn = () => m!.host.querySelector('button')!;
  expect(btn().title).toBe('クリックで切り替え');
  expect(btn().getAttribute('aria-label')).toBe('T');
  m.render(<Input label="T" value={false} onChange={() => {}} disabled tip="変更できません" />);
  expect(btn().title).toBe('変更できません');
  m.render(<Input label="T" value={false} onChange={() => {}} />);
  expect(btn().title).toContain('T: click');
});
