import { hexColorToInt } from './color';

/** A color in OKLab, where equal distances look about equally different. */
export interface Oklab {
  /** Lightness, 0 (black) to 1 (white). */
  readonly l: number;
  /** Green (negative) to red (positive). */
  readonly a: number;
  /** Blue (negative) to yellow (positive). */
  readonly b: number;
}

/** Converts a hex color to OKLab. Throws a RangeError when the input is not a hex color. */
export function hexToOklab(hex: string): Oklab {
  const value = hexColorToInt(hex);
  const red = linearChannel(value >> 16);
  const green = linearChannel((value >> 8) & 0xff);
  const blue = linearChannel(value & 0xff);
  // Björn Ottosson's matrices: https://bottosson.github.io/posts/oklab/
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return {
    l: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    a: 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    b: 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  };
}

/** An sRGB byte as linear light, from 0 to 1. */
function linearChannel(byte: number): number {
  const channel = byte / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}
