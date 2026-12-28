import { describe, expect, it } from 'vitest';
import { hexToOklab } from './oklab';

describe('hexToOklab', () => {
  // Reference values of the CSS Color 4 conversion.
  it.each([
    ['#000000', 0, 0, 0],
    ['#ffffff', 1, 0, 0],
    ['#ff0000', 0.628, 0.2249, 0.1258],
    ['#0000ff', 0.452, -0.0325, -0.3115],
  ])('converts %s', (hex, l, a, b) => {
    const lab = hexToOklab(hex);
    expect(lab.l).toBeCloseTo(l, 3);
    expect(lab.a).toBeCloseTo(a, 3);
    expect(lab.b).toBeCloseTo(b, 3);
  });

  it('throws for anything but a hex color', () => {
    expect(() => hexToOklab('brick')).toThrow(RangeError);
  });
});
