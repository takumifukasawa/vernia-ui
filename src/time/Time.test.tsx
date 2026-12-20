// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { dragX, key, lifecycleLog, mount, type Mounted } from '../test-dom';
import { FramesField, Timecode, type TimeInputProps } from './Time';
import type { TimeValue } from './time-model';

let m: Mounted | null = null;
afterEach(() => {
  m?.unmount();
  m = null;
});

function time(Input: (p: TimeInputProps) => React.ReactNode) {
  const l = lifecycleLog<TimeValue>();
  let v: TimeValue = { fps: 24, frames: 100 };
  const node = () => (
    <Input
      label="T"
      value={v}
      onChange={(n) => {
        l.log.push(`change ${n.frames}`);
        v = n;
        m!.render(node());
      }}
      onDragStart={l.onDragStart}
      onDragEnd={l.onDragEnd}
    />
  );
  m = mount(node());
  return { log: l.log, box: m.host.querySelector('[role="spinbutton"]')! };
}

it('Timecode: a drag is start, changes, end (commit); Escape restores then ends (cancel)', () => {
  const a = time(Timecode);
  dragX(a.box, 50, [60, 80]);
  expect(a.log[0]).toBe('start');
  expect(a.log.at(-1)).toBe('end commit');
  expect(a.log.filter((s) => s.startsWith('change')).length).toBeGreaterThan(0);

  a.log.length = 0;
  dragX(a.box, 50, [60, 90], false);
  const at = a.log.length;
  key(a.box, 'Escape');
  expect(a.log.slice(at)).toEqual([expect.stringMatching(/^change /), 'end cancel']);
});

it('FramesField passes the lifecycle to its NumberField', () => {
  const { log, box } = time(FramesField);
  dragX(box, 50, [60, 70]);
  expect(log[0]).toBe('start');
  expect(log.at(-1)).toBe('end commit');
});
