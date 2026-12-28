/** `smart` keeps the user's paints and stays near their colors; `any` repaints every region. */
export type RandomizerMode = 'smart' | 'any';

export const RANDOMIZER_MODES: readonly RandomizerMode[] = ['smart', 'any'];

export interface RandomizerSettings {
  readonly mode: RandomizerMode;
  /** How far from the user's colors smart picks may go, in percent. */
  readonly reach: number;
}

export const DEFAULT_RANDOMIZER: RandomizerSettings = { mode: 'smart', reach: 50 };

/** `value` as a RandomizerMode, or `null` when it is not one. */
export function normalizeRandomizerMode(value: unknown): RandomizerMode | null {
  return RANDOMIZER_MODES.find((mode) => mode === value) ?? null;
}

/** `value` as a RandomizerMode. Throws a RangeError when it is not one. */
export function parseRandomizerMode(value: unknown): RandomizerMode {
  const mode = normalizeRandomizerMode(value);
  if (mode === null) {
    throw new RangeError(`Unknown randomizer mode: ${String(value)}`);
  }
  return mode;
}

/** `value` as a reach, or `null` when it is not a number from 0 to 100. */
export function normalizeReach(value: unknown): number | null {
  return typeof value === 'number' && value >= 0 && value <= 100 ? value : null;
}

/** `value` as a reach. Throws a RangeError when it is not a number from 0 to 100. */
export function parseReach(value: unknown): number {
  const reach = normalizeReach(value);
  if (reach === null) {
    throw new RangeError(`Not a reach from 0 to 100: ${String(value)}`);
  }
  return reach;
}
