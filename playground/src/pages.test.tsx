// @vitest-environment jsdom
// The playground pages render without throwing (a visual lab: render smoke, no interaction tests).
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { HEADING_OPTIONS } from './guidelines/heading-options';
import { composeHash } from './guidelines/route';
import { DEFAULT_LOOK, LOOK_PRESETS, applyPreset, lookCssVars, lookToHash } from './look/look';
import { InputsLabPage } from './inputs/InputsLabPage';
import { BasicsPage } from './pages/BasicsPage';
import { NumberFieldPage } from './pages/NumberFieldPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  // jsdom has no ResizeObserver; a no-op one is enough to render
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

/**
 * No words in a colour popover: the only text is the H S V A number fields' (an axis glyph, a
 * number and its unit each, like NumberField's X Y Z).
 */
function expectOnlyNumbersText(pop: Element) {
  const numbers = pop.querySelector('.vn-color-numbers');
  expect(numbers).not.toBeNull();
  expect(numbers!.textContent).toMatch(/^H\d+°S\d+%V\d+%A\d+%$/);
  const rest = pop.cloneNode(true) as Element;
  rest.querySelector('.vn-color-numbers')!.remove();
  expect(rest.textContent).toBe('');
}

describe('playground pages render', () => {
  it('the NumberField page renders its fields and the snap button', () => {
    act(() => root.render(<NumberFieldPage />));
    expect(host.querySelectorAll('[role="spinbutton"]').length).toBeGreaterThan(5);
    expect(host.querySelector('button[aria-pressed]')).not.toBeNull();
    // Develop: colour ramps (temperature on a log scale) and double-click reset
    expect(host.querySelectorAll('.vn-num-track').length).toBeGreaterThan(3);
    const temp = host.querySelector('[aria-label="Temperature"]')!;
    expect(temp.getAttribute('title')).toContain('double-click resets to 6500K');
  });

  it('the Basics page renders buttons, text fields, vectors of 2 to 4 and a mixed checkbox', () => {
    act(() => root.render(<BasicsPage />));
    expect(host.querySelectorAll('.vn-btn').length).toBeGreaterThan(5);
    expect(host.querySelectorAll('input.vn-text').length).toBe(3);
    const groups = [...host.querySelectorAll('.vn-num-vector[role="group"]')];
    expect(groups.map((g) => g.querySelectorAll('[role="spinbutton"]').length)).toEqual([
      2, 3, 3, 4,
    ]);
    expect(host.querySelector('[aria-checked="mixed"]')).not.toBeNull();
    expect(host.querySelector('.vn-toggle-text')!.textContent).toBe('Loop playback');
    expect(host.querySelector<HTMLElement>('.vn-seg-item')!.title).toMatch(/^Dope sheet/);
    const seek = host.querySelector('[role="slider"][aria-label="Seek"]')!;
    expect(seek.getAttribute('aria-valuetext')).toBe('0:12');
    expect(host.querySelector('[aria-label="Exposure"]')!.textContent).toBe('1.00EV');
  });

  it('the Inputs lab shows eight working colour variants and their Inspector rows', () => {
    act(() => root.render(<InputsLabPage />));
    const kind = host.querySelector('section[data-kind="color"]')!;
    const cards = [...kind.querySelectorAll('.lab-variant')];
    expect(cards.map((c) => c.getAttribute('data-variant'))).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'H',
    ]);
    for (const c of cards) expect(c.closest('.lab-themed')).not.toBeNull();
    // A: swatch button that opens the popover + hex field
    expect(cards[0]!.querySelector('button.vn-color-swatch[aria-expanded="false"]')).not.toBeNull();
    expect((cards[0]!.querySelector('.vn-color-hex input') as HTMLInputElement).value).toBe(
      '#f5a524d9',
    );
    // B: one draggable field with the four channel strips
    expect(cards[1]!.querySelectorAll('.vn-cdrag[role="slider"] .vn-cdrag-strip')).toHaveLength(4);
    // C: open in its card: four strips under the row
    expect(cards[2]!.querySelectorAll('.vn-cstrips-strip[role="slider"]')).toHaveLength(4);
    // no visible words as hints inside the prototypes: only the hex value is text
    for (const c of cards) {
      const proto = c.querySelector('.vn-color-row, .vn-cdrag, .vn-cstrips, .vn-row')!;
      expect(proto.textContent!.replace(/#[0-9a-f]{6,8}/g, '').trim()).toBe('');
    }
    // the Inspector-like rows: one row per variant; C is closed there
    const rows = kind.querySelector('[data-testid="lab-rows-color"]')!;
    expect(rows.querySelectorAll('.pg-field')).toHaveLength(8);
    expect(rows.querySelector('.vn-cstrips-strip')).toBeNull();
  });

  it('every colour variant renders normal, disabled and invalid', () => {
    act(() => root.render(<InputsLabPage />));
    const kind = host.querySelector('section[data-kind="color"]')!;
    expect(
      kind.querySelector('[data-testid="lab-state-switch-color"] [role="tab"]'),
    ).not.toBeNull();
    const states = kind.querySelector('[data-testid="lab-states-color"]')!;
    const trios = [...states.querySelectorAll('.lab-state-trio')];
    expect(trios).toHaveLength(8);
    for (const t of trios) {
      const cells = [...t.querySelectorAll('.lab-state-cell')];
      expect(cells.map((c) => c.getAttribute('data-state'))).toEqual([
        'normal',
        'disabled',
        'invalid',
      ]);
      expect(cells[0]!.querySelector('[data-field-state]')).toBeNull();
      expect(cells[1]!.querySelector('[data-field-state="disabled"]')).not.toBeNull();
      expect(cells[1]!.querySelector('.vn-warn')).toBeNull();
      // disabled: nothing in the field takes focus or opens
      for (const el of cells[1]!.querySelectorAll<HTMLElement>('button, input, [tabindex]'))
        expect(
          (el as HTMLButtonElement).disabled === true || el.getAttribute('tabindex') === '-1',
        ).toBe(true);
      expect(cells[2]!.querySelector('[data-field-state="invalid"]')).not.toBeNull();
      expect(cells[2]!.querySelector('.vn-warn')).toBeNull();
    }
  });

  it('the Inputs lab shows the On / Off variants, the stroke column and their states', () => {
    act(() => root.render(<InputsLabPage />));
    const kind = host.querySelector('section[data-kind="toggle"]')!;
    const cards = [...kind.querySelectorAll('.lab-variant[data-variant]')];
    expect(cards.map((c) => c.getAttribute('data-variant'))).toEqual(['A', 'B', 'C']);
    expect(
      cards[0]!.querySelector('button.vn-toggle-switch[role="switch"][aria-checked="true"]'),
    ).not.toBeNull();
    expect(cards[1]!.querySelector('button.vn-toggle-checkbox[role="checkbox"]')).not.toBeNull();
    expect(cards[2]!.querySelector('button.vn-toggle-button[aria-pressed="true"]')).not.toBeNull();
    // no words inside the toggles
    for (const c of cards) expect(c.querySelector('.vn-toggle-row')!.textContent).toBe('');
    // the stroke card: 3 columns of 5 toggles
    const stroke = kind.querySelector('[data-testid="lab-extra-toggle-stroke"]')!;
    expect(
      stroke.querySelectorAll('.lab-stroke-col:not(.lab-stroke-labels) button.vn-toggle'),
    ).toHaveLength(15);
    const trios = [...kind.querySelectorAll('[data-testid="lab-states-toggle"] .lab-state-trio')];
    expect(trios).toHaveLength(3);
    for (const t of trios) {
      const [n, d, i] = [...t.querySelectorAll('.lab-state-cell')];
      expect(n!.querySelector('[data-field-state]')).toBeNull();
      expect((d!.querySelector('button.vn-toggle') as HTMLButtonElement).disabled).toBe(true);
      expect(i!.querySelector('[data-field-state="invalid"]')).not.toBeNull();
      expect(i!.querySelector('.vn-warn')).toBeNull();
    }
  });

  it('the Inputs lab shows the time variants: timecode, frames, timecode + clock', () => {
    act(() => root.render(<InputsLabPage />));
    const kind = host.querySelector('section[data-kind="time"]')!;
    const cards = [...kind.querySelectorAll('.lab-variant[data-variant]')];
    expect(cards.map((c) => c.getAttribute('data-variant'))).toEqual(['A', 'B', 'C']);
    // A: four unit segments of 855 frames at 24 fps
    const segs = [...cards[0]!.querySelectorAll('.vn-time .vn-time-seg')];
    expect(segs.map((s) => s.getAttribute('data-unit'))).toEqual([
      'hour',
      'minute',
      'second',
      'frame',
    ]);
    expect(segs.map((s) => s.textContent)).toEqual(['00', '00', '35', '15']);
    // B: frames in a number field with the SMPTE readout inside
    expect(cards[1]!.querySelector('.vn-num-box')!.textContent).toBe('855F');
    expect(cards[1]!.querySelector('.vn-frames-smpte')!.textContent).toBe('00:00:35:15');
    // the frame rate picker in every card, not in the Inspector rows
    for (const c of cards) expect(c.querySelector('.vn-time-rate [role="radio"]')).not.toBeNull();
    expect(kind.querySelector('[data-testid="lab-rows-time"] .vn-time-rate')).toBeNull();
    const trios = [...kind.querySelectorAll('[data-testid="lab-states-time"] .lab-state-trio')];
    expect(trios).toHaveLength(3);
    for (const t of trios) {
      const [, d, i] = [...t.querySelectorAll('.lab-state-cell')];
      expect(d!.querySelector('[data-field-state="disabled"]')).not.toBeNull();
      expect(i!.querySelector('.vn-warn')).toBeNull();
    }
  });

  it('the colour popover opens inside its card', () => {
    act(() => root.render(<InputsLabPage />));
    const swatch = host.querySelector<HTMLButtonElement>(
      '[data-variant="A"] button.vn-color-swatch',
    )!;
    act(() => swatch.click());
    const pop = host.querySelector('[data-variant="A"] .vn-color-popover[role="dialog"]')!;
    expect(pop.closest('.lab-themed')).not.toBeNull();
    expect(pop.querySelectorAll('[role="slider"]')).toHaveLength(3);
    expect(pop.querySelectorAll('.vn-color-recent button').length).toBeGreaterThan(0);
    // the head row (opened | current) and the H S V A numbers; no eyedropper without EyeDropper
    expect(pop.querySelector('.vn-color-compare-old')).not.toBeNull();
    expect(pop.querySelector('.vn-color-dropper')).toBeNull();
    expect(pop.querySelectorAll('.vn-color-numbers .vn-num-box')).toHaveLength(4);
    expectOnlyNumbersText(pop);
  });

  it('colour A: a key on the plane changes the colour, the opened half brings it back', () => {
    act(() => root.render(<InputsLabPage />));
    const card = host.querySelector('[data-variant="A"]')!;
    act(() => card.querySelector<HTMLButtonElement>('button.vn-color-swatch')!.click());
    const hex = () => card.querySelector<HTMLInputElement>('.vn-color-hex input')!.value;
    const opened = hex();
    const plane = card.querySelector<HTMLElement>('.vn-color-plane')!;
    act(() => {
      plane.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }),
      );
    });
    expect(hex()).not.toBe(opened);
    act(() => card.querySelector<HTMLButtonElement>('.vn-color-compare-old')!.click());
    expect(hex()).toBe(opened);
  });

  it('colour A: the eyedropper appears with EyeDropper and keeps the alpha', async () => {
    const w = window as unknown as { EyeDropper?: unknown };
    w.EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: '#00ff00' });
      }
    };
    try {
      act(() => root.render(<InputsLabPage />));
      const card = host.querySelector('[data-variant="A"]')!;
      act(() => card.querySelector<HTMLButtonElement>('button.vn-color-swatch')!.click());
      const alpha = card.querySelector<HTMLInputElement>('.vn-color-hex input')!.value.slice(7);
      await act(async () => {
        card.querySelector<HTMLButtonElement>('.vn-color-dropper')!.click();
        await Promise.resolve();
      });
      expect(card.querySelector<HTMLInputElement>('.vn-color-hex input')!.value).toBe(
        `#00ff00${alpha}`,
      );
    } finally {
      delete w.EyeDropper;
    }
  });

  it('colour B draws the hue wheel around the swatch while pressed', () => {
    act(() => root.render(<InputsLabPage />));
    const field = host.querySelector<HTMLElement>('[data-variant="B"] .vn-cdrag')!;
    // jsdom has no PointerEvent: a MouseEvent of the pointer type reaches React's handlers
    const send = (type: string) =>
      act(() => {
        field.dispatchEvent(
          new MouseEvent(type, { bubbles: true, button: 0, clientX: 40, clientY: 5 }),
        );
      });
    expect(document.querySelector('.vn-cdrag-wheel')).toBeNull();
    send('pointerdown');
    const wheel = field.querySelector('.vn-cdrag-wheel')!;
    expect(wheel).not.toBeNull();
    expect(wheel.getAttribute('data-channel')).toBe('h');
    expect(wheel.querySelector('.vn-cdrag-wheel-needle line')).not.toBeNull();
    expect(wheel.textContent).toBe('');
    send('pointerup');
    expect(document.querySelector('.vn-cdrag-wheel')).toBeNull();
  });

  it('colour B: moving the pointer around the wheel turns the hue', () => {
    act(() => root.render(<InputsLabPage />));
    const field = host.querySelector<HTMLElement>('[data-variant="B"] .vn-cdrag')!;
    const send = (type: string, x: number, y: number) =>
      act(() => {
        field.dispatchEvent(
          new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }),
        );
      });
    const text = () => field.querySelector('.vn-cdrag-text')!.textContent;
    const before = text();
    send('pointerdown', 100, 5);
    const w = field.querySelector<HTMLElement>('.vn-cdrag-wheel')!;
    const cx = parseFloat(w.style.left) + parseFloat(w.style.width) / 2;
    const cy = parseFloat(w.style.top) + parseFloat(w.style.height) / 2;
    for (let deg = 0; deg <= 90; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      send('pointermove', cx + Math.sin(rad) * 60, cy - Math.cos(rad) * 60);
    }
    expect(text()).not.toBe(before);
    send('pointerup', cx + 60, cy);
  });

  it('colour D opens the strips, E the hue wheel and F the hue disc in the popover', () => {
    act(() => root.render(<InputsLabPage />));
    for (const [v, sel, n] of [
      ['D', '.vn-cstrips-strip[role="slider"]', 4],
      ['E', '.vn-cwheel [role="slider"]', 2],
      ['H', '.vn-ctri [role="slider"]', 2],
      [
        'F',
        '.vn-cwheel-disc[role="slider"], .vn-cstrips-strip[role="slider"], .vn-color-pick-strip',
        3,
      ],
    ] as const) {
      const card = host.querySelector(`[data-variant="${v}"]`)!;
      expect(card.querySelector('.vn-color-popover')).toBeNull();
      act(() => card.querySelector<HTMLButtonElement>('button.vn-color-swatch')!.click());
      const pop = card.querySelector('.vn-color-popover[role="dialog"]')!;
      expect(pop.closest('.lab-themed')).not.toBeNull();
      expect(pop.querySelectorAll(sel)).toHaveLength(n);
      expect(pop.querySelectorAll('.vn-color-recent button').length).toBeGreaterThan(0);
      expectOnlyNumbersText(pop);
    }
  });

  it('the app shell renders', () => {
    act(() => root.render(<App />));
    expect(host.textContent).toContain('vernia-ui playground');
    expect(host.querySelector('nav a[href="#inputs"]')).not.toBeNull();
    expect(host.querySelector('section#inputs .lab-variant')).not.toBeNull();
  });

  it.each(LOOK_PRESETS.map((p) => [p.name, p] as const))(
    'the app renders with the %s look from the URL hash',
    (name, preset) => {
      const look = applyPreset(DEFAULT_LOOK, preset);
      window.history.replaceState(null, '', lookToHash(look));
      act(() => root.render(<App />));
      const bar = host.querySelector('[role="toolbar"][aria-label="Look"]')!;
      const chosen = bar.querySelector(
        '[role="radiogroup"][aria-label="Preset"] [aria-checked="true"]',
      );
      expect(chosen!.textContent).toBe(name);
      const html = document.documentElement.style;
      for (const [k, v] of Object.entries(lookCssVars(look)))
        expect(html.getPropertyValue(k)).toBe(v);
      expect(host.querySelectorAll('.lab-themed').length).toBeGreaterThan(10);
      window.history.replaceState(null, '', '#');
    },
  );

  it.each([
    ['#0090ff', '#ff6369', false],
    ['#12a594', '#e5484d', true],
    ['#d4d4d8', '#ff00aa', false],
  ] as const)(
    'the app renders with the %s accent and %s invalid colour from the URL hash',
    (accent, invalid, muted) => {
      const look = { ...DEFAULT_LOOK, accent, invalid, muted };
      window.history.replaceState(null, '', lookToHash(look));
      act(() => root.render(<App />));
      const bar = host.querySelector('[role="toolbar"][aria-label="Look"]')!;
      // the hex fields of the two colour pickers show the colours
      const hexes = [...bar.querySelectorAll('input')].map((i) => i.value.toLowerCase());
      expect(hexes).toContain(accent);
      expect(hexes).toContain(invalid);
      // a preset is still chosen: the colours do not take part
      expect(bar.querySelector('[aria-label="Preset"] [aria-checked="true"]')).not.toBeNull();
      const html = document.documentElement.style;
      for (const [k, v] of Object.entries(lookCssVars(look)))
        expect(html.getPropertyValue(k)).toBe(v);
      expect(host.querySelectorAll('.lab-themed').length).toBeGreaterThan(10);
      window.history.replaceState(null, '', '#');
    },
  );

  it.each(HEADING_OPTIONS.map((o) => [o.name, o.id] as const))(
    'the Guidelines page renders heading option %s from the URL hash',
    async (_name, opt) => {
      const look = DEFAULT_LOOK;
      window.history.replaceState(
        null,
        '',
        composeHash({ page: 'guidelines', opt }, lookToHash(look)),
      );
      act(() => root.render(<App />));
      // the lab sections give way to the guidelines page; the hash keeps route and look
      expect(host.querySelector('section#inputs')).toBeNull();
      expect(window.location.hash).toBe(composeHash({ page: 'guidelines', opt }, lookToHash(look)));
      // the heading option's strip (the Look bar has strips of its own)
      const group = [...host.querySelectorAll('[role="radiogroup"]')].find(
        (g) => !g.closest('[role="toolbar"]'),
      )!;
      const checked = group.querySelector('[aria-checked="true"]')!;
      expect(checked.textContent).toBe(HEADING_OPTIONS.find((o) => o.id === opt)!.name);
      // two widths of the same panel, with the option's class
      for (const w of [320, 240]) {
        const panel = host.querySelector<HTMLElement>(`[data-testid="gl-panel-${w}"]`)!;
        expect(panel.classList.contains(`gl-opt-${opt}`)).toBe(true);
        expect(panel.querySelector('[data-level="panel"] [aria-selected="true"]')).not.toBeNull();
        expect(panel.querySelectorAll('[data-level="section"]').length).toBe(5);
        expect(panel.querySelectorAll('[data-level="group"]').length).toBe(3);
        // one collapsed section; the enable toggles in the Post header and the Bloom group
        expect(panel.querySelectorAll('.gl-chev[aria-expanded="false"]').length).toBe(1);
        expect(panel.querySelectorAll('.gl-sec-head [role="checkbox"]').length).toBe(1);
        expect(panel.querySelectorAll('.gl-grp-head [role="checkbox"]').length).toBe(1);
        // the library's inputs
        expect(panel.querySelectorAll('.vn-num-box[role="spinbutton"]').length).toBeGreaterThan(10);
        expect(panel.querySelector('[role="switch"]')).not.toBeNull();
        expect(panel.querySelectorAll('.pg-chip').length).toBeGreaterThan(0);
      }
      // the spec table lists the six levels once the variables are read (next frame)
      await act(() => new Promise((r) => requestAnimationFrame(() => r(undefined))));
      expect(host.querySelectorAll('[data-testid="gl-spec"] tbody tr').length).toBe(6);
      window.history.replaceState(null, '', '#');
    },
  );

  it('the nav links to the Guidelines page', () => {
    window.history.replaceState(null, '', '#');
    act(() => root.render(<App />));
    const link = host.querySelector<HTMLAnchorElement>('nav a[href="#guidelines"]')!;
    act(() => link.click());
    expect(host.querySelector('section#guidelines .gl-panel')).not.toBeNull();
    expect(window.location.hash.startsWith('#guidelines&opt=a&')).toBe(true);
    window.history.replaceState(null, '', '#');
  });
});
