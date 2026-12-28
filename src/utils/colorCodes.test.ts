import { describe, expect, it } from 'vitest';
import { colorCodes } from './colorCodes';

describe('colorCodes', () => {
  it('writes an opaque color as hex, RGB and an HTML snippet', () => {
    expect(colorCodes('#C8553D')).toEqual([
      { label: 'Hex', code: '#c8553d' },
      { label: 'RGB', code: 'rgb(200, 85, 61)' },
      { label: 'HTML', code: 'style="color: #c8553d"' },
    ]);
  });

  it('keeps the alpha of a wash in the RGB and HTML codes', () => {
    expect(colorCodes('#5c4033', 0.6).map(({ code }) => code)).toEqual([
      '#5c4033',
      'rgba(92, 64, 51, 0.6)',
      'style="color: rgba(92, 64, 51, 0.6)"',
    ]);
  });

  it('throws a RangeError for an invalid color', () => {
    expect(() => colorCodes('teal')).toThrow(RangeError);
  });
});
