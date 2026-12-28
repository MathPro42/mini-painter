import { describe, expect, it } from 'vitest';
import { colorsNearScheme } from './colorScheme';

const BRICK = { color: '#c8553d' };
const CORAL = { color: '#e07a5f' };
const RUST = { color: '#8f3b2a' };
const SAND = { color: '#d9c08a' };
const TEAL = { color: '#1f7a78' };
const BLUE = { color: '#2f5fc4' };
const COLORS = [BRICK, CORAL, RUST, SAND, TEAL, BLUE];

describe('colorsNearScheme', () => {
  it('fits everything while there is no scheme', () => {
    expect(colorsNearScheme(COLORS, [], 0)).toEqual(COLORS);
  });

  it('keeps similar colors and drops distant ones', () => {
    expect(colorsNearScheme(COLORS, [BRICK.color], 50)).toEqual([BRICK, CORAL, RUST]);
  });

  it('goes further with more reach', () => {
    const counts = [0, 50, 80, 100].map(
      (reach) => colorsNearScheme(COLORS, [BRICK.color], reach).length,
    );
    expect(counts).toEqual([1, 3, 4, 5]);
  });

  it('stays closer the more distinct colors the scheme has', () => {
    const scheme = [BRICK.color, '#c9563e', '#c7543c', '#c8563d'];
    expect(colorsNearScheme(COLORS, [BRICK.color], 80)).toContain(SAND);
    expect(colorsNearScheme(COLORS, scheme, 80)).not.toContain(SAND);
    expect(colorsNearScheme(COLORS, scheme.fill(BRICK.color), 80)).toContain(SAND);
  });

  it('falls back to the nearest color to each scheme color when none is in reach', () => {
    expect(colorsNearScheme(COLORS, ['#d05a45', '#2a55b0'], 0)).toEqual([BRICK, BLUE]);
    expect(colorsNearScheme([], [BRICK.color], 50)).toEqual([]);
  });
});
