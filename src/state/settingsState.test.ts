import { describe, expect, it, vi } from 'vitest';
import type { KeyValueStorage } from './paletteState';
import { SETTINGS_STORAGE_KEY, createSettingsState } from './settingsState';

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

describe('createSettingsState', () => {
  it('updates automatically by default', () => {
    expect(createSettingsState().updateMode.value).toBe('auto');
  });

  it('saves the update mode and restores it on the next visit', () => {
    const storage = memoryStorage();
    createSettingsState(storage).setUpdateMode('manual');
    expect(createSettingsState(storage).updateMode.value).toBe('manual');
  });

  it('rejects an unknown mode and keeps the current one', () => {
    const settings = createSettingsState();
    expect(() => {
      settings.setUpdateMode('never');
    }).toThrow(RangeError);
    expect(settings.updateMode.value).toBe('auto');
  });

  it.each([['not json'], ['[]'], ['{"updateMode":"never"}']])(
    'falls back to auto for saved %s',
    (text) => {
      const storage = memoryStorage({ [SETTINGS_STORAGE_KEY]: text });
      expect(createSettingsState(storage).updateMode.value).toBe('auto');
    },
  );

  it('falls back to auto when storage cannot be read', () => {
    const storage: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => undefined,
    };
    expect(createSettingsState(storage).updateMode.value).toBe('auto');
  });

  it('keeps the choice for this visit when it cannot be saved', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    };
    const settings = createSettingsState(storage);
    settings.setUpdateMode('manual');
    expect(settings.updateMode.value).toBe('manual');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('saves the randomizer settings next to the update mode', () => {
    const storage = memoryStorage();
    const settings = createSettingsState(storage);
    expect(settings.randomizer.value).toEqual({ mode: 'smart', reach: 50 });
    settings.setRandomizerMode('any');
    settings.setRandomizerReach(80);
    settings.setUpdateMode('manual');
    const restored = createSettingsState(storage);
    expect(restored.randomizer.value).toEqual({ mode: 'any', reach: 80 });
    expect(restored.updateMode.value).toBe('manual');
  });

  it('keeps a setting another tab changed meanwhile', () => {
    const storage = memoryStorage();
    const [one, other] = [createSettingsState(storage), createSettingsState(storage)];
    one.setUpdateMode('manual');
    other.setRandomizerReach(60);
    const restored = createSettingsState(storage);
    expect(restored.updateMode.value).toBe('manual');
    expect(restored.randomizer.value.reach).toBe(60);
  });

  it('rejects invalid randomizer settings and keeps the current ones', () => {
    const settings = createSettingsState();
    expect(() => {
      settings.setRandomizerMode('clever');
    }).toThrow(RangeError);
    expect(() => {
      settings.setRandomizerReach(101);
    }).toThrow(RangeError);
    expect(settings.randomizer.value).toEqual({ mode: 'smart', reach: 50 });
  });

  it('replaces each invalid saved randomizer setting with its default', () => {
    const text = JSON.stringify({ randomizer: { mode: 'any', reach: 'far' } });
    const storage = memoryStorage({ [SETTINGS_STORAGE_KEY]: text });
    expect(createSettingsState(storage).randomizer.value).toEqual({ mode: 'any', reach: 50 });
  });
});
