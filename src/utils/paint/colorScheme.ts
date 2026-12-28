import { hexToOklab } from '../oklab';
import type { Oklab } from '../oklab';

/**
 * How far a full reach goes from a scheme of one color: about as far as
 * brick red is from slate blue. Tuned by eye: at 0.4, half the reach
 * already let purples and mints into a red and sand scheme.
 */
const FULL_REACH_DISTANCE = 0.25;

/** A lighter or darker paint of the same hue fits a scheme better than another hue. */
const LIGHTNESS_WEIGHT = 0.5;

/**
 * The colors that fit a scheme: those within reach of any of its colors,
 * plus the nearest one to each, so a small reach or a sparse palette still
 * leaves something to pick. The distance shrinks as the scheme gains
 * distinct colors: the more of it is decided, the closer picks stay. `reach`
 * is a percentage. An empty scheme fits everything.
 */
export function colorsNearScheme<T extends { readonly color: string }>(
  colors: readonly T[],
  scheme: readonly string[],
  reach: number,
): readonly T[] {
  const anchors = [...new Set(scheme)].map(hexToOklab);
  if (anchors.length === 0) {
    return colors;
  }
  const limit = ((reach / 100) * FULL_REACH_DISTANCE) / Math.sqrt(anchors.length);
  const points = colors.map((color) => hexToOklab(color.color));
  const near = new Set<number>();
  for (const anchor of anchors) {
    const distances = points.map((point) => schemeDistance(point, anchor));
    const nearest = distances.reduce((least, distance) => Math.min(least, distance), Infinity);
    distances.forEach((distance, index) => {
      if (distance <= Math.max(limit, nearest)) {
        near.add(index);
      }
    });
  }
  return colors.filter((_, index) => near.has(index));
}

function schemeDistance(one: Oklab, other: Oklab): number {
  return Math.hypot(LIGHTNESS_WEIGHT * (one.l - other.l), one.a - other.a, one.b - other.b);
}
