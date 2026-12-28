import { TONE_STEPS } from '../paint/paintSteps';
import type { ToneStep } from '../paint/paintSteps';
import { MAX_PALETTE_COLORS, paletteColorKey } from './paletteColor';
import type { PaletteColor } from './paletteColor';

/** Colors listed under one heading. `group` is `null` for colors without one. */
export interface PaletteGroup {
  readonly group: string | null;
  readonly colors: readonly PaletteColor[];
}

/**
 * Appends the colors not already present (same name, ignoring case, and same
 * color), up to MAX_PALETTE_COLORS. Returns `existing` itself when nothing is new.
 */
export function appendPaletteColors(
  existing: readonly PaletteColor[],
  additions: readonly PaletteColor[],
): readonly PaletteColor[] {
  const seen = new Set(existing.map(paletteColorKey));
  const added: PaletteColor[] = [];
  for (const color of additions) {
    const key = paletteColorKey(color);
    if (!seen.has(key) && existing.length + added.length < MAX_PALETTE_COLORS) {
      seen.add(key);
      added.push(color);
    }
  }
  return added.length === 0 ? existing : [...existing, ...added];
}

/**
 * Puts `next` in the place of `old`, and points the recipes that named `old`
 * at it. Returns `null` when another color already has the name and value of
 * `next`. Throws a RangeError when `old` is not in `colors`.
 */
export function replacePaletteColor(
  colors: readonly PaletteColor[],
  old: PaletteColor,
  next: PaletteColor,
): readonly PaletteColor[] | null {
  const [oldKey, nextKey] = [paletteColorKey(old), paletteColorKey(next)];
  if (!colors.some((color) => paletteColorKey(color) === oldKey)) {
    throw new RangeError(`No color "${old.name}" ${old.color} in the palette`);
  }
  if (nextKey !== oldKey && colors.some((color) => paletteColorKey(color) === nextKey)) {
    return null;
  }
  return colors.map((color) =>
    paletteColorKey(color) === oldKey ? next : withRecipeKey(color, oldKey, nextKey),
  );
}

/** `color` with every recipe entry naming `oldKey` naming `nextKey` instead. */
function withRecipeKey(color: PaletteColor, oldKey: string, nextKey: string): PaletteColor {
  const { recipe } = color;
  if (
    oldKey === nextKey ||
    recipe === undefined ||
    !TONE_STEPS.some((step) => recipe[step] === oldKey)
  ) {
    return color;
  }
  const renamed: Partial<Record<ToneStep, string>> = { ...recipe };
  for (const step of TONE_STEPS) {
    if (recipe[step] === oldKey) {
      renamed[step] = nextKey;
    }
  }
  return { ...color, recipe: renamed };
}

/**
 * Keeps the colors whose name contains every word of `query`, ignoring case
 * and accents ("grune wie" finds "grüne Wiese"). A blank query keeps all.
 */
export function filterPalette(
  colors: readonly PaletteColor[],
  query: string,
): readonly PaletteColor[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return colors;
  }
  return colors.filter((color) => {
    const name = foldText(color.name);
    return words.every((word) => name.includes(word));
  });
}

/** Splits colors by group, in order of each group's first color. */
export function groupPalette(colors: readonly PaletteColor[]): PaletteGroup[] {
  const groups = new Map<string | null, PaletteColor[]>();
  for (const color of colors) {
    const group = color.group ?? null;
    const members = groups.get(group);
    if (members === undefined) {
      groups.set(group, [color]);
    } else {
      members.push(color);
    }
  }
  return Array.from(groups, ([group, members]) => ({ group, colors: members }));
}

function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
