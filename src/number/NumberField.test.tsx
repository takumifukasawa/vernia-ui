// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, fire, key, lifecycleLog, mount, pointer, type Mounted } from '../test-dom';
import { NumberField, type NumberFieldProps } from './NumberField';
import type { NumberSpec } from './number-model';

const FREE: NumberSpec = { step: 1, snap: 1, precision: 0 };
const RANGED: NumberSpec = { min: 0, max: 100, step: 1, snap: 1, precision: 0 };

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

/** A field whose value follows onChange; the log records the lifecycle in order. */
function field(spec: NumberSpec, value: number, extra: Partial<NumberFieldProps> = {}) {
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
      {...extra}
    />
  );
  m = mount(node());
  const box = m.host.querySelector('[role="spinbutton"], [role="slider"]')!;
  // a 100 px wide box at x 0..100
  (box as HTMLElement).getBoundingClientRect = () => new DOMRect(0, 0, 100, 18);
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

it('typed={false}: a click sets the value under the pointer, no text, no lifecycle; the box is a slider', () => {
  const { log, box, host } = field(RANGED, 10, { typed: false });
  expect(box.getAttribute('role')).toBe('slider');
  pointer(box, 'pointerdown', 70);
  pointer(box, 'pointerup', 70);
  expect(log).toEqual(['change 70']);
  expect(host.querySelector('input')).toBeNull();
  key(box, 'Enter');
  key(box, '=', { metaKey: true, ctrlKey: true });
  expect(host.querySelector('input')).toBeNull();
  // a drag still brackets its changes
  dragX(box, 30, [40, 50]);
  expect(log.slice(1)[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
});

it('typed={false} with snap: the click lands on the snap interval', () => {
  const { log, box } = field({ ...RANGED, snap: 25 }, 10, { typed: false, snap: true });
  pointer(box, 'pointerdown', 62);
  pointer(box, 'pointerup', 62);
  expect(log).toEqual(['change 50']);
});

it('a click still opens the text by default', () => {
  const { box, host } = field(RANGED, 10);
  pointer(box, 'pointerdown', 70);
  pointer(box, 'pointerup', 70);
  expect(host.querySelector('input')).not.toBeNull();
});

it('Home / End go to min / max; PageUp / PageDown move ten steps', () => {
  const { log, box } = field(RANGED, 50);
  key(box, 'Home');
  key(box, 'End');
  key(box, 'PageDown');
  key(box, 'PageUp');
  expect(log).toEqual(['change 0', 'change 100', 'change 90', 'change 100']);
});

it('valueText sets aria-valuetext', () => {
  const { box } = field(RANGED, 42, { valueText: (v) => `${v} percent` });
  expect(box.getAttribute('aria-valuetext')).toBe('42 percent');
});

it('fixedPrecision shows every decimal; data-* lands on the root for data-force', () => {
  const { box, host } = field({ ...FREE, precision: 2, fixedPrecision: true }, 1, {
    'data-force': 'hover',
  });
  expect(box.textContent).toBe('1.00');
  expect(host.querySelector('.vn-num')!.getAttribute('data-force')).toBe('hover');
});

const dblclick = (el: Element) => fire(el, new MouseEvent('dblclick', { bubbles: true }));

it('without track, defaultValue or scale: the accent bar, no strip, no reset', () => {
  const { log, box, host } = field(RANGED, 40);
  expect(host.querySelector('.vn-num-bar')).not.toBeNull();
  expect(host.querySelector('.vn-num-track')).toBeNull();
  expect(host.querySelector('.vn-num')!.hasAttribute('data-track')).toBe(false);
  expect((host.querySelector('.vn-num-line') as HTMLElement).style.left).toBe('40%');
  expect(box.getAttribute('title')).not.toContain('double-click');
  pointer(box, 'pointerdown', 50);
  pointer(box, 'pointerup', 50);
  dblclick(host.querySelector('input')!);
  key(box, 'Backspace');
  expect(log).toEqual([]);
  // the double-click did not close the text
  expect(host.querySelector('input')).not.toBeNull();
});

it('track: a colour strip instead of the accent bar, the line at the value; ignored without a range', () => {
  const ramp = 'linear-gradient(90deg, rgb(0, 0, 255), rgb(255, 160, 0))';
  const { host } = field(RANGED, 25, { track: ramp });
  const strip = host.querySelector('.vn-num-track') as HTMLElement;
  expect(strip.style.background).toContain('linear-gradient');
  expect(host.querySelector('.vn-num-bar')).toBeNull();
  expect(host.querySelector('.vn-num')!.hasAttribute('data-track')).toBe(true);
  const line = host.querySelector('.vn-num-line') as HTMLElement;
  expect(line.style.getPropertyValue('--vn-num-at')).toBe('0.25');
  // the text is not on the ramp: it is a sibling of the strip, not inside it
  expect(strip.childElementCount).toBe(0);
  m!.unmount();
  m = null;
  const free = field(FREE, 25, { track: ramp });
  expect(free.host.querySelector('.vn-num-track')).toBeNull();
  expect(free.host.querySelector('.vn-num')!.hasAttribute('data-track')).toBe(false);
});

it('log scale: the line, a seek click and a drag follow the log position', () => {
  const kelvin: NumberSpec = {
    min: 2000,
    max: 50000,
    step: 50,
    snap: 100,
    precision: 0,
    scale: 'log',
  };
  const a = field(kelvin, 10000, { typed: false });
  expect((a.host.querySelector('.vn-num-line') as HTMLElement).style.left).toBe('50%');
  // a click at x 25 of 100: 2000 * 25 ^ 0.25
  pointer(a.box, 'pointerdown', 25);
  pointer(a.box, 'pointerup', 25);
  expect(a.log).toHaveLength(1);
  expect(Number(a.log[0]!.split(' ')[1])).toBeCloseTo(2000 * 25 ** 0.25, 3);
  m!.unmount();
  // a drag from the line at 50 by +25 px at x1: a quarter of the range in log space
  const b = field(kelvin, 10000);
  dragX(b.box, 50, [53, 75]);
  expect(Number(b.log.at(-2)!.split(' ')[1])).toBeCloseTo(2000 * 25 ** 0.75, -1);
  // keys stay in real units: one step = 1 % of 48000
  key(b.box, 'Home');
  key(b.box, 'ArrowUp');
  expect(b.log.slice(-2)).toEqual(['change 2000', 'change 2480']);
});

it('reset: the double-click after a click that opened the text sets the default once, no commit', () => {
  const { log, box, host } = field(RANGED, 40, { defaultValue: 50 });
  expect(box.getAttribute('title')).toContain('double-click resets to 50');
  // the first click opens the text; the second lands on the input
  pointer(box, 'pointerdown', 70);
  pointer(box, 'pointerup', 70);
  const input = host.querySelector('input')!;
  expect(input).not.toBeNull();
  dblclick(input);
  expect(log).toEqual(['change 50']);
  expect(host.querySelector('input')).toBeNull();
  // the field box has the focus back, so the keys go on working
  expect(document.activeElement).toBe(host.querySelector('[role="spinbutton"]'));
});

it('reset: none when already the default; Backspace resets too; the step buttons do not reset', () => {
  const { log, box, host } = field(RANGED, 50, { defaultValue: 50 });
  dblclick(box);
  expect(log).toEqual([]);
  const inc = host.querySelector('[data-side="inc"]')!;
  fire(inc, new MouseEvent('click', { bubbles: true }));
  fire(inc, new MouseEvent('click', { bubbles: true }));
  dblclick(inc);
  expect(log).toEqual(['change 51', 'change 52']);
  key(box, 'Backspace');
  expect(log).toEqual(['change 51', 'change 52', 'change 50']);
});

it('reset after a drag release is not a double-click; later it is', () => {
  const { log, box } = field(RANGED, 10, { defaultValue: 50, typed: false });
  dragX(box, 10, [14, 30]);
  const n = log.length;
  dblclick(box);
  expect(log.length).toBe(n);
  expect([starts(log), ends(log)]).toEqual([1, 1]);
});

it('reset with typed={false}: one change, no drag callbacks', () => {
  const { log, box } = field(RANGED, 10, { defaultValue: 50, typed: false });
  // the first click of the double-click seeks (its own change); the double-click resets
  pointer(box, 'pointerdown', 80);
  pointer(box, 'pointerup', 80);
  pointer(box, 'pointerdown', 80);
  pointer(box, 'pointerup', 80);
  dblclick(box);
  expect(log).toEqual(['change 80', 'change 50']);
});

it('reset clamps the default and does nothing when disabled', () => {
  const a = field(RANGED, 10, { defaultValue: 500 });
  dblclick(a.box);
  expect(a.log).toEqual(['change 100']);
  m!.unmount();
  const b = field(RANGED, 10, { defaultValue: 50, disabled: true });
  dblclick(b.box);
  key(b.box, 'Delete');
  expect(b.log).toEqual([]);
});

it('tip, typingTip and stepLabels replace the built-in English, and nothing else changes', () => {
  const { box, host } = field(RANGED, 40, {
    defaultValue: 50,
    tip: 'ドラッグで調整',
    typingTip: '数値か式',
    stepLabels: { decrease: '減らす', increase: '増やす' },
  });
  expect(box.getAttribute('title')).toBe('ドラッグで調整');
  expect(box.getAttribute('aria-label')).toBe('X');
  const steps = [...host.querySelectorAll('.vn-num-step')];
  expect(steps.map((b) => b.getAttribute('title'))).toEqual(['減らす', '増やす']);
  expect(steps.map((b) => b.getAttribute('aria-label'))).toEqual(['減らす', '増やす']);
  key(box, 'Enter');
  expect(host.querySelector('input')!.title).toBe('数値か式');
  expect(host.querySelector('input')!.getAttribute('aria-label')).toBe('X');
});

it('tip also replaces the read-only description, and an empty one shows none', () => {
  const a = field(RANGED, 40, { disabled: true, tip: '変更できません' });
  expect(a.box.getAttribute('title')).toBe('変更できません');
  m!.unmount();
  expect(field(RANGED, 40, { tip: '' }).box.getAttribute('title')).toBe('');
});
