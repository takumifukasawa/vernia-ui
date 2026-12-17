// @vitest-environment jsdom
// The Knob kind renders its variants, rows and states (visual-only lab: a render smoke).
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { InputsLabPage } from './InputsLabPage';
import { KNOB_KIND } from './knob-kind';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    vi.fn(function () {
      return { observe() {}, unobserve() {}, disconnect() {} };
    }),
  );
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it('the Inputs lab shows the Knob variants (F, the first candidate, first; then A to E), the rows and the states', () => {
  act(() => root.render(<InputsLabPage kinds={[KNOB_KIND]} />));
  const kind = host.querySelector('section[data-kind="knob"]')!;
  const cards = [...kind.querySelectorAll('.lab-variant[data-variant]')];
  expect(cards.map((c) => c.getAttribute('data-variant'))).toEqual(['F', 'A', 'B', 'C', 'D', 'E']);
  for (const c of cards) {
    // a row-size knob and a big one, on the shared value
    const knobs = [...c.querySelectorAll('[role="slider"].vn-knob-knob')];
    expect(knobs).toHaveLength(2);
    expect(knobs.map((k) => k.getAttribute('aria-valuenow'))).toEqual(['0.42', '0.42']);
    expect(c.querySelector('.vn-knob[data-size="big"]')).not.toBeNull();
    // no words: only the number readout, and no fader until pressed
    expect(c.querySelector('.vn-knob-knob')!.textContent).toBe('');
    expect(c.querySelector('.vn-knob-readout')!.textContent).toBe('0.42');
    expect(c.querySelector('.vn-knob-fader')).toBeNull();
  }
  expect(kind.querySelectorAll('[data-testid="lab-rows-knob"] [role="slider"]')).toHaveLength(6);
  const trios = [...kind.querySelectorAll('[data-testid="lab-states-knob"] .lab-state-trio')];
  expect(trios).toHaveLength(6);
  for (const t of trios) {
    const [n, d, i] = [...t.querySelectorAll('.lab-state-cell')];
    expect(n!.querySelector('[data-field-state]')).toBeNull();
    const dk = d!.querySelector('.vn-knob-knob')!;
    expect(dk.getAttribute('data-field-state')).toBe('disabled');
    expect(dk.getAttribute('tabindex')).toBe('-1');
    expect(i!.querySelector('.vn-knob-knob[data-field-state="invalid"]')).not.toBeNull();
  }
});
