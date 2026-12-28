import { signal } from '@preact/signals-core';
import type { ReadonlySignal } from '@preact/signals-core';
import { isRecord } from '../utils/isRecord';
import { DEFAULT_UPDATE_MODE, normalizeUpdateMode, parseUpdateMode } from '../utils/app/updateMode';
import type { UpdateMode } from '../utils/app/updateMode';
import {
  DEFAULT_RANDOMIZER,
  normalizeRandomizerMode,
  normalizeReach,
  parseRandomizerMode,
  parseReach,
} from '../utils/paint/randomizerSettings';
import type { RandomizerSettings } from '../utils/paint/randomizerSettings';
import type { KeyValueStorage } from './paletteState';

export const SETTINGS_STORAGE_KEY = 'mini-painter:settings';

/** App preferences, kept between visits next to the palettes. */
export interface SettingsState {
  readonly updateMode: ReadonlySignal<UpdateMode>;
  /** Saves the choice. Throws a RangeError when `mode` is not an UpdateMode. */
  setUpdateMode: (mode: string) => void;
  /** How Randomize picks paints. */
  readonly randomizer: ReadonlySignal<RandomizerSettings>;
  /** Saves the choice. Throws a RangeError when `mode` is not a RandomizerMode. */
  setRandomizerMode: (mode: string) => void;
  /** Saves the choice. Throws a RangeError when `reach` is not from 0 to 100. */
  setRandomizerReach: (reach: number) => void;
}

export function createSettingsState(storage: KeyValueStorage | null = null): SettingsState {
  const saved = readSettings(storage);
  const updateMode = signal(normalizeUpdateMode(saved['updateMode']) ?? DEFAULT_UPDATE_MODE);
  const randomizer = signal(restoreRandomizer(saved['randomizer']));
  return {
    updateMode,
    setUpdateMode: (mode) => {
      updateMode.value = parseUpdateMode(mode);
      saveSettings(storage, { updateMode: updateMode.peek() });
    },
    randomizer,
    setRandomizerMode: (mode) => {
      randomizer.value = { ...randomizer.peek(), mode: parseRandomizerMode(mode) };
      saveSettings(storage, { randomizer: randomizer.peek() });
    },
    setRandomizerReach: (reach) => {
      randomizer.value = { ...randomizer.peek(), reach: parseReach(reach) };
      saveSettings(storage, { randomizer: randomizer.peek() });
    },
  };
}

/** The saved settings, unchecked; empty when there are none or they can't be read. */
function readSettings(storage: KeyValueStorage | null): Record<string, unknown> {
  try {
    const text = storage?.getItem(SETTINGS_STORAGE_KEY) ?? null;
    const data: unknown = text === null ? null : JSON.parse(text);
    return isRecord(data) ? data : {};
  } catch {
    return {};
  }
}

function restoreRandomizer(value: unknown): RandomizerSettings {
  const saved = isRecord(value) ? value : {};
  return {
    mode: normalizeRandomizerMode(saved['mode']) ?? DEFAULT_RANDOMIZER.mode,
    reach: normalizeReach(saved['reach']) ?? DEFAULT_RANDOMIZER.reach,
  };
}

interface SavedSettings {
  readonly updateMode: UpdateMode;
  readonly randomizer: RandomizerSettings;
}

/** Writes over what storage holds now, so another tab's change to the other setting survives. */
function saveSettings(storage: KeyValueStorage | null, changed: Partial<SavedSettings>): void {
  try {
    const settings = { ...readSettings(storage), ...changed, version: 1 };
    storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    // The choice still holds for this visit; only the next one forgets it.
    console.warn('Could not save settings', error);
  }
}
