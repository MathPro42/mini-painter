import type { PaletteColor } from '../palette/paletteColor';
import { colorsNearScheme } from './colorScheme';
import type { RandomizerSettings } from './randomizerSettings';
import { createRecipeBook } from './recipePaint';
import type { RecipeBook } from './recipePaint';
import { PAINT_STEPS, stepPaintFromPalette, withStep } from './regionPaint';
import type { RegionPaint } from './regionPaint';

type RegionPaints = ReadonlyMap<string, RegionPaint>;

export interface RandomizeOptions extends RandomizerSettings {
  /** Whether each random Base brings the tones its recipe names. */
  readonly withRecipes: boolean;
  /** Returns a number in [0, 1), like Math.random, so tests can pass a seeded one. */
  readonly random: () => number;
}

// Washes and shades are see-through; as a base coat they make odd random schemes.
const WASH_GROUP = /shade|wash/i;

/**
 * Whether the user chose this region's Base themselves. Smart randomizing
 * leaves such a region alone, tones included.
 */
export function hasChosenBase(paint: RegionPaint | undefined): boolean {
  return paint?.base !== undefined && paint.base.randomized !== true;
}

/**
 * A copy of `paints` with random Base paints from `colors`, preferring
 * paints that aren't shades or washes when there are any. In `any` mode
 * every region is repainted from scratch. In `smart` mode only regions
 * without a chosen Base are, from colors near the chosen Bases, and tones
 * the user chose stay. Without colors nothing changes.
 */
export function randomizePaints(
  paints: RegionPaints,
  regionIds: readonly string[],
  colors: readonly PaletteColor[],
  options: RandomizeOptions,
): RegionPaints {
  const smart = options.mode === 'smart';
  const pool = smart
    ? colorsNearScheme(baseColors(colors), chosenBaseColors(paints), options.reach)
    : baseColors(colors);
  const paintOf: RecipeBook = options.withRecipes
    ? createRecipeBook(colors)
    : (color) => ({ base: stepPaintFromPalette(color) });
  const result = new Map(paints);
  for (const id of regionIds) {
    const current = paints.get(id);
    if (smart && hasChosenBase(current)) {
      continue;
    }
    const color = pool[Math.min(pool.length - 1, Math.floor(options.random() * pool.length))];
    if (color !== undefined) {
      result.set(id, randomizedPaint(paintOf(color), smart ? current : undefined));
    }
  }
  return result;
}

function baseColors(colors: readonly PaletteColor[]): readonly PaletteColor[] {
  const opaque = colors.filter(
    (color) => !WASH_GROUP.test(color.group ?? '') && color.opacity === undefined,
  );
  return opaque.length > 0 ? opaque : colors;
}

function chosenBaseColors(paints: RegionPaints): string[] {
  return [...paints.values()].flatMap((paint) =>
    paint.base !== undefined && hasChosenBase(paint) ? [paint.base.color] : [],
  );
}

/** `picked` marked as randomized, under the steps of `current` that the user chose. */
function randomizedPaint(picked: RegionPaint, current: RegionPaint | undefined): RegionPaint {
  let paint: RegionPaint = {};
  for (const step of PAINT_STEPS) {
    const chosen = current?.[step];
    const random = picked[step];
    if (chosen !== undefined && chosen.randomized !== true) {
      paint = withStep(paint, step, chosen);
    } else if (random !== undefined) {
      paint = withStep(paint, step, { ...random, randomized: true });
    }
  }
  return paint;
}
