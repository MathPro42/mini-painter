import { describe, expect, it } from 'vitest';
import type { PaletteColor } from '../palette/paletteColor';
import { hasChosenBase, randomizePaints } from './randomPaint';
import type { RandomizeOptions } from './randomPaint';
import type { RegionPaint } from './regionPaint';

/** Returns the given values in turn, like a seeded Math.random. */
const sequence = (...values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
};

const BRICK: PaletteColor = {
  name: 'brick red',
  color: '#c8553d',
  group: 'Base',
  recipe: { layer: 'coral #e07a5f', shade: 'umber wash #5c4033' },
};
const CORAL: PaletteColor = { name: 'coral', color: '#e07a5f', group: 'Layer' };
const WASH: PaletteColor = { name: 'umber wash', color: '#5c4033', group: 'Shade', opacity: 0.6 };
const BLUE: PaletteColor = { name: 'blue', color: '#2f5fc4' };
const PALETTE = [BRICK, CORAL, WASH, BLUE];

const options = (overrides: Partial<RandomizeOptions> = {}): RandomizeOptions => ({
  mode: 'smart',
  reach: 50,
  withRecipes: false,
  random: () => 0,
  ...overrides,
});
const baseNames = (paints: ReadonlyMap<string, RegionPaint>): (string | undefined)[] =>
  [...paints.values()].map((paint) => paint.base?.name);

describe('hasChosenBase', () => {
  it('is true only for a Base the user picked', () => {
    expect(hasChosenBase({ base: { color: '#c8553d' } })).toBe(true);
    expect(hasChosenBase({ base: { color: '#c8553d', randomized: true } })).toBe(false);
    expect(hasChosenBase({ shade: { color: '#5c4033' } })).toBe(false);
    expect(hasChosenBase(undefined)).toBe(false);
  });
});

describe('randomizePaints', () => {
  it('picks from every paint but washes while nothing is chosen', () => {
    const random = sequence(0, 0.5, 0.99);
    const paints = randomizePaints(new Map(), ['a', 'b', 'c'], PALETTE, options({ random }));
    expect(baseNames(paints)).toEqual(['brick red', 'coral', 'blue']);
    expect(paints.get('a')).toEqual({
      base: { color: '#c8553d', name: 'brick red', randomized: true },
    });
  });

  it('uses washes when the palette has nothing else', () => {
    expect(baseNames(randomizePaints(new Map(), ['a'], [WASH], options()))).toEqual(['umber wash']);
  });

  it('skips see-through paints even without a wash group', () => {
    const glaze = { name: 'glaze', color: '#5c4033', opacity: 0.5 };
    const paints = randomizePaints(new Map(), ['a'], [glaze, CORAL], options());
    expect(baseNames(paints)).toEqual(['coral']);
  });

  it('stays in range even if the random source returns 1', () => {
    const paints = randomizePaints(new Map(), ['a'], PALETTE, options({ random: () => 1 }));
    expect(baseNames(paints)).toEqual(['blue']);
  });

  it('changes nothing without colors', () => {
    const paints = new Map([['a', { shade: { color: '#5c4033' } }]]);
    expect(randomizePaints(paints, ['a', 'b'], [], options())).toEqual(paints);
  });

  it('smart: keeps chosen regions and picks near their colors for the others', () => {
    const chosen = { base: { color: '#c8553d' }, layer: { color: '#e07a5f', randomized: true } };
    const paints = new Map<string, RegionPaint>([
      ['a', chosen],
      ['b', { base: { color: '#2f5fc4', randomized: true } }],
    ]);
    const random = (): number => 0.99;
    const next = randomizePaints(paints, ['a', 'b', 'c'], PALETTE, options({ random }));
    expect(next.get('a')).toBe(chosen);
    expect(next.get('b')?.base?.name).toBe('coral');
    expect(next.get('c')?.base?.name).toBe('coral');
  });

  it('smart: keeps tones the user chose over the recipe, and drops old random ones', () => {
    const paints = new Map<string, RegionPaint>([
      ['a', { shade: { color: '#111111' }, highlight: { color: '#ffffff', randomized: true } }],
    ]);
    const next = randomizePaints(paints, ['a'], PALETTE, options({ withRecipes: true }));
    expect(next.get('a')).toEqual({
      base: { color: '#c8553d', name: 'brick red', randomized: true },
      layer: { color: '#e07a5f', name: 'coral', randomized: true },
      shade: { color: '#111111' },
    });
  });

  it('any: repaints every region from the whole palette', () => {
    const paints = new Map<string, RegionPaint>([
      ['a', { base: { color: '#c8553d' }, shade: { color: '#111111' } }],
    ]);
    const next = randomizePaints(
      paints,
      ['a'],
      PALETTE,
      options({ mode: 'any', reach: 0, random: () => 0.99 }),
    );
    expect(next.get('a')).toEqual({ base: { color: '#2f5fc4', name: 'blue', randomized: true } });
  });
});
