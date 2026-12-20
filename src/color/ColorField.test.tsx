// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it } from 'vitest';
import { dragX, fire, key, lifecycleLog, mount, type Mounted } from '../test-dom';
import { ColorField, type ColorFieldProps } from './ColorField';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

function field(extra: Partial<ColorFieldProps> = {}, start = '#336699') {
  const l = lifecycleLog<string>();
  let v = start;
  const node = () => (
    <ColorField
      label="C"
      value={v}
      onChange={(n) => {
        l.log.push(`change ${n}`);
        v = n;
        m!.render(node());
      }}
      onDragStart={l.onDragStart}
      onDragEnd={l.onDragEnd}
      {...extra}
    />
  );
  m = mount(node());
  const input = m.host.querySelector('input')!;
  return { log: l.log, host: m.host, input, value: () => v };
}

function type(input: HTMLInputElement, text: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    set.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

it('typing calls onChange once, on Enter', () => {
  const { log, input } = field();
  type(input, '#ff');
  type(input, '#ff0000');
  expect(log).toEqual([]);
  key(input, 'Enter');
  expect(log).toEqual(['change #ff0000']);
});

it('an invalid commit keeps the text by default', () => {
  const { log, input } = field();
  type(input, 'nope');
  key(input, 'Enter');
  expect(input.value).toBe('nope');
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(log).toEqual([]);
});

it('invalidCommit="revert": Enter and blur on junk show the value again', () => {
  const { log, input } = field({ invalidCommit: 'revert' });
  type(input, 'nope');
  key(input, 'Enter');
  expect(input.value).toBe('#336699');
  expect(input.getAttribute('aria-invalid')).not.toBe('true');
  type(input, 'junk');
  act(() => input.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
  expect(input.value).toBe('#336699');
  expect(log).toEqual([]);
});

it('without picker the swatch is not a button', () => {
  const { host } = field();
  expect(host.querySelector('button.vn-color-swatch')).toBeNull();
});

it('picker: the swatch opens a popover without alpha; a plane drag is one bracketed edit', () => {
  const { log, host } = field({ picker: true });
  fire(host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  expect(host.querySelector('.vn-color-popover')).not.toBeNull();
  expect(host.querySelector('.vn-color-pick-strip[data-channel="a"]')).toBeNull();
  expect(host.querySelectorAll('.vn-color-numbers [role="spinbutton"]')).toHaveLength(3);
  dragX(host.querySelector('.vn-color-plane')!, 50, [60, 70]);
  expect(log[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
  expect(log.slice(1, -1).every((e) => /^change #[0-9a-f]{6}$/.test(e))).toBe(true);
});

it('picker: Escape restores the colour it opened with and closes', () => {
  const { host, value } = field({ picker: true });
  fire(host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  dragX(host.querySelector('.vn-color-plane')!, 50, [60]);
  expect(value()).not.toBe('#336699');
  key(host.querySelector('.vn-color-plane')!, 'Escape');
  expect(value()).toBe('#336699');
  expect(host.querySelector('.vn-color-popover')).toBeNull();
});

it('picker: the hue survives a grey', () => {
  const { host, value } = field({ picker: true }, '#00ff00');
  fire(host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  const fields = host.querySelectorAll<HTMLElement>('.vn-color-numbers [role="spinbutton"]');
  const s = fields[1]!;
  // saturation to 0 (grey), then back up: the hue is still green's
  for (let i = 0; i < 20; i++) key(s, 'ArrowDown', { shiftKey: true });
  expect(value()).toBe('#ffffff');
  key(s, 'ArrowUp', { shiftKey: true });
  expect(value()).toMatch(/^#..ff/);
  expect(fields[0]!.getAttribute('aria-valuenow')).toBe('120');
});
