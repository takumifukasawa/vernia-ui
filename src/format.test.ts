import { describe, expect, it } from 'vitest';
import { formatNumber, parseHexColor } from './format';

describe('formatNumber', () => {
  it('drops trailing zeros and a negative zero', () => {
    expect(formatNumber(1.5, 2)).toBe('1.5');
    expect(formatNumber(2, 2)).toBe('2');
    expect(formatNumber(-0.0001, 2)).toBe('0');
    expect(formatNumber(1.234, 2)).toBe('1.23');
    expect(formatNumber(45, 0)).toBe('45');
  });
  it('fixed: keeps every decimal (and no negative zero)', () => {
    expect(formatNumber(1, 2, true)).toBe('1.00');
    expect(formatNumber(0, 3, true)).toBe('0.000');
    expect(formatNumber(-0.0001, 2, true)).toBe('0.00');
    expect(formatNumber(-1.5, 2, true)).toBe('-1.50');
    expect(formatNumber(45, 0, true)).toBe('45');
  });
});

describe('parseHexColor', () => {
  it('reads 3 and 6 digit hex with or without #', () => {
    expect(parseHexColor('#ABC')).toBe('#aabbcc');
    expect(parseHexColor(' 12a594 ')).toBe('#12a594');
    expect(parseHexColor('#12345')).toBeNull();
    expect(parseHexColor('red')).toBeNull();
  });
});
