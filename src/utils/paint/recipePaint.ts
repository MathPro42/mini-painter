import { paletteColorKey } from '../palette/paletteColor';
import type { PaletteColor } from '../palette/paletteColor';
import { TONE_STEPS } from './paintSteps';
import type { PaintStep } from './paintSteps';
import { stepPaintFromPalette } from './regionPaint';
import type { RegionPaint, StepPaint } from './regionPaint';

/** The paints for a color used as Base: that color, plus the tones its recipe names. */
export type RecipeBook = (color: PaletteColor) => RegionPaint;

/**
 * Builds a RecipeBook that looks recipe entries up in `colors`. Entries
 * naming colors that aren't there (since removed, say) are skipped.
 */
export function createRecipeBook(colors: readonly PaletteColor[]): RecipeBook {
  const byKey = new Map(colors.map((color) => [paletteColorKey(color), color]));
  return (color) => {
    const paint: Partial<Record<PaintStep, StepPaint>> = { base: stepPaintFromPalette(color) };
    for (const step of TONE_STEPS) {
      const key = color.recipe?.[step];
      const tone = key === undefined ? undefined : byKey.get(key);
      if (tone !== undefined) {
        paint[step] = stepPaintFromPalette(tone);
      }
    }
    return paint;
  };
}
