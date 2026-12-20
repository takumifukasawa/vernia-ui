// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { mount, type Mounted } from '../test-dom';
import { Segmented } from './Segmented';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

it('each item gets its tip, data-* and elementId; the strip gets id and data-*', () => {
  const chosen: string[] = [];
  m = mount(
    <Segmented
      aria-label="Mode"
      id="mode"
      data-testid="seg"
      value="dope"
      onChange={(id) => chosen.push(id)}
      items={[
        { id: 'dope', label: 'Dope', tip: 'Dope sheet', 'data-mode': 'dope', elementId: 'm-dope' },
        { id: 'curves', label: 'Curves', 'data-mode': 'curves' },
      ]}
    />,
  );
  const strip = m.host.querySelector('.vn-seg')!;
  expect(strip.id).toBe('mode');
  expect(strip.getAttribute('data-testid')).toBe('seg');
  const [a, b] = m.host.querySelectorAll<HTMLButtonElement>('.vn-seg-item');
  expect(a!.title).toBe('Dope sheet');
  expect(a!.id).toBe('m-dope');
  expect(a!.getAttribute('data-mode')).toBe('dope');
  expect(b!.hasAttribute('title')).toBe(false);
  expect(b!.hasAttribute('id')).toBe(false);
  b!.click();
  expect(chosen).toEqual(['curves']);
  expect(a!.getAttribute('role')).toBe('radio');
});
