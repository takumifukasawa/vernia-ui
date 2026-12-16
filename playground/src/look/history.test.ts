// Undo / redo of the Look bar.
import { describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, MERGE_MS, createHistory, historyKey, record, redo, undo } from './history';

const eq = (a: number, b: number) => a === b;

describe('look history', () => {
  it('undoes and redoes separate changes one by one', () => {
    let h = createHistory(1);
    h = record(h, 2, 0, eq);
    h = record(h, 3, MERGE_MS, eq);
    expect(h.past).toEqual([1, 2]);
    h = undo(h);
    expect(h.present).toBe(2);
    h = undo(h);
    expect(h.present).toBe(1);
    expect(undo(h)).toBe(h);
    h = redo(redo(h));
    expect(h.present).toBe(3);
    expect(redo(h)).toBe(h);
  });

  it('merges quick changes (one drag) into one step', () => {
    let h = createHistory(0);
    for (let i = 1; i <= 20; i++) h = record(h, i, i * 16, eq);
    expect(h.past).toEqual([0]);
    expect(undo(h).present).toBe(0);
  });

  it('does not merge into the step before an undo', () => {
    let h = record(createHistory(0), 1, 0, eq);
    h = undo(h);
    h = record(h, 5, 10, eq);
    expect(h.past).toEqual([0]);
    expect(h.present).toBe(5);
  });

  it('an equal value changes nothing; a new step drops the undone ones', () => {
    const h = record(createHistory(1), 2, 0, eq);
    expect(record(h, 2, 10_000, eq)).toBe(h);
    const branched = record(undo(h), 7, 10_000, eq);
    expect(branched.future).toEqual([]);
    expect(branched.past).toEqual([1]);
  });

  it(`keeps the last ${HISTORY_LIMIT} steps`, () => {
    let h = createHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 10; i++) h = record(h, i, i * MERGE_MS, eq);
    expect(h.past.length).toBe(HISTORY_LIMIT);
    expect(h.past[0]).toBe(10);
  });

  it('reads Ctrl / Cmd + Z, Shift + Z and Ctrl + Y, not inside text fields', () => {
    const k = { ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, inText: false };
    expect(historyKey({ ...k, key: 'z', ctrlKey: true })).toBe('undo');
    expect(historyKey({ ...k, key: 'z', metaKey: true })).toBe('undo');
    expect(historyKey({ ...k, key: 'Z', metaKey: true, shiftKey: true })).toBe('redo');
    expect(historyKey({ ...k, key: 'y', ctrlKey: true })).toBe('redo');
    expect(historyKey({ ...k, key: 'z' })).toBeNull();
    expect(historyKey({ ...k, key: 'z', ctrlKey: true, inText: true })).toBeNull();
    expect(historyKey({ ...k, key: 'z', ctrlKey: true, altKey: true })).toBeNull();
  });
});
