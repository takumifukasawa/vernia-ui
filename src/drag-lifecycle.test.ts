import { expect, it } from 'vitest';
import { createDragLifecycle, type DragEnd } from './drag-lifecycle';

const setup = () => {
  const log: string[] = [];
  const win = new EventTarget();
  let lost = 0;
  const life = createDragLifecycle(
    {
      onDragStart: () => log.push('start'),
      onDragEnd: (e: DragEnd) => log.push(`end ${e}`),
    },
    win,
    () => lost++,
  );
  return { log, win, life, lost: () => lost };
};

it('pairs one end with one start; a second start mid-drag (a key) is a no-op', () => {
  const { log, life } = setup();
  life.start();
  life.start();
  expect(life.active()).toBe(true);
  life.end('commit');
  life.end('lost');
  expect(log).toEqual(['start', 'end commit']);
  expect(life.active()).toBe(false);
});

it('an end without a start calls nothing', () => {
  const { log, life } = setup();
  life.end('commit');
  life.end('cancel');
  expect(log).toEqual([]);
});

it('a window blur during a drag ends it as lost, then drops the input drag; outside a drag it does nothing', () => {
  const { log, win, life, lost } = setup();
  win.dispatchEvent(new Event('blur'));
  expect(lost()).toBe(0);
  life.start();
  win.dispatchEvent(new Event('blur'));
  expect(log).toEqual(['start', 'end lost']);
  expect(lost()).toBe(1);
  win.dispatchEvent(new Event('blur'));
  expect(lost()).toBe(1);
});

it('calls the callbacks given by the last update, and works without them', () => {
  const log: string[] = [];
  const life = createDragLifecycle({});
  life.start();
  life.update({ onDragEnd: (e: DragEnd) => log.push(e) });
  life.end('cancel');
  expect(log).toEqual(['cancel']);
});
