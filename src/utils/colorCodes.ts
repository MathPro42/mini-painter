import { parseHexColor, rgbaText, rgbText } from './color';

/** One way to write a color, ready to paste elsewhere. */
export interface ColorCode {
  readonly label: string;
  readonly code: string;
}

/**
 * The codes a color can be copied as. A see-through paint (an opacity below
 * 1) keeps its alpha in the RGB and HTML codes; hex is the paint alone,
 * because many programs reject eight-digit hex.
 */
export function colorCodes(hex: string, opacity = 1): readonly ColorCode[] {
  const color = parseHexColor(hex);
  const seeThrough = opacity < 1;
  const rgb = seeThrough ? rgbaText(color, opacity) : rgbText(color);
  return [
    { label: 'Hex', code: color },
    { label: 'RGB', code: rgb },
    { label: 'HTML', code: `style="color: ${seeThrough ? rgb : color}"` },
  ];
}
