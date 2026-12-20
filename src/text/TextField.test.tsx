// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { mount, type Mounted } from '../test-dom';
import { TextField } from './TextField';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

it('TextField: a text input with spell check and autocomplete off; numeric sets the keypad hint', () => {
  m = mount(<TextField aria-label="Name" numeric defaultValue="1.5" />);
  const i = m.host.querySelector('input')!;
  expect(i.type).toBe('text');
  expect(i.inputMode).toBe('decimal');
  expect(i.getAttribute('spellcheck')).toBe('false');
  expect(i.getAttribute('autocomplete')).toBe('off');
});

it('invalid sets aria-invalid; disabled wins over invalid', () => {
  m = mount(<TextField aria-label="A" invalid />);
  expect(m.host.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
  m.render(<TextField aria-label="A" invalid disabled />);
  const i = m.host.querySelector('input')!;
  expect(i.disabled).toBe(true);
  expect(i.getAttribute('aria-invalid')).toBeNull();
});
