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

it('picker: Escape mid-drag puts the colour back, ends the drag as cancel and keeps the popover', () => {
  const { log, host, value } = field({ picker: true });
  fire(host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  const plane = host.querySelector('.vn-color-plane')!;
  dragX(plane, 50, [60, 70], false);
  expect(value()).not.toBe('#336699');
  key(plane, 'Escape');
  expect(value()).toBe('#336699');
  expect(log[0]).toBe('start');
  expect(log.slice(-2)).toEqual(['change #336699', 'end cancel']);
  expect(host.querySelector('.vn-color-popover')).not.toBeNull();
  // the release after the cancel ends nothing more; a second Escape closes
  fire(plane, new PointerEvent('pointerup', { bubbles: true }));
  expect(log.filter((e) => e.startsWith('end'))).toEqual(['end cancel']);
  key(plane, 'Escape');
  expect(host.querySelector('.vn-color-popover')).toBeNull();
});

it('picker: a strip drag cancelled by Escape before it changed anything calls no onChange', () => {
  const { log, host } = field({ picker: true });
  fire(host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  const strip = host.querySelector('.vn-color-pick-strip')!;
  dragX(strip, 50, [], false);
  log.length = 0;
  dragX(strip, 50, [], false);
  key(strip, 'Escape');
  expect(log).toEqual(['end cancel']);
});

function blurTo(input: HTMLInputElement, to: Element | null) {
  act(() => input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: to })));
}

it('onInvalidCommit hears the text before a revert clears it', () => {
  const heard: string[] = [];
  const { input } = field({ invalidCommit: 'revert', onInvalidCommit: (t) => heard.push(t) });
  type(input, '#12');
  key(input, 'Enter');
  expect(heard).toEqual(['#12']);
  expect(input.value).toBe('#336699');
});

it('picker: focus going to the swatch keeps unfinished text; closing gives it back to the text', () => {
  const heard: string[] = [];
  const { host, input } = field({
    picker: true,
    invalidCommit: 'revert',
    onInvalidCommit: (t) => heard.push(t),
  });
  const swatch = host.querySelector<HTMLElement>('.vn-color-swatch')!;
  input.focus();
  type(input, '#12');
  blurTo(input, swatch);
  fire(swatch, new MouseEvent('click', { bubbles: true }));
  expect(input.value).toBe('#12');
  key(host.querySelector('.vn-color-plane')!, 'Escape');
  expect(host.querySelector('.vn-color-popover')).toBeNull();
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe('#12');
  expect(heard).toEqual([]);
  // leaving it elsewhere commits it as usual
  blurTo(input, null);
  expect(heard).toEqual(['#12']);
  expect(input.value).toBe('#336699');
});

it('picker: a colour picked in the popover replaces unfinished text', () => {
  const { host, input, value } = field({ picker: true });
  const swatch = host.querySelector<HTMLElement>('.vn-color-swatch')!;
  type(input, '#12');
  blurTo(input, swatch);
  fire(swatch, new MouseEvent('click', { bubbles: true }));
  dragX(host.querySelector('.vn-color-plane')!, 50, [60]);
  expect(input.value).toBe(value());
});
