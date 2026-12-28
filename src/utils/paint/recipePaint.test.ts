import { describe, expect, it } from 'vitest';
import type { PaletteColor } from '../palette/paletteColor';
import { createRecipeBook } from './recipePaint';

const BRICK: PaletteColor = {
  name: 'brick red',
  color: '#c8553d',
  group: 'Base',
  recipe: { layer: 'coral #e07a5f', shade: 'umber wash #5c4033', highlight: 'gone #ffffff' },
};
const CORAL: PaletteColor = { name: 'coral', color: '#e07a5f', group: 'Layer' };
const WASH: PaletteColor = { name: 'umber wash', color: '#5c4033', group: 'Shade', opacity: 0.6 };
const STEEL: PaletteColor = { name: 'steel', color: '#8a8a8a', group: 'Metallic' };
const PALETTE = [BRICK, CORAL, WASH, STEEL];

describe('createRecipeBook', () => {
  it('gives the color as Base plus the tones its recipe names, skipping missing ones', () => {
    expect(createRecipeBook(PALETTE)(BRICK)).toEqual({
      base: { color: '#c8553d', name: 'brick red' },
      layer: { color: '#e07a5f', name: 'coral' },
      shade: { color: '#5c4033', name: 'umber wash', opacity: 0.6 },
    });
  });

  it('gives the Base alone for a color without a recipe', () => {
    expect(createRecipeBook(PALETTE)(STEEL)).toEqual({
      base: { color: '#8a8a8a', name: 'steel', metallic: true },
    });
  });
});
