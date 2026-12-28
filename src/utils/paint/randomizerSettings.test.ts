import { describe, expect, it } from 'vitest';
import { parseRandomizerMode, parseReach } from './randomizerSettings';

describe('parseRandomizerMode', () => {
  it('accepts the modes and nothing else', () => {
    expect(parseRandomizerMode('smart')).toBe('smart');
    expect(parseRandomizerMode('any')).toBe('any');
    expect(() => parseRandomizerMode('clever')).toThrow('Unknown randomizer mode: clever');
  });
});

describe('parseReach', () => {
  it.each([0, 37.5, 100])('accepts %s', (reach) => {
    expect(parseReach(reach)).toBe(reach);
  });

  it.each([-1, 101, Number.NaN, '50', null])('refuses %s', (reach) => {
    expect(() => parseReach(reach)).toThrow(RangeError);
  });
});
