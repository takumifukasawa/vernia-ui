// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { mount, pointer, type Mounted } from '../test-dom';
import { Button, IconButton } from './Button';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

it('Button: type button, the variant and tip as attributes, a click calls onClick', () => {
  let clicks = 0;
  m = mount(
    <Button variant="primary" tip="Render the shot" onClick={() => clicks++}>
      Render
    </Button>,
  );
  const b = m.host.querySelector('button')!;
  expect(b.type).toBe('button');
  expect(b.dataset.variant).toBe('primary');
  expect(b.title).toBe('Render the shot');
  expect(b.className).toBe('vn-btn');
  b.click();
  expect(clicks).toBe(1);
});

it('IconButton: label is the accessible name and the tip', () => {
  m = mount(
    <IconButton label="Delete" variant="ghost">
      <svg />
    </IconButton>,
  );
  const b = m.host.querySelector('button')!;
  expect(b.getAttribute('aria-label')).toBe('Delete');
  expect(b.title).toBe('Delete');
  expect(b.className).toBe('vn-btn vn-icon-btn');
});

it('a disabled Button takes no clicks', () => {
  let clicks = 0;
  m = mount(
    <Button disabled onClick={() => clicks++}>
      Go
    </Button>,
  );
  const b = m.host.querySelector('button')!;
  pointer(b, 'pointerdown', 5);
  b.click();
  expect(clicks).toBe(0);
});
