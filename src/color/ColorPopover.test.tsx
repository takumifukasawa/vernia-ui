// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, fire, key, lifecycleLog, mount, pointer, type Mounted } from '../test-dom';
import type { Hsva } from './color-model';
import { ColorPopover } from './ColorPopover';
import { ChannelStrip } from './ColorStrips';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

function popover() {
  const l = lifecycleLog<Hsva>();
  let v: Hsva = { h: 120, s: 0.5, v: 0.5, a: 1 };
  const node = () => (
    <ColorPopover
      label="C"
      value={v}
      onChange={(n) => {
        l.log.push('change');
        v = n;
        m!.render(node());
      }}
      onDragStart={l.onDragStart}
      onDragEnd={l.onDragEnd}
    />
  );
  m = mount(node());
  fire(m.host.querySelector('.vn-color-swatch')!, new MouseEvent('click', { bubbles: true }));
  return { log: l.log, host: m.host };
}

it('the plane: the press starts the drag before its first change; the release ends it (commit)', () => {
  const { log, host } = popover();
  dragX(host.querySelector('.vn-color-plane')!, 50, [60, 70]);
  expect(log).toEqual(['start', 'change', 'change', 'change', 'end commit']);
});

it('the hue strip: lost capture ends the drag (lost); arrow keys call only onChange', () => {
  const { log, host } = popover();
  const strip = host.querySelector('.vn-color-pick-strip[data-channel="h"]')!;
  dragX(strip, 50, [60], false);
  pointer(strip, 'lostpointercapture', 60);
  expect(log).toEqual(['start', 'change', 'change', 'end lost']);
  log.length = 0;
  key(strip, 'ArrowRight');
  expect(log).toEqual(['change']);
});

it('the H S V A fields pass the lifecycle through', () => {
  const { log, host } = popover();
  dragX(host.querySelector('.vn-color-numbers [role="spinbutton"]')!, 50, [60, 70]);
  expect(log[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
});

it('ChannelStrip (experimental): a click sets the value without a lifecycle; Escape mid-drag restores then cancels', () => {
  const l = lifecycleLog<Hsva>();
  let v: Hsva = { h: 120, s: 0.5, v: 0.5, a: 1 };
  const node = () => (
    <ChannelStrip
      label="C"
      channel="s"
      value={v}
      onChange={(n) => {
        l.log.push(`change ${n.s.toFixed(2)}`);
        v = n;
        m!.render(node());
      }}
      onDragStart={l.onDragStart}
      onDragEnd={l.onDragEnd}
    />
  );
  m = mount(node());
  const strip = m.host.querySelector('.vn-cstrips-strip')!;
  dragX(strip, 150, [151]);
  expect(l.log).toEqual(['change 0.75']);
  l.log.length = 0;
  dragX(strip, 150, [160, 170], false);
  key(strip, 'Escape');
  expect(l.log[0]).toBe('start');
  expect(l.log.slice(-2)).toEqual(['change 0.75', 'end cancel']);
});
